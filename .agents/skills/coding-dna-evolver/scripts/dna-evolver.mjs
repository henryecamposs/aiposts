// Fecha y hora: 2026-11-27 06:54:00-04:00
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncSecondBrain } from '../../second-brain-obsidian-sync/scripts/sync-second-brain.mjs';

const DEFAULT_PROJECTS_ROOT = 'C:/Users/DELL/Documents/dPana Projects';
const DEFAULT_VAULT = 'C:/Users/DELL/OneDrive/boveda Conocimientos/Conocimientos';
const DEFAULT_STATE = 'C:/Users/DELL/.gemini/config/dna-memory/instincts.json';
const DEFAULT_RULE_OUT = 'C:/Users/DELL/.gemini/config/rules/coding-dna-evolved.md';

function nowIsoLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}-04:00`;
}

export function loadRegistry(statePath = DEFAULT_STATE) {
  if (fs.existsSync(statePath)) {
    return JSON.parse(fs.readFileSync(statePath, 'utf8'));
  }
  return {
    schema_version: '1.0.0',
    owner: 'Henry Campos / dPana Soft',
    promotion_threshold: {
      min_projects: 2,
      min_confidence: 0.75
    },
    last_scan_at: '',
    instincts: [],
    evolution_log: []
  };
}

export function saveRegistry(registry, statePath = DEFAULT_STATE) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify(registry, null, 2) + '\n', 'utf8');
}

export function observePattern(registry, input) {
  const now = nowIsoLocal();
  const id = String(input.id || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  if (!id) throw new Error('observePattern requiere --id válido');
  const project = String(input.project || 'global').trim();
  const source = input.source || 'session_observation';
  const sampleFiles = Array.isArray(input.sample_files) ? input.sample_files : [];
  const summary = input.summary || input.rationale || input.rule_statement;

  let existing = registry.instincts.find(x => x.id === id);
  if (!existing) {
    const baseConfidence = typeof input.confidence === 'number'
      ? input.confidence
      : (source === 'user_correction' ? 0.60 : 0.45);
    existing = {
      id,
      title: input.title || id,
      domain: input.domain || 'architecture',
      rule_statement: input.rule_statement || input.title || id,
      rationale: input.rationale || 'Patrón detectado en el flujo real de programación de Henry.',
      confidence: Math.min(0.95, Math.max(0.30, Number(baseConfidence.toFixed(2)))),
      projects_seen: [project],
      status: 'observed',
      protected: !!input.protected,
      supersedes_id: input.supersedes_id || null,
      superseded_by_id: null,
      evidence: [{
        project,
        detected_at: now,
        source,
        sample_files: sampleFiles,
        summary
      }],
      created_at: now,
      updated_at: now
    };
    registry.instincts.push(existing);
    registry.evolution_log.push({
      timestamp: now,
      action: 'observed',
      instinct_id: id,
      detail: `Detectado inicialmente en proyecto "${project}" (confianza ${existing.confidence}).`
    });
  } else {
    const isNewProject = !existing.projects_seen.includes(project);
    if (isNewProject) {
      existing.projects_seen.push(project);
      existing.confidence = Math.min(0.95, Number((existing.confidence + 0.30).toFixed(2)));
    } else if (source === 'user_correction') {
      existing.confidence = Math.min(0.95, Number((existing.confidence + 0.15).toFixed(2)));
    } else {
      // Idempotent code_scan on same project should not artificially inflate confidence endlessly
      existing.confidence = Math.min(0.95, Number(Math.max(existing.confidence, 0.45).toFixed(2)));
    }
    if (input.rule_statement && source === 'user_correction') existing.rule_statement = input.rule_statement;
    if (input.rationale && source === 'user_correction') existing.rationale = input.rationale;
    if (input.supersedes_id) existing.supersedes_id = input.supersedes_id;
    if (input.protected) existing.protected = true;
    existing.updated_at = now;

    // Avoid duplicate identical code_scan evidence entries for same project
    const alreadyLoggedForProject = existing.evidence.some(ev => ev.project === project && ev.source === source);
    if (!alreadyLoggedForProject || source === 'user_correction') {
      existing.evidence.push({
        project,
        detected_at: now,
        source,
        sample_files: sampleFiles,
        summary
      });
    }
    if (isNewProject || source === 'user_correction') {
      registry.evolution_log.push({
        timestamp: now,
        action: 'reinforced',
        instinct_id: id,
        detail: `Reforzado en "${project}" (proyectos=${existing.projects_seen.length}, confianza=${existing.confidence}).`
      });
    }
  }
  return existing;
}

export function scanAllProjects(registry, projectsRoot = DEFAULT_PROJECTS_ROOT) {
  const now = nowIsoLocal();
  const projectDirs = [];
  const containers = new Set(['backends', 'frontends', 'others']);
  if (fs.existsSync(projectsRoot)) {
    for (const e of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const full = path.join(projectsRoot, e.name);
      if (containers.has(e.name)) {
        for (const sub of fs.readdirSync(full, { withFileTypes: true })) {
          if (sub.isDirectory()) projectDirs.push({ name: sub.name, dir: path.join(full, sub.name) });
        }
      } else if (!['specs', 'data', 'bruno api test', 'LaImaginaria  docs'].includes(e.name)) {
        projectDirs.push({ name: e.name, dir: full });
      }
    }
  }

  // Known cross-project detectors tailored to Henry's ecosystem
  const detectors = [
    {
      id: 'react-query-zustand-state-split',
      title: 'Separación de Estado: TanStack Query (Servidor) + Zustand (Cliente)',
      domain: 'frontend-ui',
      rule_statement: 'Usar `@tanstack/react-query` para todo estado de servidor/caché (evitando `useEffect` para fetch) y `zustand` exclusivamente para estado global de cliente.',
      rationale: 'Patrón consistente en las apps React/Next/Expo de dPana para caché reactivo y cero prop-drilling.',
      check: (p) => p.deps.has('@tanstack/react-query') && p.deps.has('zustand'),
      files: ['package.json']
    },
    {
      id: 'rhf-zod-form-validation',
      title: 'Formularios Validados con React Hook Form + Zod',
      domain: 'frontend-ui',
      rule_statement: 'Todo formulario debe construirse con `react-hook-form` + esquemas `zod` (proyectando errores del servidor directo al campo con `form.setError`).',
      rationale: 'Validación tipada end-to-end y UX uniforme en formularios complejos.',
      check: (p) => p.deps.has('react-hook-form') && p.deps.has('zod'),
      files: ['package.json']
    },
    {
      id: 'supabase-postgres-primary-baas',
      title: 'Supabase PostgreSQL + RLS + RPCs Atómicos como Backend Principal',
      domain: 'database-sql',
      rule_statement: 'Centralizar persistencia en Supabase PostgreSQL con políticas RLS aisladas por tenant (`company_id`), transacciones atómicas `BEGIN...COMMIT` y `NOTIFY pgrst, \'reload schema\'`.',
      rationale: 'Estándar de datos transversal en casi todo el ecosistema dPana Soft y La Imaginaria.',
      check: (p) => p.deps.has('@supabase/supabase-js') || fs.existsSync(path.join(p.dir, 'supabase')),
      files: ['package.json', 'supabase/']
    },
    {
      id: 'tailwind-tokens-no-hardcoded-colors',
      title: 'Tailwind CSS con Tokens Semánticos (Prohibido Hardcodear Colores)',
      domain: 'frontend-ui',
      rule_statement: 'Estilizar exclusivamente con Tailwind CSS y tokens semánticos del tema (`bg-primary`, `bg-muted`, `border-primary`). Prohibido hardcodear colores arbitrarios o generar layouts "AI Slop".',
      rationale: 'Mantiene coherencia visual Impeccable y soporte limpio de temas corporativos por marca.',
      check: (p) => p.deps.has('tailwindcss'),
      files: ['package.json']
    },
    {
      id: 'tanstack-table-standard-lists',
      title: 'Listas de Datos con TanStack Table + Paginación + Filtros + Menú 3 Puntos',
      domain: 'frontend-ui',
      rule_statement: 'Implementar listados tabulares con `@tanstack/react-table` (`DataTable`), paginación obligatoria, barra superior de filtros y columna final de acciones con menú vertical de 3 puntos (`MoreVertical`).',
      rationale: 'Estandariza la experiencia de gestión de registros masivos en ERPs y dashboards.',
      check: (p) => p.deps.has('@tanstack/react-table'),
      files: ['package.json']
    },
    {
      id: 'oxlint-fast-static-qa',
      title: 'Auditoría Estática Rápida con Oxlint + TypeScript Strict (`tsc --noEmit`)',
      domain: 'testing-qa',
      rule_statement: 'Ejecutar `oxlint` y `npx tsc --noEmit` como compuerta obligatoria de QA en el bucle autónomo antes de cerrar cualquier tarea o desplegar.',
      rationale: 'Verificación determinística en milisegundos sin frenar la iteración.',
      check: (p) => p.deps.has('oxlint'),
      files: ['package.json']
    },
    {
      id: 'dual-memory-brain-obsidian-sync',
      title: 'Memoria Dual de Proyecto (`.brain/` + Obsidian `000-1000` + `CHANGELOG.md`)',
      domain: 'workflow-sdd',
      rule_statement: 'Mantener sincronizada la memoria de cada proyecto en `.brain/` (`architecture.md`, `decision_log.md`, `roadmap.md`, `qa_test_timeline.md`), `CHANGELOG.md` estrictamente incremental y espejo numerado en Obsidian (`02 - 🚀 Proyectos/`).',
      rationale: 'Evita amnesia entre sesiones y da trazabilidad total en el Segundo Cerebro.',
      protected: true,
      check: (p) => fs.existsSync(path.join(p.dir, '.brain')) && fs.existsSync(path.join(p.dir, '.obsidian-sync.json')),
      files: ['.brain/', '.obsidian-sync.json', 'CHANGELOG.md']
    },
    {
      id: 'nextjs-edge-runtime-api-routes',
      title: 'Next.js API Routes en Edge Runtime Obligatorio',
      domain: 'backend-api',
      rule_statement: 'En todo proyecto Next.js, declarar obligatoriamente `export const runtime = \'edge\';` en todos los `app/api/**/route.ts` usando exclusivamente APIs compatibles con Edge.',
      rationale: 'Compatibilidad directa con Cloudflare Pages/Workers y latencia mínima.',
      protected: true,
      check: (p) => p.deps.has('next'),
      files: ['next.config.ts']
    },
    {
      id: 'expo-drizzle-sqlite-offline-mobile',
      title: 'Apps Móviles Offline-First con Expo Router + Drizzle ORM + SQLite',
      domain: 'architecture',
      rule_statement: 'Para aplicaciones móviles con operación local/intermitente, usar Expo + Expo Router + `drizzle-orm` + `expo-sqlite` con sincronización diferida.',
      rationale: 'Resiliencia operativa en campo y redes móviles de Venezuela.',
      check: (p) => p.deps.has('expo') && p.deps.has('drizzle-orm') && p.deps.has('expo-sqlite'),
      files: ['package.json', 'app.json']
    },
    {
      id: 'graphify-first-context-discovery',
      title: 'Protocolo Graphify-First antes de Grep/Lectura Masiva',
      domain: 'ai-agents',
      rule_statement: 'Priorizar `graphify query` → `CHANGELOG.md` → `.brain/` antes de listar directorios o leer archivos extensos, y actualizar con `graphify update .` tras cambios.',
      rationale: 'Ahorra tokens y preserva claridad arquitectónica en repositorios medianos y grandes.',
      check: (p) => fs.existsSync(path.join(p.dir, '.agents/rules/graphify.md')) || fs.existsSync(path.join(p.dir, '.agents/rules/graphify-first.md')) || fs.existsSync(path.join(p.dir, 'graphify-out')),
      files: ['.agents/rules/']
    },
    {
      id: 'aipos-6-pillars-ui-components',
      title: 'Los 6 Pilares UI Reutilizables (EditDialog, FormEditDialog, FormTabsContainer, MasterDetailLayout, DataTable, StandardMessageDialog)',
      domain: 'frontend-ui',
      rule_statement: 'Construir modales, formularios por secciones enumeradas (`1.`, `2.`), pestañas, catálogos maestro-detalle y alertas usando componentes compartidos estandarizados con footer `border-t border-primary`, sin improvisar diálogos desde cero.',
      rationale: 'ADN visual consolidado en AIPOS y replicable en nuevos sistemas administrativos de dPana.',
      check: (p) => fs.existsSync(path.join(p.dir, '.agents/rules/project-dna-standards.md')),
      files: ['.agents/rules/project-dna-standards.md']
    },
    {
      id: 'venezuela-utc4-date-discipline',
      title: 'Disciplina Horaria Venezuela (`America/Caracas` UTC-4) en Fechas y Scripts',
      domain: 'backend-api',
      rule_statement: 'Aplicar `date-timezone-manager` (UTC-4) en rangos de fechas, cierres diarios y queries SQL/API para impedir solapamientos UTC, y estampar fecha/hora real `-04:00` en todo script nuevo.',
      rationale: 'Crítico para cierres de caja, reportes financieros y trazabilidad operativa en Venezuela.',
      protected: true,
      check: (p) => fs.existsSync(path.join(p.dir, '.agents/skills/date-timezone-manager')),
      files: ['.agents/skills/date-timezone-manager/SKILL.md']
    },
    {
      id: 'specs-physical-persistence-sdd',
      title: 'Persistencia Física de Especificaciones SDD en `specs/*.spec.md`',
      domain: 'workflow-sdd',
      rule_statement: 'Toda nueva feature debe generar y persistir `specs/[nombre-feature].spec.md` con reglas de negocio, contratos TS y criterios de aceptación verificables antes de escribir código.',
      rationale: 'Elimina ambigüedad y habilita auditoría objetiva por `@QA_Revisor`.',
      protected: true,
      check: (p) => fs.existsSync(path.join(p.dir, 'specs')) || fs.existsSync(path.join(p.dir, '.agents/rules/specs-persistence.md')),
      files: ['specs/']
    },
    {
      id: 'incremental-changelog-keep-a-changelog',
      title: 'CHANGELOG.md Estrictamente Incremental (QA separado en `.brain/` y Nota 900)',
      domain: 'workflow-sdd',
      rule_statement: 'Actualizar `CHANGELOG.md` únicamente por inserción incremental de viñetas concisas; nunca reescribir historial ni inflar el archivo con guiones largos de QA (que van a `.brain/history/qa_test_timeline.md` y Nota 900 de Obsidian).',
      rationale: 'Mantiene un historial limpio, rápido de leer y fiel a Keep a Changelog.',
      check: (p) => fs.existsSync(path.join(p.dir, 'CHANGELOG.md')) && fs.existsSync(path.join(p.dir, '.agents/rules/changelog-standards.md')),
      files: ['CHANGELOG.md', '.agents/rules/changelog-standards.md']
    }
  ];

  let scannedCount = 0;
  for (const proj of projectDirs) {
    const pkgPath = path.join(proj.dir, 'package.json');
    const deps = new Set();
    if (fs.existsSync(pkgPath)) {
      try {
        const raw = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        for (const k of Object.keys({ ...(raw.dependencies || {}), ...(raw.devDependencies || {}) })) deps.add(k);
      } catch {}
    }
    const ctx = { ...proj, deps };
    scannedCount++;
    for (const det of detectors) {
      if (det.check(ctx)) {
        observePattern(registry, {
          id: det.id,
          title: det.title,
          domain: det.domain,
          project: proj.name,
          rule_statement: det.rule_statement,
          rationale: det.rationale,
          protected: !!det.protected,
          source: 'code_scan',
          sample_files: det.files,
          summary: `Detectado automáticamente en repositorio ${proj.name}`
        });
      }
    }
  }

  registry.last_scan_at = now;
  return { scannedCount, totalInstincts: registry.instincts.length };
}

