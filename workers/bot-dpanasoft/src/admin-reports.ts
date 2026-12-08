// Fecha y hora: 2026-12-07 18:46:00-04:00
// Comandos administrativos (@commands), autenticación por PIN maestro y generación de informes Markdown (.md)

import { sendWhatsAppDocument, sendWhatsAppText } from './whatsapp-api';

interface AdminSessionRow {
  wa_id: string;
  pending_command: string | null;
  authorized_until: string | null;
}

interface PeriodMessageRow {
  contact_id: string;
  name: string | null;
  phone: string;
  wa_id: string;
  direction: string;
  msg_type: string;
  body: string;
  created_at: string;
}

interface UserDirectoryRow {
  id: string;
  name: string | null;
  phone: string;
  wa_id: string;
  created_at: string;
  msg_count: number;
  last_msg_at: string | null;
  last_interest: string | null;
}

interface LeadReportRow {
  interest_app: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  name: string | null;
  phone: string;
}

const ADMIN_COMMANDS_HELP = `🛠️ *Comandos Administrativos — botDpanaSoft*

📊 *Informes Descargables (.md):*
• \`#informe-hoy\` — Conversaciones y analítica de hoy
• \`#informe-ayer\` — Conversaciones y analítica de ayer
• \`#informe-mes\` — Resumen y chats del mes actual
• \`#informe-users\` — Directorio completo de usuarios y teléfonos
• \`#informe-leads\` — Prospectos agrupados por App Estrella

⚡ *Consultas Rápidas:*
• \`#stats\` — Métricas rápidas en texto
• \`#buscar <nombre o tlf>\` — Ficha e historial de un cliente
• \`#cerrar-sesion\` — Cierra tu sesión de PIN (dura 15 min)

🔐 *Tip:* Todos los comandos \`#...\` solicitan tu PIN maestro (también puedes enviarlo directo, ej: \`#informe-hoy <PIN>\`).`;

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Calcula límites UTC exactos para días/mes en hora de Venezuela (America/Caracas, UTC-4).
 */
function getCaracasRangeUtc(kind: 'today' | 'yesterday' | 'month'): {
  label: string;
  fileTag: string;
  startUtc: string;
  endUtc: string;
} {
  const offsetMs = 4 * 60 * 60 * 1000;
  const nowCaracas = new Date(Date.now() - offsetMs);
  const y = nowCaracas.getUTCFullYear();
  const m = nowCaracas.getUTCMonth();
  const d = nowCaracas.getUTCDate();

  const fmtUtcSql = (dt: Date) => dt.toISOString().slice(0, 19).replace('T', ' ');
  const pad2 = (n: number) => String(n).padStart(2, '0');

  if (kind === 'today') {
    const startUtc = new Date(Date.UTC(y, m, d, 4, 0, 0));
    const endUtc = new Date(Date.UTC(y, m, d + 1, 3, 59, 59));
    const dateStr = `${y}-${pad2(m + 1)}-${pad2(d)}`;
    return { label: `Hoy (${dateStr} UTC-4)`, fileTag: dateStr, startUtc: fmtUtcSql(startUtc), endUtc: fmtUtcSql(endUtc) };
  }

  if (kind === 'yesterday') {
    const startUtc = new Date(Date.UTC(y, m, d - 1, 4, 0, 0));
    const endUtc = new Date(Date.UTC(y, m, d, 3, 59, 59));
    const yCaracas = new Date(Date.UTC(y, m, d - 1));
    const dateStr = yCaracas.toISOString().slice(0, 10);
    return { label: `Ayer (${dateStr} UTC-4)`, fileTag: dateStr, startUtc: fmtUtcSql(startUtc), endUtc: fmtUtcSql(endUtc) };
  }

  const startUtc = new Date(Date.UTC(y, m, 1, 4, 0, 0));
  const endUtc = new Date(Date.UTC(y, m + 1, 1, 3, 59, 59));
  const monthStr = `${y}-${pad2(m + 1)}`;
  return { label: `Mes ${monthStr} (UTC-4)`, fileTag: monthStr, startUtc: fmtUtcSql(startUtc), endUtc: fmtUtcSql(endUtc) };
}

function toCaracasStr(utcSqlDate: string | null): string {
  if (!utcSqlDate) return '—';
  const dt = new Date(utcSqlDate.replace(' ', 'T') + 'Z');
  if (Number.isNaN(dt.getTime())) return utcSqlDate;
  const caracas = new Date(dt.getTime() - 4 * 60 * 60 * 1000);
  return caracas.toISOString().slice(0, 19).replace('T', ' ') + ' (-04:00)';
}

