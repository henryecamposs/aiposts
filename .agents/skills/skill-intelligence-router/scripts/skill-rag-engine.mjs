#!/usr/bin/env node
/**
 * skill-rag-engine.mjs
 * Motor RAG Incremental de Skills (Globales, Builtin y Locales)
 * Indexación Delta O(1) basada en rutas y mtimeMs.
 * Integración con find-skills y análisis de proyectos.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { auditSkillsFreshness, PROPRIETARY_SKILLS, saveFreshnessCache, loadFreshnessCache } from './skills-freshness-checker.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');
const REFERENCES_DIR = path.join(SKILL_ROOT, 'references');
const INDEX_FILE = path.join(REFERENCES_DIR, 'skills-rag-index.json');
const CATALOG_FILE = path.join(REFERENCES_DIR, 'skills-rag-catalog.md');

// Rutas de búsqueda de skills
const WORKSPACE_DIR = process.cwd();
const USER_HOME = process.env.USERPROFILE || process.env.HOME || 'C:\\Users\\DELL';

const SEARCH_ROOTS = {
  globalConfig: path.join(USER_HOME, '.gemini', 'config', 'skills'),
  globalAgents: path.join(USER_HOME, '.agents', 'skills'),
  builtin: path.join(USER_HOME, '.gemini', 'antigravity', 'builtin', 'skills'),
  localWorkspace: path.join(WORKSPACE_DIR, '.agents', 'skills'),
};

// Categorías reconocidas y palabras clave
const CATEGORY_MAP = {
  'ui-ux-design': ['ui', 'ux', 'design', 'impeccable', 'theme', 'tailwind', 'css', 'style', 'color', 'dark', 'light', 'interface', 'frontend-design'],
  'react-frontend-performance': ['react', 'next', 'hook', 'component', 'composition', 'vite', 'render', 'compiler', 'cache', 'state', 'zustand'],
  'rag-context-memory': ['rag', 'knowledge', 'graphify', 'brain', 'memory', 'obsidian', 'context', 'retrieval', 'docs', 'catalog'],
  'backend-api-database': ['backend', 'node', 'express', 'api', 'rest', 'postgres', 'supabase', 'database', 'sql', 'prisma', 'redis', 'neon'],
  'qa-testing-security': ['qa', 'test', 'tester', 'revisor', 'audit', 'security', 'oxlint', 'accessibility', 'playwright', 'jest', 'vitest', 'bug'],
  'sdd-architecture': ['sdd', 'spec', 'analista', 'orquestador', 'architect', 'clean-code', 'senior-fullstack', 'dna'],
  'devops-deploy-packaging': ['deploy', 'docker', 'cloud', 'firebase', 'gcp', 'packager', 'git', 'changelog', 'export'],
  'marketing-docs-pdf': ['brochure', 'marketing', 'manual', 'pdf', 'campaign', 'presentation', 'interactive-manual'],
  'ai-agents-llm': ['gemini', 'genkit', 'agent', 'llm', 'prompt', 'ollama', 'polli', 'ai'],
};

// Extraer metadatos de SKILL.md
function parseSkillMd(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const frontmatterMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    let name = path.basename(path.dirname(filePath));
    let description = '';

    if (frontmatterMatch) {
      const rawYaml = frontmatterMatch[1];
      const nameMatch = rawYaml.match(/^name:\s*(.+)$/m);
      if (nameMatch) name = nameMatch[1].trim();

      const descMatch = rawYaml.match(/^description:\s*([>|-]?\s*[\s\S]*?)(?=\n[a-z_]+:|$)/m);
      if (descMatch) {
        description = descMatch[1]
          .replace(/^[>|-]\s*/, '')
          .split('\n')
          .map(line => line.trim())
          .filter(Boolean)
          .join(' ')
          .replace(/\s+/g, ' ');
      }
    }

    if (!description) {
      const bodyPreview = content.slice(0, 400).replace(/---[\s\S]*?---/, '').trim();
      description = bodyPreview.split('\n')[0] || 'Skill de automatización Antigravity';
    }

    // Inferir categorías
    const fullText = (name + ' ' + description).toLowerCase();
    const categories = [];
    for (const [category, keywords] of Object.entries(CATEGORY_MAP)) {
      if (keywords.some(kw => fullText.includes(kw))) {
        categories.push(category);
      }
    }
    if (categories.length === 0) categories.push('general-tooling');

    // Palabras clave
    const rawTokens = fullText.split(/[^a-z0-9_-]+/i).filter(t => t.length > 2);
    const keywords = Array.from(new Set(rawTokens)).slice(0, 15);

    return { name, description, categories, keywords };
  } catch (err) {
    return {
      name: path.basename(path.dirname(filePath)),
      description: 'Error al leer SKILL.md: ' + err.message,
      categories: ['general-tooling'],
      keywords: [],
    };
  }
}