export function evolveAndRewriteRules(registry, options = {}) {
  const now = nowIsoLocal();
  const minProjects = registry.promotion_threshold?.min_projects ?? 2;
  const minConfidence = registry.promotion_threshold?.min_confidence ?? 0.75;
  const ruleOutPath = options.ruleOut || DEFAULT_RULE_OUT;
  const vaultRoot = options.vault || DEFAULT_VAULT;
  const skipObsidianSync = !!options.skipObsidianSync;

  const promotedNow = [];
  const deprecatedNow = [];

  for (const inst of registry.instincts) {
    if (inst.status === 'deprecated') continue;
    const qualifies = inst.projects_seen.length >= minProjects && inst.confidence >= minConfidence;
    if (qualifies && inst.status !== 'promoted_global') {
      inst.status = 'promoted_global';
      inst.updated_at = now;
      promotedNow.push(inst.id);
      registry.evolution_log.push({
        timestamp: now,
        action: 'promoted_global',
        instinct_id: inst.id,
        detail: `Promovido automáticamente a Regla Global Activa (${inst.projects_seen.length} proyectos: ${inst.projects_seen.join(', ')}; confianza ${inst.confidence}).`
      });
    }
  }

  // Handle replacements / deprecations ONLY when the superseding instinct is promoted_global
  for (const inst of registry.instincts) {
    if (inst.status === 'promoted_global' && inst.supersedes_id) {
      const target = registry.instincts.find(x => x.id === inst.supersedes_id);
      if (target && target.status !== 'deprecated') {
        if (target.protected) {
          registry.evolution_log.push({
            timestamp: now,
            action: 'observed',
            instinct_id: target.id,
            detail: `Guardrail: "${inst.id}" intentó reemplazar regla protegida "${target.id}". Se requiere confirmación manual.`
          });
        } else {
          target.status = 'deprecated';
          target.superseded_by_id = inst.id;
          target.updated_at = now;
          deprecatedNow.push(target.id);
          registry.evolution_log.push({
            timestamp: now,
            action: 'deprecated',
            instinct_id: target.id,
            detail: `Reemplazada automáticamente por la nueva modalidad consolidada "${inst.id}" (${inst.projects_seen.join(', ')}).`
          });
        }
      }
    }
  }

  const activeGlobal = registry.instincts
    .filter(x => x.status === 'promoted_global')
    .sort((a, b) => b.projects_seen.length - a.projects_seen.length || b.confidence - a.confidence);
  const observing = registry.instincts
    .filter(x => x.status === 'observed' || x.status === 'active_project')
    .sort((a, b) => b.confidence - a.confidence);
  const deprecated = registry.instincts.filter(x => x.status === 'deprecated');

  // 1. Rewrite global auto-evolved rules file (~/.gemini/config/rules/coding-dna-evolved.md)
  const domains = [...new Set(activeGlobal.map(x => x.domain))];
  const domainLabels = {
    'workflow-sdd': '📐 Metodología SDD y Memoria',
    'architecture': '🏛️ Arquitectura de Software',
    'frontend-ui': '🎨 Frontend, Estado y Diseño UI',
    'backend-api': '⚡ Backend, APIs y Zona Horaria',
    'database-sql': '🗄️ Base de Datos y Supabase',
    'testing-qa': '🧪 Calidad, Linters y QA',
    'ai-agents': '🤖 Agentes IA y Contexto',
    'devops-infra': '☁️ Infraestructura y DevOps',
    'security': '🔒 Seguridad'
  };

  let ruleMd = `# 🧬 REGLAS AUTO-EVOLUCIONADAS DEL ADN DE PROGRAMACIÓN (HENRY CAMPOS / DPANA SOFT)

> **Generado y mantenido automáticamente por:** \`coding-dna-evolver\`
> **Última evolución:** \`${now}\`
> **Umbral de promoción automática:** ≥ \`${minProjects}\` proyectos distintos y confianza ≥ \`${minConfidence}\`
> **Reglas activas consolidadas:** \`${activeGlobal.length}\` | **En observación:** \`${observing.length}\` | **Reemplazadas:** \`${deprecated.length}\`

---
`;

  for (const dom of domains) {
    const items = activeGlobal.filter(x => x.domain === dom);
    ruleMd += `\n## ${domainLabels[dom] || dom}\n\n`;
    for (const it of items) {
      ruleMd += `- **${it.title}** *(\`${it.projects_seen.length} proyectos\`, confianza \`${it.confidence}\`${it.protected ? ', protegida' : ''})*:\n  ${it.rule_statement}\n`;
    }
  }

  ruleMd += `\n---\n\n> 🔄 Cuando adoptes una nueva metodología y la repitas en ≥ ${minProjects} proyectos, \`coding-dna-evolver --evolve\` reescribirá automáticamente este archivo, deprecará la práctica anterior y actualizará tu Segundo Cerebro en Obsidian.\n`;

  fs.mkdirSync(path.dirname(ruleOutPath), { recursive: true });
  fs.writeFileSync(ruleOutPath, ruleMd, 'utf8');

  if (promotedNow.length > 0 || deprecatedNow.length > 0) {
    registry.evolution_log.push({
      timestamp: now,
      action: 'rule_rewritten',
      instinct_id: 'coding-dna-evolved',
      detail: `Regla global reescrita: +${promotedNow.length} promovidas, ${deprecatedNow.length} deprecadas.`
    });
  }

  // 2. Write the 3 Obsidian DNA Notes inside 03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/
  const dnaVaultDir = path.join(vaultRoot, '03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry');
  fs.mkdirSync(dnaVaultDir, { recursive: true });

  const perfilMd = `---
title: "🧬 Perfil ADN de Programación — Henry Campos (Actual)"
updated: "${now}"
tags: [dna, metodologia, programacion, reglas-globales, antigravity]
---

# 🧬 Perfil ADN de Programación — Henry Campos / dPana Soft

> **Actualizado automáticamente:** \`${now}\`
> Este documento refleja tu **forma real de programar** detectada en tus repositorios de \`dPana Projects\` y en tus sesiones con Antigravity. Todas las modalidades listadas aquí han sido confirmadas en **≥ ${minProjects} proyectos** y están aplicadas activamente en \`~/.gemini/config/rules/coding-dna-evolved.md\`.

## 📊 Resumen Ejecutivo de Estándares Consolidados (${activeGlobal.length})

| Metodología / Patrón | Dominio | Proyectos (${minProjects}+) | Confianza | Protegida |
| :--- | :--- | :--- | :---: | :---: |
${activeGlobal.map(x => `| **${x.title}** (\`${x.id}\`) | \`${x.domain}\` | ${x.projects_seen.length} (${x.projects_seen.slice(0, 5).join(', ')}${x.projects_seen.length > 5 ? '…' : ''}) | \`${x.confidence}\` | ${x.protected ? '🛡️ Sí' : '🔄 Evolutiva'} |`).join('\n')}

