// Fecha y hora: 2026-11-28 07:19:00-04:00
/**
 * skills-freshness-checker.mjs
 * Módulo para auditar la frescura de skills de la comunidad vs skills propios de Henry Campos / dPana Soft.
 * Aplica regla de ahorro de cuota: Solo sugiere consultar GitHub/skills.sh si los skills comunitarios
 * tienen más de 7 días sin actualizarse o auditarse.
 */

import fs from 'fs';
import path from 'path';

export const PROPRIETARY_SKILLS = new Set([
  'analista-specs',
  'coding-dna-evolver',
  'date-timezone-manager',
  'deploy',
  'dev-node',
  'dev-react',
  'fullstack-gcp-orchestrator',
  'html-to-pdf-exporter',
  'linveo-vps-ops',
  'nodejs-all-in-one-packager',
  'obsidian-docs',
  'obsidian-github-sync',
  'ollama-sdd-agent',
  'project-brain',
  'project-dna-pattern-learner',
  'project-init',
  'qa-revisor',
  'second-brain-obsidian-sync',
  'skill-intelligence-router'
]);

const CACHE_FILE = path.join(process.env.USERPROFILE, '.gemini', 'config', 'skills_freshness_cache.json');
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function loadFreshnessCache() {
  if (fs.existsSync(CACHE_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    } catch {
      return { lastAudit: 0, auditedSkills: {} };
    }
  }
  return { lastAudit: 0, auditedSkills: {} };
}

export function saveFreshnessCache(cache) {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
  } catch (err) {
    console.error('Error guardando cache de frescura:', err.message);
  }
}

export function auditSkillsFreshness(allSkills) {
  const cache = loadFreshnessCache();
  const now = Date.now();
  const result = {
    isOutdated: false,
    daysSinceLastAudit: Math.round((now - (cache.lastAudit || 0)) / (24 * 60 * 60 * 1000)),
    proprietaryCount: 0,
    communityCount: 0,
    staleCommunitySkills: [],
    freshCommunitySkills: [],
    proprietaryList: []
  };

  for (const sk of allSkills) {
    const isProprietary = PROPRIETARY_SKILLS.has(sk.name);
    if (isProprietary) {
      result.proprietaryCount++;
      result.proprietaryList.push(sk.name);
    } else {
      result.communityCount++;
      const lastCheck = cache.auditedSkills[sk.name] || sk.mtimeMs || 0;
      const age = now - lastCheck;
      if (age > ONE_WEEK_MS) {
        result.staleCommunitySkills.push({
          name: sk.name,
          ageDays: Math.round(age / (24 * 60 * 60 * 1000))
        });
      } else {
        result.freshCommunitySkills.push(sk.name);
      }
    }
  }

  result.isOutdated = result.staleCommunitySkills.length > 0 || (now - cache.lastAudit > ONE_WEEK_MS);
  return result;
}