function isAdminCommandText(text: string): boolean {
  const t = text.trim().toLowerCase();
  return t === '@commands' || t.startsWith('#');
}

export async function tryHandleAdminCommand(
  db: D1Database,
  phoneNumberId: string,
  accessToken: string,
  adminPin: string | undefined,
  waId: string,
  rawText: string
): Promise<boolean> {
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();

  // @commands siempre visible como menú de ayuda
  if (lower === '@commands' || lower === '@comandos') {
    await sendWhatsAppText(phoneNumberId, accessToken, waId, ADMIN_COMMANDS_HELP);
    return true;
  }

  const session = await db
    .prepare('SELECT wa_id, pending_command, authorized_until FROM admin_sessions WHERE wa_id = ?1')
    .bind(waId)
    .first<AdminSessionRow>();

  const hasPending = Boolean(session?.pending_command);
  const isCommand = isAdminCommandText(trimmed);

  // Si hay un comando pendiente esperando PIN y el usuario escribe otra cosa (ej. cancelar/menu), limpiar
  if (!isCommand && hasPending) {
    if (lower === 'cancelar' || lower === 'menu' || lower === 'menú') {
      await db
        .prepare("UPDATE admin_sessions SET pending_command = NULL, updated_at = datetime('now') WHERE wa_id = ?1")
        .bind(waId)
        .run();
      return false;
    }

    if (adminPin && timingSafeStringEqual(trimmed, adminPin)) {
      const cmdToRun = session?.pending_command ?? '#stats';
      await db
        .prepare(
          "UPDATE admin_sessions SET pending_command = NULL, authorized_until = datetime('now', '+15 minutes'), updated_at = datetime('now') WHERE wa_id = ?1"
        )
        .bind(waId)
        .run();
      await executeAuthorizedCommand(db, phoneNumberId, accessToken, waId, cmdToRun);
      return true;
    }

    if (/^\d{4,8}$/.test(trimmed)) {
      await sendWhatsAppText(
        phoneNumberId,
        accessToken,
        waId,
        '❌ PIN maestro incorrecto. Intenta de nuevo o escribe *"cancelar"*.'
      );
      return true;
    }

    return false;
  }

  if (!isCommand) {
    return false;
  }

  // Verificar si el comando tiene formato "#comando PIN"
  const parts = trimmed.split(/\s+/);
  const cmdBase = parts[0].toLowerCase();
  const possiblePin = parts.length > 1 && /^\d{4,8}$/.test(parts[parts.length - 1])
    ? parts[parts.length - 1]
    : null;
  const cleanCommand = possiblePin ? parts.slice(0, -1).join(' ') : trimmed;

  const knownCommands = [
    '#informe-hoy',
    '#informe-ayer',
    '#informe-mes',
    '#informe-users',
    '#informe-leads',
    '#stats',
    '#buscar',
    '#cerrar-sesion',
  ];
  if (!knownCommands.includes(cmdBase)) {
    await sendWhatsAppText(
      phoneNumberId,
      accessToken,
      waId,
      `⚠️ Comando no reconocido: \`${cmdBase}\`.\nEscribe \`@commands\` para ver todos los comandos disponibles.`
    );
    return true;
  }

  if (!adminPin) {
    await sendWhatsAppText(
      phoneNumberId,
      accessToken,
      waId,
      '⚠️ El PIN maestro aún no está configurado en el servidor.'
    );
    return true;
  }

  const nowAuthorized =
    session?.authorized_until != null &&
    new Date(session.authorized_until.replace(' ', 'T') + 'Z').getTime() > Date.now();

  if (possiblePin && timingSafeStringEqual(possiblePin, adminPin)) {
    await db
      .prepare(
        "INSERT INTO admin_sessions (wa_id, pending_command, authorized_until, updated_at) VALUES (?1, NULL, datetime('now', '+15 minutes'), datetime('now')) ON CONFLICT(wa_id) DO UPDATE SET pending_command = NULL, authorized_until = datetime('now', '+15 minutes'), updated_at = datetime('now')"
      )
      .bind(waId)
      .run();
    await executeAuthorizedCommand(db, phoneNumberId, accessToken, waId, cleanCommand);
    return true;
  }

  if (nowAuthorized) {
    await executeAuthorizedCommand(db, phoneNumberId, accessToken, waId, cleanCommand);
    return true;
  }

  // Guardar comando pendiente y pedir PIN
  await db
    .prepare(
      "INSERT INTO admin_sessions (wa_id, pending_command, authorized_until, updated_at) VALUES (?1, ?2, NULL, datetime('now')) ON CONFLICT(wa_id) DO UPDATE SET pending_command = ?2, updated_at = datetime('now')"
    )
    .bind(waId, cleanCommand)
    .run();

  await sendWhatsAppText(
    phoneNumberId,
    accessToken,
    waId,
    `🔐 *Acceso Restringido*\nIngresa la clave maestra **PIN** para ejecutar \`${cleanCommand}\` (o escribe *"cancelar"*):`
  );
  return true;
}

