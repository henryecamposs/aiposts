// Fecha y hora: 2026-11-28 11:20:00-04:00
// Adaptador Opcional de Alto Riesgo: Bot Genérico WhatsApp vía Baileys QR (Sin requerir WhatsApp Business)
// Incluye guardrails anti-bloqueo obligatorios: consentimiento expreso, retardo humano 2.5–5.5s, máx 12 msg/min y pausa por respuesta humana.

import fs from 'node:fs/promises';
import path from 'node:path';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import {
  BaileysRateGuard,
  computeHumanTypingDelayMs,
  DEFAULT_BAILEYS_ANTI_BAN_POLICY,
  type BaileysQrSession,
} from '@aiposts/core';

interface WorkspaceBaileysState {
  workspaceId: string;
  socket: WASocket | null;
  status: BaileysQrSession['status'];
  qrPayload: string;
  connectedPhone?: string;
  riskConsentAccepted: boolean;
  humanPausedUntilByJid: Map<string, number>;
  webhookForwardUrl?: string;
}

export class BaileysSessionManager {
  private sessions = new Map<string, WorkspaceBaileysState>();
  private rateGuard = new BaileysRateGuard(DEFAULT_BAILEYS_ANTI_BAN_POLICY.maxMessagesPerMinute);
  private readonly authRootDir: string;
  private readonly logger = pino({ level: 'warn' });

  constructor(authRootDir = path.resolve(process.cwd(), '.baileys_sessions')) {
    this.authRootDir = authRootDir;
  }

  /**
   * Inicia una sesión WhatsApp por QR para un Workspace.
   * Exige riskConsentAccepted = true explícitamente antes de abrir conexión.
   */
  async startSession(params: {
    workspaceId: string;
    riskConsentAccepted: boolean;
    webhookForwardUrl?: string;
  }): Promise<BaileysQrSession> {
    if (!params.riskConsentAccepted) {
      throw new Error(
        'Consentimiento obligatorio: la compañía debe aceptar expresamente el aviso de alto riesgo antes de activar WhatsApp por QR.'
      );
    }

    const sessionDir = path.join(this.authRootDir, params.workspaceId.replace(/[^a-zA-Z0-9_-]/g, ''));
    await fs.mkdir(sessionDir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
    const { version } = await fetchLatestBaileysVersion();

    const record: WorkspaceBaileysState = {
      workspaceId: params.workspaceId,
      socket: null,
      status: 'pairing',
      qrPayload: '',
      riskConsentAccepted: true,
      humanPausedUntilByJid: new Map(),
      webhookForwardUrl: params.webhookForwardUrl,
    };
    this.sessions.set(params.workspaceId, record);

    const sock = makeWASocket({
      version,
      auth: state,
      logger: this.logger,
      printQRInTerminal: false,
      browser: ['AIPosts Web', 'Chrome', '1.0.0'],
      syncFullHistory: false,
      markOnlineOnConnect: false, // Más seguro frente a heurísticas anti-bot
    });
    record.socket = sock;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        record.qrPayload = qr;
        record.status = 'qr_ready';
      }
      if (connection === 'open') {
        record.status = 'connected';
        record.qrPayload = '';
        record.connectedPhone = sock.user?.id?.split(':')[0];
      } else if (connection === 'close') {
        const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)?.output
          ?.statusCode;
        if (statusCode === DisconnectReason.loggedOut) {
          record.status = 'disconnected';
          record.socket = null;
        } else {
          record.status = 'disconnected';
        }
      }
    });

    // Escuchar mensajes entrantes + detectar respuesta humana desde el teléfono (fromMe)
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const msg of messages) {
        const jid = msg.key.remoteJid;
        if (!jid || jid.endsWith('@g.us') || jid === 'status@broadcast') continue;

        // Si el comerciante respondió manualmente desde su celular → pausar bot 30 min en este chat
        if (msg.key.fromMe) {
          const pauseMs = DEFAULT_BAILEYS_ANTI_BAN_POLICY.autoPauseOnHumanReplyMinutes * 60_000;
          record.humanPausedUntilByJid.set(jid, Date.now() + pauseMs);
          continue;
        }

        const text =
          msg.message?.conversation ||
          msg.message?.extendedTextMessage?.text ||
          msg.message?.imageMessage?.caption ||
          '';
        if (!text.trim()) continue;

        const pausedUntil = record.humanPausedUntilByJid.get(jid) ?? 0;
        if (Date.now() < pausedUntil) {
          // Bot en pausa porque el humano está atendiendo esta conversación
          continue;
        }

        // Reenviar evento normalizado al webhook / motor de flujos de AIPosts si está configurado
        if (record.webhookForwardUrl) {
          await fetch(record.webhookForwardUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source: 'baileys_qr',
              workspaceId: record.workspaceId,
              externalAccountId: record.connectedPhone ?? record.workspaceId,
              senderExternalId: jid,
              senderName: msg.pushName ?? 'Cliente WhatsApp',
              text,
              receivedAtIso: new Date().toISOString(),
            }),
          }).catch(() => {});
        }
      }
    });

    return this.getSessionSnapshot(params.workspaceId);
  }

  /**
   * Envío protegido con guardrails anti-bloqueo (retardo humano + límite estricto por minuto).
   */
  async sendProtectedMessage(workspaceId: string, toPhoneOrJid: string, text: string): Promise<{ sent: boolean; reason?: string }> {
    const record = this.sessions.get(workspaceId);
    if (!record || !record.socket || record.status !== 'connected') {
      return { sent: false, reason: 'La sesión WhatsApp por QR no está conectada.' };
    }

    const rate = this.rateGuard.canSend(workspaceId);
    if (!rate.allowed) {
      return {
        sent: false,
        reason: `Protección anti-bloqueo activa: espera ${Math.ceil(rate.retryAfterMs / 1000)}s antes de enviar otro mensaje.`,
      };
    }

    const jid = toPhoneOrJid.includes('@')
      ? toPhoneOrJid
      : `${toPhoneOrJid.replace(/\D/g, '')}@s.whatsapp.net`;

    // Simular escritura humana realista antes de enviar
    await record.socket.sendPresenceUpdate('composing', jid);
    await new Promise((r) => setTimeout(r, computeHumanTypingDelayMs()));
    await record.socket.sendMessage(jid, { text });
    await record.socket.sendPresenceUpdate('paused', jid);
    this.rateGuard.recordSend(workspaceId);

    return { sent: true };
  }

  getSessionSnapshot(workspaceId: string): BaileysQrSession {
    const record = this.sessions.get(workspaceId);
    return {
      sessionId: `baileys-${workspaceId}`,
      workspaceId,
      status: record?.status ?? 'disconnected',
      qrPayload: record?.qrPayload ?? '',
      connectedPhone: record?.connectedPhone,
      expiresInSec: 45,
      antiBanPolicy: { ...DEFAULT_BAILEYS_ANTI_BAN_POLICY },
      warningBanner:
        'Conexión opcional de alto riesgo (Baileys QR): no requiere WhatsApp Business, pero se recomienda solo para atención entrante moderada bajo autorización de la compañía.',
    };
  }

  async disconnectSession(workspaceId: string): Promise<void> {
    const record = this.sessions.get(workspaceId);
    if (record?.socket) {
      await record.socket.logout().catch(() => {});
    }
    this.sessions.delete(workspaceId);
  }
}
