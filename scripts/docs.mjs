// Génère docs/GUIDELINES_GOOGLE.md et docs/SCRIPTS.md depuis les données du projet.
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CATEGORIES, RUNNERS, WORKFLOWS, REGLES, MAJ_REGLES, SOURCES_PRINCIPALES } from '../core/registry.js';
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(racine, 'docs'), { recursive: true });

let g = `# Règles Google intégrées\n\nMise à jour : ${MAJ_REGLES}. La colonne **Fiabilité** distingue les règles confirmées par la documentation Google (« officiel ») de celles relevées via des sources secondaires (« secondaire », « à confirmer ») : vérifiez ces dernières dans l'aide Google avant d'agir.\n\n`;
for (const r of REGLES) g += `## ${r.titre}\n\n- Domaine : ${r.domaine}\n- Statut : ${r.statut} · depuis ${r.depuis}\n- Fiabilité : ${r.fiabilite}\n- ${r.resume}\n- **Action** : ${r.action}\n${r.source ? `- Source : ${r.source}\n` : ''}\n`;
g += '## Sources principales\n\n' + SOURCES_PRINCIPALES.map(([t, u]) => `- [${t}](${u})`).join('\n') + '\n';
writeFileSync(join(racine, 'docs/GUIDELINES_GOOGLE.md'), g);

let s = `# Les ${RUNNERS.length} scripts\n\nChaque script est une fonction JavaScript déterministe (aucune IA, aucun réseau) recodée depuis un agent du dépôt \`VTLO/agency-agents\`.\n\n`;
for (const c of CATEGORIES) { s += `## ${c.nom}\n\n| Script | Recodé depuis | Rôle |\n|---|---|---|\n`; for (const r of RUNNERS.filter((x) => x.cat === c.id)) s += `| ${r.nom} | ${r.source} | ${r.desc.replace(/\|/g, '/')} |\n`; s += '\n'; }
s += '## Workflows\n\n' + WORKFLOWS.map((w) => `- **${w.nom}** : ${w.desc} (${w.etapes.length} scripts)`).join('\n') + '\n';
writeFileSync(join(racine, 'docs/SCRIPTS.md'), s);
console.log('docs OK');
