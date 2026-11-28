// Fecha y hora: 2026-11-27 06:53:30-04:00
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DEFAULT_VAULT = 'C:/Users/DELL/OneDrive/boveda Conocimientos/Conocimientos';
const DEFAULT_PROJECTS_ROOT = 'C:/Users/DELL/Documents/dPana Projects';
const DEFAULT_GLOBAL_SKILLS = 'C:/Users/DELL/.gemini/config/skills';
const DEFAULT_STATE_FILE = 'C:/Users/DELL/.gemini/config/dna-memory/second-brain-state.json';

const CLAUDE_EXPERT_SET = new Set([
  'obsidian-markdown', 'obsidian-bases', 'obsidian-cli', 'json-canvas', 'obsidian-headless', 'defuddle',
  'brainstorming', 'systematic-debugging', 'verification-before-completion', 'writing-plans',
  'requesting-code-review', 'receiving-code-review', 'dispatching-parallel-agents',
  'continuous-learning-v2', 'verification-loop', 'strategic-compact', 'iterative-retrieval',
  'security-review', 'typescript-patterns', 'frontend-patterns'
]);

const CUSTOM_DPANA_SET = new Set([
  'analista-specs', 'coding-dna-evolver', 'date-timezone-manager', 'deploy', 'dev-node', 'dev-react',
  'fullstack-gcp-orchestrator', 'guardian-secretos', 'html-to-pdf-exporter', 'linveo-vps-ops',
  'nodejs-all-in-one-packager', 'obsidian-docs', 'ollama-sdd-agent', 'project-brain',
  'project-dna-pattern-learner', 'project-init', 'qa-revisor', 'second-brain-obsidian-sync',
  'skill-intelligence-router'
]);

const MARKETING_SET = new Set([
  'ad-creative', 'content-strategy', 'copywriting', 'launch', 'lead-magnets',
  'marketing-psychology', 'programmatic-seo', 'seo', 'social', 'video'
]);

const UTILITIES_SET = new Set([
  'audit-context-building', 'browser-use', 'changelog-automation', 'extract-design-system',
  'find-skills', 'graphify', 'oxlint', 'pdf-official', 'polli', 'prompt-engineering',
  'security-audit', 'skill-creator', 'theme-factory', 'xlsx-official'
]);

const BLENDER_RE = /(blender|horror|style|mood|worlds|genre-|artist|rigging|sculpt|retopolog|uv-workflow|texture-workflow|lod-pipeline|collision-proxy|export-pipeline|unity-export|unreal-export|godot-export|cloth-sim|physics-sim|hair-groom|lighting|lookdev|materials|rendering|compositing|^animation$|camera-cinematography|vfx-fx|geometry-nodes|procedural-modeling|scene-assembly|set-dressing|asset-optimization|archviz|^qa-review$|^references$|character-archetypes|hard-surface|neon-retrofuturism|visual-console-eras)/;

const SUBDIR_EMOJI = {
  scripts: '⚙️ scripts',
  references: '📚 references',
  reference: '📚 reference',
  assets: '🎨 assets',
  examples: '🧪 examples',
  resources: '📦 resources',
  hooks: '🪝 hooks',
  agents: '🤖 agents',
  commands: '⌨️ commands',
  templates: '📄 templates',
  docs: '📖 docs',
  rules: '📜 rules',
  tests: '🧪 tests',
  config: '⚙️ config',
  data: '📊 data',
};

const IGNORE_NAMES = new Set(['node_modules', '.git', '__pycache__', '.DS_Store', 'dist', 'build', '.venv', 'venv']);

function nowIsoLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}-04:00`;
}

function classifyGlobalSkill(name) {
  if (CUSTOM_DPANA_SET.has(name)) return { bucket: 'custom_global', relDir: '🛠️ 03 - Skills Personalizados/🌍 Globales dPana', emoji: '🛠️' };
  if (CLAUDE_EXPERT_SET.has(name)) return { bucket: 'claude_expert', relDir: '🌐 04 - Skills Comunes y Expertos/🧠 Expertos Claude para Antigravity', emoji: '🧠' };
  if (MARKETING_SET.has(name)) return { bucket: 'marketing', relDir: '🧰 05 - Skills Utilitarios y Herramientas/📢 Marketing y Contenido', emoji: '📢' };
  if (UTILITIES_SET.has(name)) return { bucket: 'utilities', relDir: '🧰 05 - Skills Utilitarios y Herramientas/🔧 Herramientas y Documentos', emoji: '🔧' };
  if (BLENDER_RE.test(name)) return { bucket: 'blender_3d', relDir: '🧰 05 - Skills Utilitarios y Herramientas/🎨 Pack 3D Blender', emoji: '🎨' };
  return { bucket: 'dev_common', relDir: '🌐 04 - Skills Comunes y Expertos/💻 Desarrollo Fullstack y UI', emoji: '💻' };
}

function extractSkillMeta(skillDir, fallbackName) {
  const skillMd = path.join(skillDir, 'SKILL.md');
  let name = fallbackName;
  let description = 'Sin descripción.';
  if (fs.existsSync(skillMd)) {
    const raw = fs.readFileSync(skillMd, 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (fm) {
      const body = fm[1];
      const nm = body.match(/^name:\s*["']?([^\r\n"']+)["']?/m);
      if (nm) name = nm[1].trim();
      // Handle single-line or folded multiline YAML description
      const dm = body.match(/^description:\s*(?:[>-]+\s*\r?\n((?:\s+[^\r\n]+\r?\n?)+)|["']?([^\r\n"']+)["']?)/m);
      if (dm) {
        description = (dm[1] || dm[2] || '').replace(/\s+/g, ' ').trim();
      }
    }
  }
  return { name, description: description.slice(0, 220) };
}

function copySkillMirror(srcDir, destDir, maxFileBytes = 512 * 1024) {
  fs.mkdirSync(destDir, { recursive: true });
  let count = 0;
  for (const e of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (IGNORE_NAMES.has(e.name) || e.name.startsWith('.git')) continue;
    const sp = path.join(srcDir, e.name);
    if (e.isDirectory()) {
      const cleanSub = SUBDIR_EMOJI[e.name.toLowerCase()] || `📁 ${e.name}`;
      count += copySkillMirror(sp, path.join(destDir, cleanSub), maxFileBytes);
    } else if (e.isFile()) {
      const st = fs.statSync(sp);
      if (st.size > maxFileBytes) continue; // skip large binary blobs
      const dp = path.join(destDir, e.name);
      // Only rewrite if missing or content differs
      let needsWrite = true;
      if (fs.existsSync(dp)) {
        const dstStat = fs.statSync(dp);
        if (dstStat.size === st.size && dstStat.mtimeMs >= st.mtimeMs) needsWrite = false;
      }
      if (needsWrite) {
        fs.copyFileSync(sp, dp);
      }
      count++;
    }
  }
  return count;
}

function computeSourceFingerprint(globalSkillsDir, projectsRoot) {
  const hash = crypto.createHash('sha256');
  const feedStat = (p) => {
    if (!fs.existsSync(p)) return;
    const st = fs.statSync(p);
    hash.update(`${p}:${st.size}:${Math.floor(st.mtimeMs)}\n`);
  };
  for (const f of [
    'C:/Users/DELL/.gemini/GEMINI.md',
    'C:/Users/DELL/.gemini/config/rules/coding-dna-evolved.md',
    'C:/Users/DELL/.gemini/config/hooks.json',
    'C:/Users/DELL/.agents/AGENTS.md',
    'C:/Users/DELL/.claude/CLAUDE.md',
  ]) feedStat(f);

  if (fs.existsSync(globalSkillsDir)) {
    for (const d of fs.readdirSync(globalSkillsDir).sort()) {
      feedStat(path.join(globalSkillsDir, d, 'SKILL.md'));
    }
  }
  if (fs.existsSync(projectsRoot)) {
    for (const d of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const rdir = path.join(projectsRoot, d.name, '.agents/rules');
      if (fs.existsSync(rdir)) {
        for (const f of fs.readdirSync(rdir).sort()) feedStat(path.join(rdir, f));
      }
    }
  }
  return hash.digest('hex').slice(0, 16);
}

export function syncSecondBrain(options = {}) {
  const vaultRoot = options.vault || DEFAULT_VAULT;
  const projectsRoot = options.projectsRoot || DEFAULT_PROJECTS_ROOT;
  const globalSkillsDir = options.globalSkills || DEFAULT_GLOBAL_SKILLS;
  const stateFile = options.stateFile || DEFAULT_STATE_FILE;
  const ifChanged = !!options.ifChanged;

  const aiRoot = path.join(vaultRoot, '03 - 🤖 Antigravity & IA');
  const fingerprint = computeSourceFingerprint(globalSkillsDir, projectsRoot);

  if (ifChanged && fs.existsSync(stateFile)) {
    try {
      const prev = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      if (prev.checksum_hash === fingerprint) {
        return { skipped: true, reason: 'no_changes', checksum_hash: fingerprint };
      }
    } catch {}
  }

  const now = nowIsoLocal();

  // 1. Sync ALL Global Skills
  const catalogs = {
    custom_global: [],
    custom_project: [],
    claude_expert: [],
    dev_common: [],
    utilities: [],
    marketing: [],
    blender_3d: []
  };

  const globalSkillNames = fs.existsSync(globalSkillsDir)
    ? fs.readdirSync(globalSkillsDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()
    : [];
  const globalSet = new Set(globalSkillNames);

  for (const sName of globalSkillNames) {
    const src = path.join(globalSkillsDir, sName);
    if (!fs.existsSync(path.join(src, 'SKILL.md'))) continue;
    const cls = classifyGlobalSkill(sName);
    const meta = extractSkillMeta(src, sName);
    const destFolderName = `${cls.emoji} ${sName}`;
    const dest = path.join(aiRoot, cls.relDir, destFolderName);
    copySkillMirror(src, dest);
    catalogs[cls.bucket].push({
      id: sName,
      name: meta.name,
      description: meta.description,
      vaultLink: `03 - 🤖 Antigravity & IA/${cls.relDir}/${destFolderName}/SKILL`,
      sourceDir: src
    });
  }

  // 2. Sync Unique Project-Only Custom Skills (from dPana Projects/*/.agents/skills)
  const seenProjectSkills = new Map();
  if (fs.existsSync(projectsRoot)) {
    for (const e of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const pSkills = path.join(projectsRoot, e.name, '.agents', 'skills');
      if (!fs.existsSync(pSkills)) continue;
      for (const s of fs.readdirSync(pSkills, { withFileTypes: true })) {
        if (!s.isDirectory() || globalSet.has(s.name)) continue;
        const src = path.join(pSkills, s.name);
        if (!fs.existsSync(path.join(src, 'SKILL.md'))) continue;
        if (!seenProjectSkills.has(s.name)) {
          seenProjectSkills.set(s.name, { src, projects: [e.name] });
        } else {
          seenProjectSkills.get(s.name).projects.push(e.name);
        }
      }
    }
  }

  for (const [sName, info] of [...seenProjectSkills.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const meta = extractSkillMeta(info.src, sName);
    const destFolderName = `📦 ${sName}`;
    const relDir = '🛠️ 03 - Skills Personalizados/📦 Exclusivos de Proyecto';
    const dest = path.join(aiRoot, relDir, destFolderName);
    copySkillMirror(info.src, dest);
    catalogs.custom_project.push({
      id: sName,
      name: meta.name,
      description: meta.description,
      projects: info.projects,
      vaultLink: `03 - 🤖 Antigravity & IA/${relDir}/${destFolderName}/SKILL`
    });
  }

  // 3. Mirror ALL Global Rules & Expert Reference Rules
  const globalRulesDest = path.join(aiRoot, '📜 02 - Reglas Globales y por Proyecto/🌍 Globales');
  fs.mkdirSync(globalRulesDest, { recursive: true });
  const globalRuleSources = [
    ['C:/Users/DELL/.gemini/GEMINI.md', '🏛️ GEMINI.md (Directiva Maestra Global).md'],
    ['C:/Users/DELL/.gemini/config/rules/coding-dna-evolved.md', '🧬 coding-dna-evolved.md (Reglas Auto-Evolucionadas).md'],
    ['C:/Users/DELL/.agents/AGENTS.md', '🤖 AGENTS.md (Global Agents).md'],
    ['C:/Users/DELL/.agents/rules/graphify.md', '🕸️ graphify.md (Regla Global).md'],
    ['C:/Users/DELL/.agents/rules/sdd_orchestrator.md', '📐 sdd_orchestrator.md (Regla Global).md'],
    ['C:/Users/DELL/.claude/CLAUDE.md', '🧠 CLAUDE.md (Global Claude).md'],
  ];
  const mirroredGlobalRules = [];
  for (const [src, destName] of globalRuleSources) {
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(globalRulesDest, destName));
      mirroredGlobalRules.push(destName);
    }
  }
  // Also copy ECC expert reference rules
  const eccRefSrc = 'C:/Users/DELL/.gemini/config/rules/claude-expert-references';
  if (fs.existsSync(eccRefSrc)) {
    for (const sub of fs.readdirSync(eccRefSrc, { withFileTypes: true })) {
      if (sub.isDirectory()) {
        const destSub = path.join(globalRulesDest, `🧠 ${sub.name}`);
        copySkillMirror(path.join(eccRefSrc, sub.name), destSub);
      }
    }
  }

  // 4. Mirror ALL Project-Specific Rules
  const projRulesDestRoot = path.join(aiRoot, '📜 02 - Reglas Globales y por Proyecto/📦 Por Proyecto');
  fs.mkdirSync(projRulesDestRoot, { recursive: true });
  const mirroredProjectRules = {};
  if (fs.existsSync(projectsRoot)) {
    const scanProjectRules = (projName, projDir) => {
      const found = [];
      for (const f of ['AGENTS.md', 'GEMINI.md', 'CLAUDE.md']) {
        const fp = path.join(projDir, f);
        if (fs.existsSync(fp)) found.push([fp, f]);
      }
      const rdir = path.join(projDir, '.agents/rules');
      if (fs.existsSync(rdir)) {
        for (const rf of fs.readdirSync(rdir).filter(x => x.endsWith('.md'))) {
          found.push([path.join(rdir, rf), rf]);
        }
      }
      if (found.length > 0) {
        const destFolder = path.join(projRulesDestRoot, `📦 ${projName}`);
        fs.mkdirSync(destFolder, { recursive: true });
        mirroredProjectRules[projName] = [];
        for (const [sp, fn] of found) {
          fs.copyFileSync(sp, path.join(destFolder, fn));
          mirroredProjectRules[projName].push(fn);
        }
      }
    };
    for (const e of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      if (['backends', 'frontends', 'others'].includes(e.name)) {
        for (const sub of fs.readdirSync(path.join(projectsRoot, e.name), { withFileTypes: true })) {
          if (sub.isDirectory()) scanProjectRules(sub.name, path.join(projectsRoot, e.name, sub.name));
        }
      } else {
        scanProjectRules(e.name, path.join(projectsRoot, e.name));
      }
    }
  }

  // 5. Mirror Global Workflows & Hooks Summary
  const wfDest = path.join(aiRoot, '🔄 06 - Workflows y Automatizaciones');
  fs.mkdirSync(path.join(wfDest, '⚡ Workflows Globales Gemini'), { recursive: true });
  fs.mkdirSync(path.join(wfDest, '🧭 Workflows Globales Agents'), { recursive: true });
  const copyMdFiles = (srcDir, dstDir) => {
    const list = [];
    if (!fs.existsSync(srcDir)) return list;
    for (const f of fs.readdirSync(srcDir, { withFileTypes: true })) {
      if (f.isFile() && f.name.endsWith('.md')) {
        fs.copyFileSync(path.join(srcDir, f.name), path.join(dstDir, f.name));
        list.push(f.name);
      }
    }
    return list;
  };
  const wfGemini = copyMdFiles('C:/Users/DELL/.gemini/config/workflows', path.join(wfDest, '⚡ Workflows Globales Gemini'));
  const wfAgents = copyMdFiles('C:/Users/DELL/.agents/workflows', path.join(wfDest, '🧭 Workflows Globales Agents'));

  const hooksPath = 'C:/Users/DELL/.gemini/config/hooks.json';
  const hooksContent = fs.existsSync(hooksPath) ? fs.readFileSync(hooksPath, 'utf8') : '{}';
  fs.writeFileSync(
    path.join(wfDest, '🪝 Hooks Activos de Antigravity.md'),
    `---\ntitle: "🪝 Hooks Activos de Antigravity"\nupdated: "${now}"\ntags: [antigravity, hooks, automatizacion]\n---\n\n# 🪝 Hooks de Ciclo de Vida (Antigravity)\n\nEspejo sincronizado de \`~/.gemini/config/hooks.json\`.\n\n\`\`\`json\n${hooksContent.trim()}\n\`\`\`\n\n## 🔗 Enlaces\n- [[03 - 🤖 Antigravity & IA/🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev|🤖 Hub Antigravity]]\n`,
    'utf8'
  );

  // 6. Generate Catalog MOCs in Obsidian
  const esc = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

  // 6a. Personalizados MOC
  fs.writeFileSync(
    path.join(aiRoot, '🛠️ 03 - Skills Personalizados/🗺️ 00 - Catalogo Skills Personalizados.md'),
    `---\ntitle: "🛠️ Catálogo de Skills Personalizados (Henry / dPana)"\nupdated: "${now}"\ntags: [antigravity, skills, personalizados, dpana, moc]\n---\n\n# 🛠️ Catálogo de Skills Personalizados — dPana Soft\n\n> Última sincronización automática: \`${now}\`\n> Total globales propios: **${catalogs.custom_global.length}** | Exclusivos de proyecto: **${catalogs.custom_project.length}**\n\n## 🌍 Skills Personalizados Globales (\`~/.gemini/config/skills/\`)\n\n| Skill | Descripción |\n| :--- | :--- |\n${catalogs.custom_global.map(s => `| [[${s.vaultLink}\\|🛠️ ${s.id}]] | ${esc(s.description)} |`).join('\n')}\n\n## 📦 Skills Exclusivos de Proyecto (\`<repo>/.agents/skills/\`)\n\n| Skill | Proyectos | Descripción |\n| :--- | :--- | :--- |\n${catalogs.custom_project.map(s => `| [[${s.vaultLink}\\|📦 ${s.id}]] | ${esc(s.projects.join(', '))} | ${esc(s.description)} |`).join('\n')}\n\n---\n- Volver a [[03 - 🤖 Antigravity & IA/🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev|🤖 Hub Antigravity]]\n`,
    'utf8'
  );

  // 6b. Comunes y Expertos MOC
  fs.writeFileSync(
    path.join(aiRoot, '🌐 04 - Skills Comunes y Expertos/🗺️ 00 - Catalogo Skills Comunes y Expertos.md'),
    `---\ntitle: "🌐 Catálogo de Skills Comunes y Expertos Claude → Antigravity"\nupdated: "${now}"\ntags: [antigravity, skills, claude-expertos, fullstack, moc]\n---\n\n# 🌐 Skills Comunes y Expertos de Claude para Antigravity\n\n> Última sincronización automática: \`${now}\`\n> Expertos Claude adaptados: **${catalogs.claude_expert.length}** | Desarrollo Fullstack y UI: **${catalogs.dev_common.length}**\n\n## 🧠 Expertos Claude Adaptados a Antigravity\nIncluye paquetes oficiales de **obsidianmd/obsidian-skills** (*kepano*), **obra/superpowers** (*Jesse Vincent*) y **affaan-m/everything-claude-code (ECC)**.\n\n| Skill | Descripción |\n| :--- | :--- |\n${catalogs.claude_expert.map(s => `| [[${s.vaultLink}\\|🧠 ${s.id}]] | ${esc(s.description)} |`).join('\n')}\n\n## 💻 Desarrollo Fullstack, Arquitectura y UI\n\n| Skill | Descripción |\n| :--- | :--- |\n${catalogs.dev_common.map(s => `| [[${s.vaultLink}\\|💻 ${s.id}]] | ${esc(s.description)} |`).join('\n')}\n\n---\n- Volver a [[03 - 🤖 Antigravity & IA/🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev|🤖 Hub Antigravity]]\n`,
    'utf8'
  );

  // 6c. Utilitarios MOC
  fs.writeFileSync(
    path.join(aiRoot, '🧰 05 - Skills Utilitarios y Herramientas/🗺️ 00 - Catalogo Skills Utilitarios.md'),
    `---\ntitle: "🧰 Catálogo de Skills Utilitarios, Marketing y Pack 3D"\nupdated: "${now}"\ntags: [antigravity, skills, utilitarios, marketing, blender, moc]\n---\n\n# 🧰 Skills Utilitarios, Marketing y Pack 3D Blender\n\n> Última sincronización automática: \`${now}\`\n> Utilitarios: **${catalogs.utilities.length}** | Marketing: **${catalogs.marketing.length}** | Pack 3D Blender: **${catalogs.blender_3d.length}**\n\n## 🔧 Herramientas, Documentos, QA y Seguridad\n\n| Skill | Descripción |\n| :--- | :--- |\n${catalogs.utilities.map(s => `| [[${s.vaultLink}\\|🔧 ${s.id}]] | ${esc(s.description)} |`).join('\n')}\n\n## 📢 Marketing, Copywriting y Crecimiento\n\n| Skill | Descripción |\n| :--- | :--- |\n${catalogs.marketing.map(s => `| [[${s.vaultLink}\\|📢 ${s.id}]] | ${esc(s.description)} |`).join('\n')}\n\n## 🎨 Pack 3D Blender y Dirección de Arte (${catalogs.blender_3d.length} skills)\n\n${catalogs.blender_3d.map(s => `- [[${s.vaultLink}|🎨 ${s.id}]]`).join('\n')}\n\n---\n- Volver a [[03 - 🤖 Antigravity & IA/🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev|🤖 Hub Antigravity]]\n`,
    'utf8'
  );

  // 6d. Reglas MOC
  fs.writeFileSync(
    path.join(aiRoot, '📜 02 - Reglas Globales y por Proyecto/🗺️ 00 - Indice de Reglas.md'),
    `---\ntitle: "📜 Índice Maestro de Reglas Globales y por Proyecto"\nupdated: "${now}"\ntags: [antigravity, reglas, sdd, dna, moc]\n---\n\n# 📜 Reglas Globales y por Proyecto (Antigravity)\n\n> Sincronizado automáticamente: \`${now}\`\n\n## 🌍 Reglas Globales Activas\n${mirroredGlobalRules.map(f => `- [[03 - 🤖 Antigravity & IA/📜 02 - Reglas Globales y por Proyecto/🌍 Globales/${f.replace(/\.md$/, '')}|${f.replace(/\.md$/, '')}]]`).join('\n')}\n\n> [!TIP] Referencias Expertas ECC\n> También se respaldaron las reglas de referencia de **Everything Claude Code** (\`ecc-common\` y \`ecc-typescript\`) dentro de \`🌍 Globales/\`.\n\n## 📦 Reglas Específicas por Proyecto\n${Object.entries(mirroredProjectRules).map(([proj, files]) => `### 📦 ${proj}\n${files.map(f => `- [[03 - 🤖 Antigravity & IA/📜 02 - Reglas Globales y por Proyecto/📦 Por Proyecto/📦 ${proj}/${f.replace(/\.md$/, '')}|${f}]]`).join('\n')}`).join('\n\n')}\n\n---\n- Ver evolución automática de reglas en [[03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/🧬 01 - Perfil ADN de Programacion (Actual)|🧬 Perfil ADN de Programación]]\n- Volver a [[03 - 🤖 Antigravity & IA/🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev|🤖 Hub Antigravity]]\n`,
    'utf8'
  );

  // 6e. Hub Maestro Antigravity & IA
  const totalSkills = catalogs.custom_global.length + catalogs.custom_project.length + catalogs.claude_expert.length + catalogs.dev_common.length + catalogs.utilities.length + catalogs.marketing.length + catalogs.blender_3d.length;
  fs.writeFileSync(
    path.join(aiRoot, '🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev.md'),
    `---\ntitle: "🤖 Hub Maestro Antigravity & Segundo Cerebro de Ingeniería"\nupdated: "${now}"\ntags: [antigravity, segundo-cerebro, skills, reglas, dna, moc]\n---\n\n# 🤖 Hub Antigravity & Segundo Cerebro de Ingeniería\n\n> **Última sincronización:** \`${now}\` | **Total Skills Respaldados:** \`${totalSkills}\` | **Proyectos con Reglas:** \`${Object.keys(mirroredProjectRules).length}\`\n\n## 🧭 Mapa del Ecosistema IA\n\n1. **🧬 ADN de Programación & Auto-Evolución de Reglas:**\n   - [[03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/🧬 01 - Perfil ADN de Programacion (Actual)|🧬 01 - Perfil ADN de Programación (Estándares Activos)]]\n   - [[03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/🔬 02 - Metodologias en Observacion (Instintos)|🔬 02 - Metodologías en Observación (Instintos)]]\n   - [[03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/📜 03 - Historial de Evolucion y Reglas Reemplazadas|📜 03 - Historial de Evolución y Reglas Reemplazadas]]\n2. **📜 Reglas Globales y por Proyecto:**\n   - [[03 - 🤖 Antigravity & IA/📜 02 - Reglas Globales y por Proyecto/🗺️ 00 - Indice de Reglas|📜 Índice Maestro de Reglas]]\n   - [[03 - 🤖 Antigravity & IA/📜 02 - Reglas Globales y por Proyecto/🌍 Globales/🏛️ GEMINI.md (Directiva Maestra Global)|🏛️ GEMINI.md (Directiva Maestra Global)]]\n   - [[03 - 🤖 Antigravity & IA/📜 02 - Reglas Globales y por Proyecto/🌍 Globales/🧬 coding-dna-evolved.md (Reglas Auto-Evolucionadas)|🧬 coding-dna-evolved.md (Reglas Auto-Evolucionadas)]]\n3. **🛠️ Skills Personalizados (${catalogs.custom_global.length} globales + ${catalogs.custom_project.length} de proyecto):**\n   - [[03 - 🤖 Antigravity & IA/🛠️ 03 - Skills Personalizados/🗺️ 00 - Catalogo Skills Personalizados|🛠️ Catálogo Skills Personalizados]]\n4. **🌐 Skills Comunes y Expertos Claude (${catalogs.claude_expert.length} expertos + ${catalogs.dev_common.length} dev):**\n   - [[03 - 🤖 Antigravity & IA/🌐 04 - Skills Comunes y Expertos/🗺️ 00 - Catalogo Skills Comunes y Expertos|🌐 Catálogo Skills Comunes y Expertos]]\n5. **🧰 Skills Utilitarios, Marketing y 3D (${catalogs.utilities.length} util + ${catalogs.marketing.length} mkt + ${catalogs.blender_3d.length} 3D):**\n   - [[03 - 🤖 Antigravity & IA/🧰 05 - Skills Utilitarios y Herramientas/🗺️ 00 - Catalogo Skills Utilitarios|🧰 Catálogo Skills Utilitarios]]\n6. **🔄 Workflows y Hooks:**\n   - [[03 - 🤖 Antigravity & IA/🔄 06 - Workflows y Automatizaciones/🪝 Hooks Activos de Antigravity|🪝 Hooks Activos de Antigravity]] (Gemini: ${wfGemini.length} workflows | Agents: ${wfAgents.length} workflows)\n7. **💾 Respaldos y Guías:**\n   - [[03 - 🤖 Antigravity & IA/💾 07 - Respaldos y Guias Antigravity/_Antigravity_Respaldo|💾 Índice de Respaldos Antigravity]]\n   - [[03 - 🤖 Antigravity & IA/💾 07 - Respaldos y Guias Antigravity/_Guia_Cargar_Conversacion_En_Proyecto|📖 Guía: Cargar Conversaciones en Proyectos]]\n\n## 🔗 Conexiones del Segundo Cerebro\n- [[🏠 00 - Dashboard Segundo Cerebro|🏠 Dashboard Principal]]\n- [[01 - 🏢 dPana Soft/🗺️ 00 - Hub Maestro dPana Soft|🏢 Hub Maestro dPana Soft]]\n- [[02 - 🚀 Proyectos/🗺️ 00 - Catalogo Maestro de Proyectos|🚀 Catálogo Maestro de Proyectos]]\n`,
    'utf8'
  );

  // 7. Save State
  const state = {
    last_sync_at: now,
    vault_root: vaultRoot,
    skills_mirrored: {
      custom_global: catalogs.custom_global.length,
      custom_project: catalogs.custom_project.length,
      claude_expert: catalogs.claude_expert.length,
      dev_common: catalogs.dev_common.length,
      utilities: catalogs.utilities.length,
      marketing: catalogs.marketing.length,
      blender_3d: catalogs.blender_3d.length
    },
    rules_mirrored: {
      global_files: mirroredGlobalRules,
      project_files: mirroredProjectRules
    },
    workflows_mirrored: { gemini: wfGemini.length, agents: wfAgents.length },
    checksum_hash: fingerprint
  };
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n', 'utf8');

  return { skipped: false, state };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 && args[i + 1] ? args[i + 1] : undefined;
  };
  const res = syncSecondBrain({
    ifChanged: args.includes('--if-changed'),
    vault: getArg('--vault'),
    projectsRoot: getArg('--projects-root'),
    globalSkills: getArg('--global-skills'),
    stateFile: getArg('--state-file')
  });
  if (res.skipped) {
    console.log(`⏭️ Segundo Cerebro sin cambios (hash=${res.checksum_hash}).`);
  } else {
    const s = res.state.skills_mirrored;
    const total = Object.values(s).reduce((a, b) => a + b, 0);
    console.log(`✅ Segundo Cerebro sincronizado en Obsidian!`);
    console.log(`   - Skills totales espejados: ${total} (Custom Global=${s.custom_global}, Custom Proj=${s.custom_project}, Claude Expert=${s.claude_expert}, Dev=${s.dev_common}, Util=${s.utilities}, Mkt=${s.marketing}, 3D=${s.blender_3d})`);
    console.log(`   - Reglas globales: ${res.state.rules_mirrored.global_files.length} | Proyectos con reglas: ${Object.keys(res.state.rules_mirrored.project_files).length}`);
  }
}
