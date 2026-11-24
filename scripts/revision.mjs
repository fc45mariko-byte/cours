// Génère les pages de révision interactives (une page HTML autonome par chapitre) dans revision/<matière>/.
// Sources : revision-src/moteur.{js,css} et revision-src/<matière>/<chapitre>.js (qui définit window.CHAPITRE).
// Chaque page embarque styles, moteur et contenu : elle fonctionne hors ligne, même enregistrée sur l'appareil.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'revision-src');
const css = readFileSync(join(SRC, 'moteur.css'), 'utf8');
const moteur = readFileSync(join(SRC, 'moteur.js'), 'utf8');
const catalogue = JSON.parse(readFileSync(join(ROOT, 'content', 'catalogue.json'), 'utf8'));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const script = (t) => t.replace(/<\/script/gi, '<\\/script');
const FORMATS = ['ordre', 'curseurs', 'chaine', 'schema', 'casser', 'trous'];

const page = (titre, description, corps) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#fcf0f3">
<title>${esc(titre)}</title>
<style>${css}</style>
</head>
<body>
${corps}
</body>
</html>
`;

const manifeste = {};
for (const matiere of readdirSync(SRC).filter((d) => existsSync(join(SRC, d)) && !d.includes('.'))) {
  const m = catalogue.matieres.find((x) => x.id === matiere);
  if (!m) throw new Error(`matière inconnue : ${matiere}`);
  const fichiers = readdirSync(join(SRC, matiere)).filter((f) => f.endsWith('.js'));
  // Ordre du catalogue ; chaque chapitre du catalogue doit avoir sa page.
  const chapitres = m.chapitres.filter((c) => !process.env.PARTIEL || fichiers.includes(`${c.id}.js`)).map((c) => {
    const f = `${c.id}.js`;
    if (!fichiers.includes(f)) throw new Error(`page de révision manquante : ${matiere}/${f}`);
    const source = readFileSync(join(SRC, matiere, f), 'utf8');
    const bac = { window: {} };
    vm.runInNewContext(source, bac);
    const ch = bac.window.CHAPITRE;
    // Contrôles de cohérence.
    if (!ch || ch.id !== c.id) throw new Error(`${f} : id attendu ${c.id}`);
    const ids = new Set();
    for (const a of ch.activites) {
      if (!FORMATS.includes(a.type)) throw new Error(`${f} : format inconnu ${a.type}`);
      if (ids.has(a.id)) throw new Error(`${f} : activité en double ${a.id}`);
      ids.add(a.id);
      if (a.type === 'chaine' ? a.evenements.some((e) => !e.pourquoi) : !a.pourquoi) throw new Error(`${f} : ${a.id} sans explication`);
      if (a.type === 'schema') for (const l of a.liens) if (!a.noeuds.some((n) => n.id === l.de) || !a.noeuds.some((n) => n.id === l.a) || !a.types.some((t) => t.id === l.type)) throw new Error(`${f} : lien invalide ${JSON.stringify(l)}`);
      if (a.type === 'casser') for (const e of a.etapes) for (const r of e.requiert) if (!a.elements.some((x) => x.id === r)) throw new Error(`${f} : élément inconnu ${r}`);
    }
    return { id: c.id, titre: ch.titre, source, ch };
  });
  const liste = chapitres.map((c) => ({ id: c.id, titre: c.titre }));
  const dossier = join(ROOT, 'revision', matiere);
  mkdirSync(dossier, { recursive: true });
  for (const c of chapitres) {
    writeFileSync(join(dossier, `${c.id}.html`), page(`${c.titre} · révision interactive`, c.ch.idee,
      `<div id="app"><noscript>Cette page de révision a besoin de JavaScript.</noscript></div>
<script>window.CHAPITRES = ${JSON.stringify(liste)};</script>
<script>${script(c.source)}</script>
<script>${script(moteur)}</script>`));
  }
  const nb = (c) => c.ch.activites.length;
  writeFileSync(join(dossier, 'index.html'), page(`${m.titre} · révision interactive`, `Révision interactive : ${m.titre}`,
    `<div id="app">
<p class="surtitre"><a href="../../#/matiere/${m.id}">${esc(m.titre)}</a> · révision interactive</p>
<h1>${esc(m.titre)}</h1>
<p class="idee">Une page par chapitre : construire le processus, faire varier les paramètres, déclencher un incident, relier les acteurs, casser le mécanisme, compléter de mémoire. Aucun QCM.</p>
<p class="small">Les pages fonctionnent hors ligne et sans compte. Ouvertes une fois ici avec une connexion, elles restent disponibles ; chaque page peut aussi être téléchargée.</p>
<ol class="index-liste">
${chapitres.map((c, i) => `<li><a href="./${c.id}.html"><span class="surtitre">Chapitre ${i + 1} · ${nb(c)} activités</span><strong>${esc(c.titre)}</strong><span class="small">${esc(c.ch.idee)}</span></a></li>`).join('\n')}
</ol>
<p class="small"><a href="../../#/synthese/${m.id}">Synthèse de la matière</a></p>
</div>
<script>
// Met les chapitres en cache (service worker du site) pour un usage hors ligne.
if (navigator.onLine && 'serviceWorker' in navigator) { ${JSON.stringify(chapitres.map((c) => `./${c.id}.html`))}.forEach(function (u) { fetch(u).catch(function () {}); }); }
</script>`));
  manifeste[matiere] = liste.map((c) => ({ ...c, activites: chapitres.find((x) => x.id === c.id).ch.activites.length }));
  console.log(`✓ revision/${matiere}/ : ${chapitres.length} pages, ${chapitres.reduce((s, c) => s + nb(c), 0)} activités`);
}
mkdirSync(join(ROOT, 'app', 'src', 'generated'), { recursive: true });
writeFileSync(join(ROOT, 'app', 'src', 'generated', 'revision.json'), JSON.stringify(manifeste));