## 📋 Directivas Aplicadas Globalmente

${activeGlobal.map((x, idx) => `### ${idx + 1}. ${x.title}
- **ID:** \`${x.id}\` | **Dominio:** \`${x.domain}\` | **Confianza:** \`${x.confidence}\`
- **Directiva:** ${x.rule_statement}
- **Por qué lo usas:** ${x.rationale}
- **Evidencia en proyectos (${x.projects_seen.length}):** ${x.projects_seen.map(p => `\`${p}\``).join(', ')}
`).join('\n')}

---
## 🔗 Enlaces Relacionados
- [[03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/🔬 02 - Metodologias en Observacion (Instintos)|🔬 02 - Metodologías en Observación (Instintos)]]
- [[03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/📜 03 - Historial de Evolucion y Reglas Reemplazadas|📜 03 - Historial de Evolución]]
- [[03 - 🤖 Antigravity & IA/📜 02 - Reglas Globales y por Proyecto/🌍 Globales/🧬 coding-dna-evolved.md (Reglas Auto-Evolucionadas)|🧬 Regla Global Activa (coding-dna-evolved.md)]]
- [[03 - 🤖 Antigravity & IA/🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev|🤖 Hub Antigravity]]
`;

  const obsMd = `---
title: "🔬 Metodologías en Observación (Instintos en Evaluación)"
updated: "${now}"
tags: [dna, instintos, observacion, aprendizaje-continuo]
---

# 🔬 Metodologías en Observación (Instintos)

> **Actualizado:** \`${now}\`
> Aquí se anotan las **nuevas modalidades de programación** que has aplicado en **1 proyecto** (o con confianza \`< ${minConfidence}\`). En cuanto repitas y mantengas alguna de ellas en un **2do proyecto distinto**, \`coding-dna-evolver\` la promoverá automáticamente a tu regla global.

${observing.length === 0 ? '*No hay metodologías pendientes en observación en este momento.*' : observing.map(x => `## 🧪 ${x.title} (\`${x.id}\`)
- **Dominio:** \`${x.domain}\` | **Confianza actual:** \`${x.confidence}\` | **Proyectos (${x.projects_seen.length}/${minProjects}):** ${x.projects_seen.map(p => `\`${p}\``).join(', ')}
- **Regla candidata:** ${x.rule_statement}
- **Contexto:** ${x.rationale}${x.supersedes_id ? `\n- **Reemplazaría a:** \`${x.supersedes_id}\`` : ''}
`).join('\n')}

---
- Ver estándares activos: [[03 - 🤖 Antigravity & IA/🧬 01 - ADN de Programacion Henry/🧬 01 - Perfil ADN de Programacion (Actual)|🧬 Perfil ADN Actual]]
`;

  const histMd = `---
title: "📜 Historial de Evolución y Reglas Reemplazadas"
updated: "${now}"
tags: [dna, historial, evolucion, deprecated]
---

# 📜 Historial de Evolución de Metodologías y Reglas Reemplazadas

> **Actualizado:** \`${now}\`

## 🗄️ Reglas Reemplazadas / Obsoletas (${deprecated.length})

${deprecated.length === 0 ? '*Aún no se han deprecado reglas previas. Cuando una nueva modalidad consolidada en ≥ 2 proyectos reemplace una regla anterior, quedará archivada aquí.*' : deprecated.map(x => `- ~~\`${x.id}\` (${x.title})~~ → Reemplazada por **\`${x.superseded_by_id}\`** el \`${x.updated_at}\`.`).join('\n')}

