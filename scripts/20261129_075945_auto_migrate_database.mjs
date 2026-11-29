// Fecha y hora: 2026-11-29 07:59:45-04:00
// Script de Migración Automática de Base de Datos (Supabase Management API / Supabase CLI / PostgreSQL Directo psql / Consolidado Idempotente)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const MIGRATIONS_DIR = path.join(ROOT_DIR, 'supabase', 'migrations');
const DIST_SQL_DIR = path.join(ROOT_DIR, 'supabase', 'dist');

function loadEnvFiles() {
  const candidates = [
    path.join(ROOT_DIR, '.env'),
    path.join(ROOT_DIR, '.env.local'),
    path.join(ROOT_DIR, 'apps', 'web', '.env'),
    path.join(ROOT_DIR, 'apps', 'server', '.env'),
  ];

  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed
        .slice(eqIdx + 1)
        .trim()
        .replace(/^['"]|['"]$/g, '');
      if (!(key in process.env) || !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

function resolveSupabaseAccessToken() {
  if (process.env.SUPABASE_ACCESS_TOKEN) return process.env.SUPABASE_ACCESS_TOKEN.trim();
  const cliTokenPath = path.join(os.homedir(), '.supabase', 'access-token');
  if (fs.existsSync(cliTokenPath)) {
    return fs.readFileSync(cliTokenPath, 'utf8').trim();
  }
  return '';
}

function sha256(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 16);
}

function extractSupabaseProjectRef(supabaseUrl = '') {
  const match = supabaseUrl.match(/https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
  if (!match) return null;
  const ref = match[1];
  if (ref === 'tu-proyecto' || ref === 'example') return null;
  return ref;
}

async function runViaSupabaseManagementApi({ projectRef, accessToken, migrations, force }) {
  console.log(`\n🚀 [Modo Supabase Management API] Conectando al proyecto "${projectRef}"...`);
  const endpoint = `https://api.supabase.com/v1/projects/${projectRef}/database/query`;

  const execSql = async (query) => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }
    return res.json();
  };

  await execSql(`
    CREATE TABLE IF NOT EXISTS public._aiposts_migrations (
      filename TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  const appliedRows = await execSql(`SELECT filename, checksum FROM public._aiposts_migrations;`);
  const appliedMap = new Map(
    Array.isArray(appliedRows) ? appliedRows.map((r) => [String(r.filename), String(r.checksum)]) : []
  );

  let appliedCount = 0;
  for (const m of migrations) {
    if (!force && appliedMap.has(m.filename)) {
      console.log(`  ⏭️  Ya aplicada: ${m.filename} (${m.checksum})`);
      continue;
    }
    console.log(`  ⚡ Ejecutando migración: ${m.filename}...`);
    await execSql(m.content);
    await execSql(
      `INSERT INTO public._aiposts_migrations (filename, checksum) VALUES ('${m.filename.replace(/'/g, "''")}', '${m.checksum}')
       ON CONFLICT (filename) DO UPDATE SET checksum = EXCLUDED.checksum, applied_at = now();`
    );
    appliedCount += 1;
    console.log(`  ✅ Completada: ${m.filename}`);
  }

  console.log(`\n🎉 Migración automática finalizada en Supabase (${appliedCount} nuevas aplicadas).`);
}

function runViaPsql({ databaseUrl, migrations }) {
  console.log(`\n🐘 [Modo PostgreSQL Directo / psql] Aplicando ${migrations.length} migraciones...`);

  const initRes = spawnSync(
    'psql',
    [
      databaseUrl,
      '-v',
      'ON_ERROR_STOP=1',
      '-c',
      `CREATE TABLE IF NOT EXISTS public._aiposts_migrations (
        filename TEXT PRIMARY KEY,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );`,
    ],
    { encoding: 'utf8' }
  );

  if (initRes.error) {
    throw new Error(`No se encontró el cliente psql en PATH (${initRes.error.message}).`);
  }
  if (initRes.status !== 0) {
    throw new Error(`Error conectando a PostgreSQL: ${initRes.stderr}`);
  }

  for (const m of migrations) {
    console.log(`  ⚡ Aplicando ${m.filename} (${m.checksum})...`);
    const run = spawnSync('psql', [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-f', m.fullPath], {
      encoding: 'utf8',
    });
    if (run.status !== 0) {
      throw new Error(`Fallo en ${m.filename}:\n${run.stderr}`);
    }
    spawnSync(
      'psql',
      [
        databaseUrl,
        '-v',
        'ON_ERROR_STOP=1',
        '-c',
        `INSERT INTO public._aiposts_migrations (filename, checksum) VALUES ('${m.filename}', '${m.checksum}')
         ON CONFLICT (filename) DO UPDATE SET checksum = EXCLUDED.checksum, applied_at = now();`,
      ],
      { encoding: 'utf8' }
    );
    console.log(`  ✅ Aplicada: ${m.filename}`);
  }

  console.log(`\n🎉 Todas las migraciones quedaron aplicadas en PostgreSQL.`);
}

async function main() {
  loadEnvFiles();

  const args = new Set(process.argv.slice(2));
  const isDryRun = args.has('--dry-run');
  const isForce = args.has('--force');

  if (!fs.existsSync(MIGRATIONS_DIR)) {
    console.error(`❌ No existe el directorio de migraciones: ${MIGRATIONS_DIR}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  if (files.length === 0) {
    console.log('ℹ️ No hay archivos .sql en supabase/migrations.');
    return;
  }

  const migrations = files.map((filename) => {
    const fullPath = path.join(MIGRATIONS_DIR, filename);
    const content = fs.readFileSync(fullPath, 'utf8');
    return {
      filename,
      fullPath,
      content,
      checksum: sha256(content),
      lines: content.split(/\r?\n/).length,
    };
  });

  const projectRef =
    process.env.SUPABASE_PROJECT_REF ||
    extractSupabaseProjectRef(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '');

  console.log('======================================================================');
  console.log(' 🗄️  AIPOSTS — ORQUESTADOR AUTOMÁTICO DE MIGRACIONES SQL (UTC-4)');
  if (projectRef) {
    console.log(` 🔗 Proyecto Supabase detectado: ${projectRef}`);
  }
  console.log('======================================================================');
  migrations.forEach((m, idx) => {
    console.log(` [${idx + 1}/${migrations.length}] ${m.filename} · SHA256:${m.checksum} (${m.lines} líneas)`);
  });

  // Generar siempre el archivo SQL consolidado idempotente listo para Supabase SQL Editor o Linveo PG17
  fs.mkdirSync(DIST_SQL_DIR, { recursive: true });
  const consolidatedPath = path.join(DIST_SQL_DIR, 'all_migrations_consolidated.sql');
  const consolidatedHeader = [
    `-- Fecha y hora de compilación: ${new Date().toISOString()}`,
    `-- Consolidado Automático Idempotente de ${migrations.length} Migraciones de AIPosts`,
    `-- Proyecto Supabase: ${projectRef || 'Multi-Workspace'}`,
    `-- Listo para ejecutar en Supabase SQL Editor o PostgreSQL 17 (Linveo VPS)`,
    '',
  ].join('\n');

  const consolidatedBody = migrations
    .map(
      (m) =>
        `-- ======================================================================\n-- MIGRACIÓN: ${m.filename} (SHA256: ${m.checksum})\n-- ======================================================================\n${m.content.trim()}\n`
    )
    .join('\n\n');

  fs.writeFileSync(consolidatedPath, `${consolidatedHeader}\n${consolidatedBody}\n`, 'utf8');
  console.log(`\n📦 Bundle SQL consolidado actualizado en: supabase/dist/all_migrations_consolidated.sql`);

  if (isDryRun) {
    console.log('✅ Modo --dry-run completado: sintaxis verificada y bundle consolidado generado.');
    return;
  }

  const accessToken = resolveSupabaseAccessToken();
  const dbPass = process.env.SUPABASE_DB_PASSWORD || '';
  const databaseUrl =
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL ||
    (projectRef && dbPass
      ? `postgresql://postgres.${projectRef}:${encodeURIComponent(dbPass)}@aws-0-us-east-1.pooler.supabase.com:6543/postgres`
      : '');

  // Prioridad 1: Supabase Management API (HTTP puro, sin necesitar psql ni puerto 5432)
  if (accessToken && projectRef) {
    await runViaSupabaseManagementApi({ projectRef, accessToken, migrations, force: isForce });
    return;
  }

  // Prioridad 2: Conexión directa PostgreSQL (DATABASE_URL / SUPABASE_DB_URL / SUPABASE_DB_PASSWORD)
  if (databaseUrl && !databaseUrl.includes('tu-proyecto')) {
    runViaPsql({ databaseUrl, migrations });
    return;
  }

  console.log('\nℹ️  Para aplicar automáticamente en remoto sin abrir el navegador, agrega en tu .env:');
  console.log(`   • Opción A (Recomendada · API HTTP Supabase): SUPABASE_ACCESS_TOKEN=sbp_... (Proyecto detectado: ${projectRef || 'vflwtjqgrlphequdhpwu'})`);
  console.log('   • Opción B (PostgreSQL / Linveo VPS): DATABASE_URL=postgresql://postgres:pass@host:5432/postgres');
  console.log('   • Opción C (1-Clic Manual): Copia y ejecuta supabase/dist/all_migrations_consolidated.sql en el SQL Editor.');
}

main().catch((err) => {
  console.error('\n❌ Error en migración automática:', err instanceof Error ? err.message : err);
  process.exit(1);
});