// Cargar índice previo
function loadIndex() {
  if (fs.existsSync(INDEX_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(INDEX_FILE, 'utf-8'));
    } catch {
      // Si está corrupto, reindexar
    }
  }
  return {
    version: '1.0.0',
    lastSyncAt: null,
    lastWorkspaceAnalyzed: WORKSPACE_DIR,
    stats: {
      totalUniqueSkills: 0,
      syncedCount: 0,
      globalOnlyCount: 0,
      localOnlyCount: 0,
      builtinCount: 0,
      lastDeltaAdded: [],
      lastDeltaUpdated: [],
      lastDeltaRemoved: [],
    },
    skills: {},
  };
}

// Escaneo Delta O(1)
export function syncSkillsRag() {
  const index = loadIndex();
  const currentSkills = {};
  const deltaAdded = [];
  const deltaUpdated = [];

  // Mapear carpetas existentes en disco
  const discoveredPaths = {}; // skillName -> { rootKey: skillMdPath }

  for (const [rootKey, rootPath] of Object.entries(SEARCH_ROOTS)) {
    if (!fs.existsSync(rootPath)) continue;
    let entries = [];
    try {
      entries = fs.readdirSync(rootPath, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const skillName = entry.name;
      const skillMdPath = path.join(rootPath, skillName, 'SKILL.md');
      if (fs.existsSync(skillMdPath)) {
        if (!discoveredPaths[skillName]) discoveredPaths[skillName] = {};
        discoveredPaths[skillName][rootKey] = skillMdPath;
      }
    }
  }

  // Comparar y procesar Delta
  for (const [skillName, roots] of Object.entries(discoveredPaths)) {
    // Determinar la mejor ruta primaria para extraer metadatos (prioridad: Local > GlobalConfig > GlobalAgents > Builtin)
    const primaryKey = roots.localWorkspace ? 'localWorkspace' : (roots.globalConfig ? 'globalConfig' : (roots.globalAgents ? 'globalAgents' : 'builtin'));
    const primaryPath = roots[primaryKey];
    const stat = fs.statSync(primaryPath);
    const mtimeMs = stat.mtimeMs;

    const existing = index.skills[skillName];

    // Determinar estatus de scope
    let status = 'GLOBAL_ONLY';
    if (roots.localWorkspace && (roots.globalConfig || roots.globalAgents)) {
      status = 'SYNCED';
    } else if (roots.localWorkspace) {
      status = 'LOCAL_ONLY';
    } else if (roots.builtin) {
      status = 'BUILTIN';
    }

    if (existing && existing.mtimeMs === mtimeMs) {
      // Ruta ya indexada sin cambios (O(1))
      existing.paths = {
        globalConfigPath: roots.globalConfig,
        globalAgentsPath: roots.globalAgents,
        builtinPath: roots.builtin,
        localWorkspacePath: roots.localWorkspace,
      };
      existing.status = status;
      currentSkills[skillName] = existing;
    } else {
      // Es nuevo o se modificó -> Parsear solo este archivo
      const meta = parseSkillMd(primaryPath);
      const isUpdate = !!existing;

      const entry = {
        name: meta.name || skillName,
        description: meta.description,
        categories: meta.categories,
        keywords: meta.keywords,
        paths: {
          globalConfigPath: roots.globalConfig,
          globalAgentsPath: roots.globalAgents,
          builtinPath: roots.builtin,
          localWorkspacePath: roots.localWorkspace,
        },
        status,
        mtimeMs,
        indexedAt: new Date().toISOString(),
      };

      currentSkills[skillName] = entry;
      if (isUpdate) deltaUpdated.push(skillName);
      else deltaAdded.push(skillName);
    }
  }

  // Detectar eliminados
  const deltaRemoved = Object.keys(index.skills).filter(name => !currentSkills[name]);

  // Actualizar stats
  let syncedCount = 0;
  let globalOnlyCount = 0;
  let localOnlyCount = 0;
  let builtinCount = 0;

  for (const item of Object.values(currentSkills)) {
    if (item.status === 'SYNCED') syncedCount++;
    else if (item.status === 'GLOBAL_ONLY') globalOnlyCount++;
    else if (item.status === 'LOCAL_ONLY') localOnlyCount++;
    else if (item.status === 'BUILTIN') builtinCount++;
  }

  index.lastSyncAt = new Date().toISOString();
  index.lastWorkspaceAnalyzed = WORKSPACE_DIR;
  index.stats = {
    totalUniqueSkills: Object.keys(currentSkills).length,
    syncedCount,
    globalOnlyCount,
    localOnlyCount,
    builtinCount,
    lastDeltaAdded: deltaAdded,
    lastDeltaUpdated: deltaUpdated,
    lastDeltaRemoved: deltaRemoved,
  };
  index.skills = currentSkills;

  if (!fs.existsSync(REFERENCES_DIR)) {
    fs.mkdirSync(REFERENCES_DIR, { recursive: true });
  }

  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2), 'utf-8');
  generateMarkdownCatalog(index);

  return index;
}