## 🕒 Bitácora Reciente de Evolución (últimos 40 eventos)

| Fecha | Acción | Instinto | Detalle |
| :--- | :--- | :--- | :--- |
${registry.evolution_log.slice(-40).reverse().map(ev => `| \`${ev.timestamp}\` | \`${ev.action}\` | \`${ev.instinct_id}\` | ${String(ev.detail).replace(/\|/g, '\\|')} |`).join('\n')}

---
- Volver a [[03 - 🤖 Antigravity & IA/🗺️ 00 - Hub Antigravity y Segundo Cerebro Dev|🤖 Hub Antigravity]]
`;

  fs.writeFileSync(path.join(dnaVaultDir, '🧬 01 - Perfil ADN de Programacion (Actual).md'), perfilMd, 'utf8');
  fs.writeFileSync(path.join(dnaVaultDir, '🔬 02 - Metodologias en Observacion (Instintos).md'), obsMd, 'utf8');
  fs.writeFileSync(path.join(dnaVaultDir, '📜 03 - Historial de Evolucion y Reglas Reemplazadas.md'), histMd, 'utf8');

  if (!skipObsidianSync) {
    try {
      syncSecondBrain({ vault: vaultRoot });
    } catch (err) {
      console.warn(`⚠️ Aviso sincronizando Segundo Cerebro tras evolución: ${err.message}`);
    }
  }

  return {
    promotedNow,
    deprecatedNow,
    activeGlobalCount: activeGlobal.length,
    observingCount: observing.length,
    deprecatedCount: deprecated.length,
    ruleOutPath
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 && args[i + 1] ? args[i + 1] : undefined;
  };
  const statePath = getArg('--state') || DEFAULT_STATE;
  const ruleOut = getArg('--rules-out') || DEFAULT_RULE_OUT;
  const vault = getArg('--vault') || DEFAULT_VAULT;
  const projectsRoot = getArg('--projects-root') || DEFAULT_PROJECTS_ROOT;

  const reg = loadRegistry(statePath);

  if (args.includes('--scan-all')) {
    const res = scanAllProjects(reg, projectsRoot);
    saveRegistry(reg, statePath);
    console.log(`✅ Escaneo multi-proyecto completado: ${res.scannedCount} proyectos analizados, ${res.totalInstincts} instintos registrados.`);
  }

  if (args.includes('--observe')) {
    const inst = observePattern(reg, {
      id: getArg('--id'),
      title: getArg('--title'),
      domain: getArg('--domain') || 'architecture',
      project: getArg('--project') || path.basename(process.cwd()),
      rule_statement: getArg('--rule'),
      rationale: getArg('--rationale'),
      supersedes_id: getArg('--supersedes'),
      source: getArg('--source') || 'session_observation',
      confidence: getArg('--confidence') ? Number(getArg('--confidence')) : undefined,
      protected: args.includes('--protected')
    });
    saveRegistry(reg, statePath);
    console.log(`🧬 Instinto observado: ${inst.id} | proyectos=${inst.projects_seen.length} (${inst.projects_seen.join(', ')}) | confianza=${inst.confidence} | estado=${inst.status}`);
  }

  if (args.includes('--evolve')) {
    const res = evolveAndRewriteRules(reg, {
      ruleOut,
      vault,
      skipObsidianSync: args.includes('--skip-obsidian-sync')
    });
    saveRegistry(reg, statePath);
    console.log(`🚀 Evolución completada: ${res.activeGlobalCount} reglas globales activas, ${res.observingCount} en observación, ${res.deprecatedCount} deprecadas.`);
    console.log(`   Promovidas ahora: [${res.promotedNow.join(', ') || 'ninguna'}] | Deprecadas ahora: [${res.deprecatedNow.join(', ') || 'ninguna'}]`);
    console.log(`   Regla global escrita en: ${res.ruleOutPath}`);
  }

  if (args.includes('--status') || args.length === 0) {
    console.log(`\n🧬 Estado del Registro DNA (${statePath})`);
    console.log(`   Último escaneo: ${reg.last_scan_at || 'nunca'} | Total instintos: ${reg.instincts.length}`);
    for (const x of reg.instincts) {
      console.log(`   - [${x.status.padEnd(15)}] ${x.id} (conf=${x.confidence}, projs=${x.projects_seen.length}: ${x.projects_seen.join(', ')})`);
    }
  }
}