async function executeAuthorizedCommand(
  db: D1Database,
  phoneNumberId: string,
  accessToken: string,
  waId: string,
  commandText: string
): Promise<void> {
  const [cmdRaw, ...rest] = commandText.trim().split(/\s+/);
  const cmd = cmdRaw.toLowerCase();

  if (cmd === '#cerrar-sesion') {
    await db
      .prepare("UPDATE admin_sessions SET pending_command = NULL, authorized_until = NULL, updated_at = datetime('now') WHERE wa_id = ?1")
      .bind(waId)
      .run();
    await sendWhatsAppText(phoneNumberId, accessToken, waId, '🔒 Sesión administrativa cerrada correctamente.');
    return;
  }

  if (cmd === '#informe-hoy' || cmd === '#informe-ayer' || cmd === '#informe-mes') {
    const kind = cmd === '#informe-hoy' ? 'today' : cmd === '#informe-ayer' ? 'yesterday' : 'month';
    const range = getCaracasRangeUtc(kind);
    await sendConversationPeriodMarkdown(db, phoneNumberId, accessToken, waId, range);
    return;
  }

  if (cmd === '#informe-users') {
    await sendUsersMarkdown(db, phoneNumberId, accessToken, waId);
    return;
  }

  if (cmd === '#informe-leads') {
    await sendLeadsMarkdown(db, phoneNumberId, accessToken, waId);
    return;
  }

  if (cmd === '#stats') {
    const today = getCaracasRangeUtc('today');
    const month = getCaracasRangeUtc('month');
    const stats = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM contacts) AS total_users,
          (SELECT COUNT(DISTINCT cv.contact_id) FROM messages m JOIN conversations cv ON m.conversation_id = cv.id WHERE m.created_at BETWEEN ?1 AND ?2) AS users_today,
          (SELECT COUNT(*) FROM messages WHERE created_at BETWEEN ?1 AND ?2) AS msgs_today,
          (SELECT COUNT(*) FROM messages WHERE created_at BETWEEN ?3 AND ?4) AS msgs_month,
          (SELECT COUNT(*) FROM leads) AS total_leads`
      )
      .bind(today.startUtc, today.endUtc, month.startUtc, month.endUtc)
      .first<{
        total_users: number;
        users_today: number;
        msgs_today: number;
        msgs_month: number;
        total_leads: number;
      }>();

    const msg =
      `📊 *Resumen Rápido — botDpanaSoft*\n\n` +
      `👥 Usuarios totales: *${stats?.total_users ?? 0}*\n` +
      `🟢 Activos hoy (UTC-4): *${stats?.users_today ?? 0}*\n` +
      `💬 Mensajes hoy: *${stats?.msgs_today ?? 0}*\n` +
      `📆 Mensajes del mes: *${stats?.msgs_month ?? 0}*\n` +
      `🎯 Leads capturados: *${stats?.total_leads ?? 0}*\n\n` +
      `Escribe \`#informe-hoy\` para descargar el reporte detallado en Markdown.`;
    await sendWhatsAppText(phoneNumberId, accessToken, waId, msg);
    return;
  }

  if (cmd === '#buscar') {
    const q = rest.join(' ').trim();
    if (!q) {
      await sendWhatsAppText(phoneNumberId, accessToken, waId, '🔎 Uso: `#buscar <nombre o teléfono>`');
      return;
    }
    const like = `%${q}%`;
    const contacts = await db
      .prepare('SELECT id, name, phone, wa_id, created_at FROM contacts WHERE name LIKE ?1 OR phone LIKE ?1 OR wa_id LIKE ?1 LIMIT 5')
      .bind(like)
      .all<{ id: string; name: string | null; phone: string; wa_id: string; created_at: string }>();

    if (!contacts.results?.length) {
      await sendWhatsAppText(phoneNumberId, accessToken, waId, `🔎 No se encontraron contactos para *"${q}"*.`);
      return;
    }

    const lines: string[] = [];
    for (const c of contacts.results) {
      const msgs = await db
        .prepare(
          'SELECT m.direction, m.body, m.created_at FROM messages m JOIN conversations cv ON m.conversation_id = cv.id WHERE cv.contact_id = ?1 ORDER BY m.created_at DESC LIMIT 4'
        )
        .bind(c.id)
        .all<{ direction: string; body: string; created_at: string }>();
      const historyStr = (msgs.results ?? [])
        .reverse()
        .map((m) => `  ${m.direction === 'inbound' ? '⬅️' : '➡️'} ${m.body.slice(0, 90)}`)
        .join('\n');
      lines.push(`👤 *${c.name ?? 'Sin nombre'}* (${c.phone})\n${historyStr || '  Sin mensajes'}`);
    }
    await sendWhatsAppText(phoneNumberId, accessToken, waId, `🔎 *Resultados para "${q}":*\n\n${lines.join('\n\n')}`);
  }
}