// Generar Catálogo Markdown
function generateMarkdownCatalog(index) {
  const lines = [
    '# 📚 Catálogo RAG Unificado de Skills (Antigravity)',
    '',
    `> **Última sincronización:** ${index.lastSyncAt}  `,
    `> **Total de Skills Indexados:** ${index.stats.totalUniqueSkills} | **Sincronizados (Local y Global):** ${index.stats.syncedCount} | **Solo Global:** ${index.stats.globalOnlyCount} | **Solo Local:** ${index.stats.localOnlyCount}`,
    '',
    '---',
    '',
  ];

  const grouped = {};
  for (const skill of Object.values(index.skills)) {
    for (const cat of skill.categories) {
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(skill);
    }
  }

  for (const [cat, skills] of Object.entries(grouped)) {
    lines.push(`## 🏷️ Categoría: \`${cat}\` (${skills.length} skills)`);
    lines.push('');
    for (const s of skills.sort((a, b) => a.name.localeCompare(b.name))) {
      const badge = s.status === 'SYNCED' ? '🟢 Local + Global' : (s.status === 'LOCAL_ONLY' ? '🟡 Solo Local' : (s.status === 'GLOBAL_ONLY' ? '🔵 Solo Global' : '⚪ Built-in'));
      lines.push(`- **\`${s.name}\`** [${badge}]: ${s.description}`);
    }
    lines.push('');
  }

  fs.writeFileSync(CATALOG_FILE, lines.join('\n'), 'utf-8');
}