async function sendConversationPeriodMarkdown(
  db: D1Database,
  phoneNumberId: string,
  accessToken: string,
  waId: string,
  range: { label: string; fileTag: string; startUtc: string; endUtc: string }
): Promise<void> {
  const rowsRes = await db
    .prepare(
      `SELECT c.id AS contact_id, c.name, c.phone, c.wa_id, m.direction, m.msg_type, m.body, m.created_at
       FROM messages m
       JOIN conversations cv ON m.conversation_id = cv.id
       JOIN contacts c ON cv.contact_id = c.id
       WHERE m.created_at BETWEEN ?1 AND ?2
       ORDER BY c.id ASC, m.created_at ASC`
    )
    .bind(range.startUtc, range.endUtc)
    .all<PeriodMessageRow>();

  const rows = rowsRes.results ?? [];
  const leadsCountRes = await db
    .prepare('SELECT COUNT(*) AS cnt FROM leads WHERE created_at BETWEEN ?1 AND ?2')
    .bind(range.startUtc, range.endUtc)
    .first<{ cnt: number }>();

  const byUser = new Map<string, { name: string; phone: string; waId: string; msgs: PeriodMessageRow[] }>();
  let inboundCount = 0;
  let outboundCount = 0;

  for (const r of rows) {
    if (r.direction === 'inbound') inboundCount++;
    else outboundCount++;
    const existing = byUser.get(r.contact_id);
    if (existing) {
      existing.msgs.push(r);
    } else {
      byUser.set(r.contact_id, {
        name: r.name ?? 'Sin nombre',
        phone: r.phone,
        waId: r.wa_id,
        msgs: [r],
      });
    }
  }

  const lines: string[] = [
    `# 📊 Informe de Conversaciones — dPana Soft`,
    ``,
    `- **Período:** ${range.label}`,
    `- **Generado:** ${toCaracasStr(new Date().toISOString().slice(0, 19).replace('T', ' '))}`,
    ``,
    `## 📈 Resumen Analítico`,
    `| Métrica | Valor |`,
    `| :--- | ---: |`,
    `| Usuarios únicos activos | ${byUser.size} |`,
    `| Total de mensajes | ${rows.length} |`,
    `| Mensajes recibidos (clientes) | ${inboundCount} |`,
    `| Mensajes enviados (bot) | ${outboundCount} |`,
    `| Leads registrados en período | ${leadsCountRes?.cnt ?? 0} |`,
    ``,
    `---`,
    ``,
    `## 💬 Detalle Organizado por Usuario`,
  ];

  if (byUser.size === 0) {
    lines.push('', '_No se registraron conversaciones en este período._');
  } else {
    for (const [, u] of byUser) {
      lines.push('', `### 👤 ${u.name} (\`${u.phone}\`)`, `- **WhatsApp ID:** \`${u.waId}\``, `- **Mensajes en período:** ${u.msgs.length}`, '');
      for (const m of u.msgs) {
        const who = m.direction === 'inbound' ? 'Cliente' : 'Bot';
        lines.push(`- **[${toCaracasStr(m.created_at)}] ${who} (${m.msg_type}):** ${m.body.replace(/\n/g, ' ')}`);
      }
    }
  }

  const md = lines.join('\n');
  const filename = `informe-conversaciones-${range.fileTag}.md`;
  const caption =
    `📊 *${range.label}*\n` +
    `👥 Usuarios: *${byUser.size}* | 💬 Mensajes: *${rows.length}* (⬇️ ${inboundCount} / ⬆️ ${outboundCount}) | 🎯 Leads: *${leadsCountRes?.cnt ?? 0}*`;

  const sent = await sendWhatsAppDocument(phoneNumberId, accessToken, waId, filename, md, caption);
  if (!sent) {
    await sendWhatsAppText(phoneNumberId, accessToken, waId, `${caption}\n\n${md.slice(0, 3200)}`);
  }
}