// Analizar Petición contra Proyecto y Skills
export function analyzeRequest(userQuery = '') {
  const index = syncSkillsRag();
  const queryLower = (userQuery || '').toLowerCase();

  // Detectar huella del proyecto actual
  const projectFootprint = {
    hasPackageJson: fs.existsSync(path.join(WORKSPACE_DIR, 'package.json')),
    hasBrain: fs.existsSync(path.join(WORKSPACE_DIR, '.brain')),
    hasRag: fs.existsSync(path.join(WORKSPACE_DIR, 'rag')),
    hasSupabase: fs.existsSync(path.join(WORKSPACE_DIR, 'supabase')),
    hasComponents: fs.existsSync(path.join(WORKSPACE_DIR, 'src', 'components')),
    dependencies: {},
  };

  if (projectFootprint.hasPackageJson) {
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(WORKSPACE_DIR, 'package.json'), 'utf-8'));
      projectFootprint.dependencies = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    } catch {}
  }

  // Puntuación semántica de skills para la consulta
  const scored = [];
  const queryTokens = queryLower.split(/[^a-z0-9_-]+/i).filter(t => t.length > 2);

  for (const skill of Object.values(index.skills)) {
    let score = 0;
    const textToMatch = `${skill.name} ${skill.description} ${skill.categories.join(' ')} ${skill.keywords.join(' ')}`.toLowerCase();

    for (const token of queryTokens) {
      if (skill.name.toLowerCase().includes(token)) score += 10;
      else if (skill.categories.some(c => c.toLowerCase().includes(token))) score += 6;
      else if (textToMatch.includes(token)) score += 3;
    }

    if (score > 0) {
      scored.push({ skill, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Clasificar en los 3 niveles
  const localActive = [];
  const globalToImport = [];

  for (const item of scored.slice(0, 15)) {
    const s = item.skill;
    if (s.status === 'SYNCED' || s.status === 'LOCAL_ONLY') {
      localActive.push(s);
    } else if (s.status === 'GLOBAL_ONLY') {
      globalToImport.push(s);
    }
  }

  // Sugerencias de internet con find-skills recomendadas
  const internetSearchQueries = [];
  if (queryLower.includes('apariencia') || queryLower.includes('diseño') || queryLower.includes('ui') || queryLower.includes('ux')) {
    internetSearchQueries.push('ui-ux-pro-max', 'impeccable', 'design system');
  }
  if (queryLower.includes('rag') || queryLower.includes('conocimiento') || queryLower.includes('memoria')) {
    internetSearchQueries.push('rag implementation', 'knowledge base', 'context');
  }
  if (queryLower.includes('componente') || queryLower.includes('react') || queryLower.includes('eficiente') || queryLower.includes('rendimiento')) {
    internetSearchQueries.push('vercel-react-best-practices', 'react performance', 'animation performance');
  }
  if (internetSearchQueries.length === 0) {
    internetSearchQueries.push(queryTokens.slice(0, 2).join(' ') || 'best practices');
  }

  return {
    query: userQuery,
    indexStats: index.stats,
    projectFootprint,
    localActive,
    globalToImport,
    internetSearchQueries: Array.from(new Set(internetSearchQueries)),
  };
}

// Importar skills de Global a Local
export function importSkills(skillNames = []) {
  const index = syncSkillsRag();
  const results = [];
  const targetDir = path.join(WORKSPACE_DIR, '.agents', 'skills');

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  for (const name of skillNames) {
    const skill = index.skills[name];
    if (!skill) {
      results.push({ name, success: false, message: 'Skill no encontrado en el índice' });
      continue;
    }
    const sourceDir = skill.paths.globalConfigPath ? path.dirname(skill.paths.globalConfigPath) : (skill.paths.globalAgentsPath ? path.dirname(skill.paths.globalAgentsPath) : null);
    if (!sourceDir || !fs.existsSync(sourceDir)) {
      results.push({ name, success: false, message: 'No tiene ruta física global válida' });
      continue;
    }

    const destDir = path.join(targetDir, name);
    copyDirectoryRecursive(sourceDir, destDir);
    results.push({ name, success: true, message: `Importado exitosamente a .agents/skills/${name}` });
  }

  // Re-sincronizar índice tras la importación
  syncSkillsRag();
  return results;
}

// Promover skills de Local a Global
export function promoteSkills(skillNames = []) {
  const index = syncSkillsRag();
  const results = [];
  const targetDir = SEARCH_ROOTS.globalConfig;

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  for (const name of skillNames) {
    const skill = index.skills[name];
    if (!skill || !skill.paths.localWorkspacePath) {
      results.push({ name, success: false, message: 'Skill no encontrado localmente' });
      continue;
    }
    const sourceDir = path.dirname(skill.paths.localWorkspacePath);
    const destDir = path.join(targetDir, name);
    copyDirectoryRecursive(sourceDir, destDir);
    results.push({ name, success: true, message: `Promovido exitosamente a Global: ${destDir}` });
  }

  syncSkillsRag();
  return results;
}

function copyDirectoryRecursive(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirectoryRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

// CLI Runner
const args = process.argv.slice(2);
if (args.includes('--sync')) {
  console.log('⚡ Sincronizando Índice RAG Incremental...');
  const idx = syncSkillsRag();
  console.log(`✅ Listo. Skills totales: ${idx.stats.totalUniqueSkills} (Nuevos: ${idx.stats.lastDeltaAdded.length}, Actualizados: ${idx.stats.lastDeltaUpdated.length}, Eliminados: ${idx.stats.lastDeltaRemoved.length})`);
  console.log(`   Sincronizados (Local+Global): ${idx.stats.syncedCount} | Solo Global: ${idx.stats.globalOnlyCount} | Solo Local: ${idx.stats.localOnlyCount}`);
} else if (args.includes('--analyze')) {
  const qIdx = args.indexOf('--analyze');
  const query = args[qIdx + 1] || 'mejorar apariencia del sitio, mejorar el rag del proyecto, crear componentes eficientes';
  const res = analyzeRequest(query);
  console.log(JSON.stringify(res, null, 2));
} else if (args.includes('--import')) {
  const iIdx = args.indexOf('--import');
  const toImport = (args[iIdx + 1] || '').split(',').map(s => s.trim()).filter(Boolean);
  const res = importSkills(toImport);
  console.log(JSON.stringify(res, null, 2));
} else if (args.includes('--promote')) {
  const pIdx = args.indexOf('--promote');
  const toPromote = (args[pIdx + 1] || '').split(',').map(s => s.trim()).filter(Boolean);
  const res = promoteSkills(toPromote);
  console.log(JSON.stringify(res, null, 2));
} else if (args.includes('--audit-freshness')) {
  const idx = syncSkillsRag();
  const allSkillsList = Object.values(idx.skills);
  const audit = auditSkillsFreshness(allSkillsList);
  console.log(JSON.stringify(audit, null, 2));
} else if (args.includes('--mark-audited')) {
  const idx = syncSkillsRag();
  const cache = loadFreshnessCache();
  cache.lastAudit = Date.now();
  for (const skName of Object.keys(idx.skills)) {
    if (!PROPRIETARY_SKILLS.has(skName)) {
      cache.auditedSkills[skName] = Date.now();
    }
  }
  saveFreshnessCache(cache);
  console.log(JSON.stringify({ success: true, message: 'Auditoría registrada. Cuota protegida por 7 días.' }));
}