async function sendUsersMarkdown(
  db: D1Database,
  phoneNumberId: string,
  accessToken: string,
  waId: string
): Promise<void> {
  const res = await db
    .prepare(
      `SELECT c.id, c.name, c.phone, c.wa_id, c.created_at,
        (SELECT COUNT(*) FROM messages m JOIN conversations cv ON m.conversation_id = cv.id WHERE cv.contact_id = c.id) AS msg_count,
        (SELECT MAX(cv.last_message_at) FROM conversations cv WHERE cv.contact_id = c.id) AS last_msg_at,
        (SELECT l.interest_app FROM leads l WHERE l.contact_id = c.id ORDER BY l.created_at DESC LIMIT 1) AS last_interest
       FROM contacts c
       ORDER BY c.created_at DESC`
    )
    .all<UserDirectoryRow>();

  const users = res.results ?? [];
  const lines: string[] = [
    `# 👥 Directorio de Usuarios — botDpanaSoft`,
    ``,
    `- **Generado:** ${toCaracasStr(new Date().toISOString().slice(0, 19).replace('T', ' '))}`,
    `- **Total de usuarios registrados:** ${users.length}`,
    ``,
    `| Nombre | Teléfono | Último Interés | Mensajes | Última Actividad (UTC-4) |`,
    `| :--- | :--- | :--- | ---: | :--- |`,
  ];

  for (const u of users) {
    lines.push(
      `| ${u.name ?? 'Sin nombre'} | ${u.phone} | ${u.last_interest ?? '—'} | ${u.msg_count} | ${toCaracasStr(u.last_msg_at)} |`
    );
  }

  const md = lines.join('\n');
  const filename = `informe-usuarios-${getCaracasRangeUtc('today').fileTag}.md`;
  const caption = `👥 *Directorio de Usuarios:* ${users.length} contactos registrados en D1.`;
  const sent = await sendWhatsAppDocument(phoneNumberId, accessToken, waId, filename, md, caption);
  if (!sent) {
    await sendWhatsAppText(phoneNumberId, accessToken, waId, `${caption}\n\n${md.slice(0, 3200)}`);
  }
}

async function sendLeadsMarkdown(
  db: D1Database,
  phoneNumberId: string,
  accessToken: string,
  waId: string
): Promise<void> {
  const res = await db
    .prepare(
      `SELECT l.interest_app, l.notes, l.status, l.created_at, c.name, c.phone
       FROM leads l
       JOIN contacts c ON l.contact_id = c.id
       ORDER BY l.created_at DESC LIMIT 200`
    )
    .all<LeadReportRow>();

  const leads = res.results ?? [];
  const byApp = new Map<string, number>();
  for (const l of leads) {
    const key = l.interest_app ?? 'General';
    byApp.set(key, (byApp.get(key) ?? 0) + 1);
  }

  const lines: string[] = [
    `# 🎯 Informe de Leads por Aplicación — dPana Soft`,
    ``,
    `- **Generado:** ${toCaracasStr(new Date().toISOString().slice(0, 19).replace('T', ' '))}`,
    `- **Total de leads:** ${leads.length}`,
    ``,
    `## 📊 Distribución por App`,
    `| Aplicación | Cantidad |`,
    `| :--- | ---: |`,
  ];

  for (const [app, cnt] of byApp) {
    lines.push(`| ${app} | ${cnt} |`);
  }

  lines.push('', `## 📋 Detalle de Prospectos`, `| Fecha (UTC-4) | Cliente | Teléfono | App de Interés | Notas |`, `| :--- | :--- | :--- | :--- | :--- |`);
  for (const l of leads) {
    lines.push(
      `| ${toCaracasStr(l.created_at)} | ${l.name ?? 'Sin nombre'} | ${l.phone} | ${l.interest_app ?? 'General'} | ${(l.notes ?? '').replace(/\n/g, ' ')} |`
    );
  }

  const md = lines.join('\n');
  const filename = `informe-leads-${getCaracasRangeUtc('today').fileTag}.md`;
  const caption = `🎯 *Informe de Leads:* ${leads.length} solicitudes registradas en Cloudflare D1.`;
  const sent = await sendWhatsAppDocument(phoneNumberId, accessToken, waId, filename, md, caption);
  if (!sent) {
    await sendWhatsAppText(phoneNumberId, accessToken, waId, `${caption}\n\n${md.slice(0, 3200)}`);
  }
}
