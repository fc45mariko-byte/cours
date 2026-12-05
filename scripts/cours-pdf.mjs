// PDF « cours complet » : un document autonome par matière, avec tout le contenu des fiches.
// Couverture renseignée, vue d'ensemble, sommaire, chaque chapitre (notions complètes, vocabulaire,
// exemples, confusions, vérification, sources), entraînement corrigé, par cœur et pièges, glossaire, bibliographie.
// Couleurs sans noir ni aplats (économie d'encre noire). Usage : node scripts/cours-pdf.mjs [dossier de sortie] [matière…]
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const [, , sortieArg, ...seulement] = process.argv;
const SORTIE = resolve(sortieArg || join(RACINE, 'documents', 'cours'));
const lire = (p) => JSON.parse(readFileSync(join(RACINE, p), 'utf8'));
const catalogue = lire('content/catalogue.json');
const SOURCES = new Map(lire('content/sources.json').map((s) => [s.id, s]));
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const txt = (t) => esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
const COULEURS = { peach: '#d9692f', mint: '#2e9c78', butter: '#c4922a', sky: '#2f86c4', pink: '#c23f6a', lavender: '#8a5bc4' };
const nombre = (x) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: 4 });

const L = {
  fr: { question: 'Le problème', definition: 'Définition', explication: 'Explication', fonctionnement: 'Comment ça marche', termes: 'Vocabulaire', exemple: 'Exemple', contre: 'Contre-exemple', confusions: 'À ne pas confondre', verification: 'Vérifiez votre compréhension', liens: 'Liens', prerequis: 'S’appuie sur', connexes: 'Voir aussi', sources: 'Sources', fictif: 'situation fictive', entrainement: 'S’entraîner', flash: 'Questions de révision', reponse: 'Réponse', exercices: 'Exercices corrigés', correction: 'Correction', attendu: 'Réponse attendue', criteres: 'Critères', erreurs: 'Erreurs fréquentes', parCoeur: 'À savoir par cœur', pieges: 'Pièges d’examen', idee: 'Idée clé', niveaux: { P: 'prérequis', F: 'fondamental', A: 'approfondi' }, aVerifier: 'À vérifier', compte: 'Compte', debit: 'Débit', credit: 'Crédit' },
  en: { question: 'The problem', definition: 'Definition', explication: 'Explanation', fonctionnement: 'How it works', termes: 'Vocabulary', exemple: 'Example', contre: 'Counter-example', confusions: 'Don’t confuse', verification: 'Check your understanding', liens: 'Links', prerequis: 'Builds on', connexes: 'See also', sources: 'Sources', fictif: 'fictional situation', entrainement: 'Practice', flash: 'Review questions', reponse: 'Answer', exercices: 'Exercises with answers', correction: 'Answer key', attendu: 'Expected answer', criteres: 'Criteria', erreurs: 'Common mistakes', parCoeur: 'Learn by heart', pieges: 'Exam traps', idee: 'Key idea', niveaux: { P: 'prerequisite', F: 'core', A: 'advanced' }, aVerifier: 'To check', compte: 'Account', debit: 'Debit', credit: 'Credit' },
  es: { question: 'El problema', definition: 'Definición', explication: 'Explicación', fonctionnement: 'Cómo funciona', termes: 'Léxico', exemple: 'Ejemplo', contre: 'Contraejemplo', confusions: 'No confundir', verification: 'Comprueba lo que has entendido', liens: 'Vínculos', prerequis: 'Se apoya en', connexes: 'Ver también', sources: 'Fuentes', fictif: 'situación ficticia', entrainement: 'Practicar', flash: 'Preguntas de repaso', reponse: 'Respuesta', exercices: 'Ejercicios corregidos', correction: 'Corrección', attendu: 'Respuesta esperada', criteres: 'Criterios', erreurs: 'Errores frecuentes', parCoeur: 'Para saber de memoria', pieges: 'Trampas de examen', idee: 'Idea clave', niveaux: { P: 'requisito previo', F: 'fundamental', A: 'avanzado' }, aVerifier: 'Por comprobar', compte: 'Cuenta', debit: 'Debe', credit: 'Haber' },
};

// Titres de toutes les notions (pour les liens entre matières).
const TITRES = {};
for (const m of catalogue.matieres) for (const c of m.chapitres) for (const n of c.notions) TITRES[n.id] = n.titre;

function bloc(b) {
  switch (b.type) {
    case 'tableau': return `<div class="tab">${b.titre ? `<p class="bt">${txt(b.titre)}</p>` : ''}<table><thead><tr>${b.entetes.map((h) => `<th>${txt(h)}</th>`).join('')}</tr></thead><tbody>${b.lignes.map((l) => `<tr>${l.map((c) => `<td>${txt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    case 'etapes': return `<div class="blc">${b.titre ? `<p class="bt">${txt(b.titre)}</p>` : ''}<ol class="etapes">${b.etapes.map((e) => `<li>${txt(typeof e === 'string' ? e : `${e.titre ? `**${e.titre}** : ` : ''}${e.texte ?? ''}`)}</li>`).join('')}</ol></div>`;
    case 'liste': return `<div class="blc">${b.titre ? `<p class="bt">${txt(b.titre)}</p>` : ''}<ul>${b.items.map((e) => `<li>${txt(e)}</li>`).join('')}</ul></div>`;
    case 'attention': return `<p class="attention">${txt(b.texte)}</p>`;
    case 'formule': return `<div class="formule">${b.titre ? `<p class="bt">${txt(b.titre)}</p>` : ''}<p class="f">${txt(b.formule)}</p>${b.legende ? `<p class="leg">${txt(b.legende)}</p>` : ''}</div>`;
    case 'texte': return `<p>${txt(b.texte)}</p>`;
    default: return '';
  }
}

function notion(n, l, num) {
  const T = L[l];
  const s = [];
  s.push(`<article class="notion" id="${esc(n.id)}"><h3><span class="nn">${num}</span>${txt(n.titre)} <span class="niv niv-${n.niveau}">${T.niveaux[n.niveau] ?? ''}</span></h3>`);
  if (n.question) s.push(`<p class="probleme"><span class="lab">${T.question}</span>${txt(n.question)}</p>`);
  if (n.definition) s.push(`<div class="definition"><span class="lab">${T.definition}</span><p>${txt(n.definition)}</p></div>`);
  if (n.explication) s.push(`<div class="sec"><span class="lab">${T.explication}</span><p>${txt(n.explication)}</p></div>`);
  if (n.fonctionnement?.length) s.push(`<div class="sec"><span class="lab">${T.fonctionnement}</span>${n.fonctionnement.map(bloc).join('')}</div>`);
  if (n.termes?.length) s.push(`<div class="sec"><span class="lab">${T.termes}</span><table class="termes"><thead><tr><th>FR</th><th>EN</th><th>ES</th><th>${T.definition}</th></tr></thead><tbody>${n.termes.map((t) => `<tr><td><strong>${txt(t.fr)}</strong></td><td>${txt(t.en)}</td><td>${txt(t.es)}</td><td>${txt(t.definition)}${t.distinction ? `<br><em>${txt(t.distinction)}</em>` : ''}</td></tr>`).join('')}</tbody></table></div>`);
  if (n.exemple) s.push(`<div class="exemple"><span class="lab">${T.exemple}${n.exemple.fictif ? ` · ${T.fictif}` : ''}</span><p>${txt(n.exemple.texte)}</p>${n.exemple.source ? `<p class="src">${txt(n.exemple.source)}</p>` : ''}</div>`);
  if (n.contreExemple) s.push(`<div class="exemple contre"><span class="lab">${T.contre}</span><p>${txt(n.contreExemple)}</p></div>`);
  if (n.confusions?.length) s.push(`<div class="sec"><span class="lab">${T.confusions}</span><ul class="confusions">${n.confusions.map((c) => `<li><strong>${txt(c.a)}</strong> ≠ <strong>${txt(c.b)}</strong> : ${txt(c.explication)}</li>`).join('')}</ul></div>`);
  if (n.verification?.length) s.push(`<div class="sec verif"><span class="lab">${T.verification}</span><ol>${n.verification.map((v) => `<li>${txt(v)}</li>`).join('')}</ol></div>`);
  const pre = (n.prerequis ?? []).filter((x) => TITRES[x]), con = (n.connexes ?? []).filter((x) => TITRES[x]);
  const src = (n.sources ?? []).map((x) => SOURCES.get(x)).filter(Boolean);
  if (pre.length || con.length || src.length || n.aVerifier) {
    s.push(`<div class="pied-notion">${pre.length ? `<p><span class="lab2">${T.prerequis}</span> ${pre.map((x) => txt(TITRES[x])).join(' · ')}</p>` : ''}${con.length ? `<p><span class="lab2">${T.connexes}</span> ${con.map((x) => txt(TITRES[x])).join(' · ')}</p>` : ''}${src.length ? `<p><span class="lab2">${T.sources}</span> ${src.map((x) => txt(x.titre) + (x.auteur ? ` (${txt(x.auteur)})` : '')).join(' · ')}${n.verifieLe ? ` · ${n.verifieLe}` : ''}</p>` : ''}${n.aVerifier ? `<p><span class="lab2">${T.aVerifier}</span> ${txt(n.aVerifier)}</p>` : ''}</div>`);
  }
  s.push('</article>');
  return s.join('');
}

function reponse(r, T) {
  if (!r) return '';
  if (r.type === 'nombre') return `<p><span class="lab2">${T.attendu}</span> ${nombre(r.valeur)}${r.unite ? ` ${esc(r.unite)}` : ''}</p>`;
  if (r.type === 'choix') return `<p><span class="lab2">${T.attendu}</span> ${(Array.isArray(r.correcte) ? r.correcte : [r.correcte]).map((i) => txt(r.options[i] ?? i)).join(' ; ')}</p>`;
  if (r.type === 'libre') return `${r.corrige ? `<p><span class="lab2">${T.attendu}</span> ${txt(r.corrige)}</p>` : ''}${r.criteres?.length ? `<p><span class="lab2">${T.criteres}</span> ${r.criteres.map(txt).join(' · ')}</p>` : ''}`;
  if (r.type === 'ecriture') return `<table class="ecriture"><thead><tr><th>${T.compte}</th><th>${T.debit}</th><th>${T.credit}</th></tr></thead><tbody>${r.lignes.map((x) => `<tr><td>${esc(x.compte)}</td><td class="n">${x.debit != null ? nombre(x.debit) : ''}</td><td class="n">${x.credit != null ? nombre(x.credit) : ''}</td></tr>`).join('')}</tbody></table>`;
  return '';
}

function entrainement(f, l) {
  const T = L[l];
  const parts = [];
  if (f.flashcards?.length) parts.push(`<div class="sec"><span class="lab">${T.flash}</span><ol class="flash">${f.flashcards.map((c) => `<li><p class="q">${txt(c.question)}</p><p class="r"><span class="lab2">${T.reponse}</span> ${txt(c.reponse)}</p></li>`).join('')}</ol></div>`);
  if (f.exercices?.length) parts.push(`<div class="sec"><span class="lab">${T.exercices}</span>${f.exercices.map((e, i) => `<div class="exo"><p class="exo-t">${i + 1}. ${txt(e.titre)}${e.fictif ? ` <span class="niv">${T.fictif}</span>` : ''}</p><p>${txt(e.enonce)}</p><ol class="sq">${e.questions.map((q) => `<li><p>${txt(q.consigne)}</p>${reponse(q.reponse, T)}${q.correction?.length ? `<p><span class="lab2">${T.correction}</span></p><ul>${q.correction.map((c) => `<li>${txt(c)}</li>`).join('')}</ul>` : ''}${q.erreurs?.length ? `<p class="err"><span class="lab2">${T.erreurs}</span> ${q.erreurs.map(txt).join(' · ')}</p>` : ''}</li>`).join('')}</ol></div>`).join('')}</div>`);
  return parts.length ? `<section class="entrainement"><h3 class="h-entr">${T.entrainement}</h3>${parts.join('')}</section>` : '';
}

const CSS = `
@page { size: A4; margin: 15mm 14mm 16mm; }
* { box-sizing: border-box; }
body { margin: 0; font: 9.6pt/1.45 'DejaVu Sans', 'Segoe UI', Arial, sans-serif; color: #5b3a6e; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3 { font-family: 'DejaVu Serif', Georgia, serif; margin: 0; }
p { margin: 1.2mm 0; }
table { border-collapse: collapse; width: 100%; margin: 1.5mm 0; }
th, td { border-bottom: .6px solid #ecc6d6; padding: 1.2mm 1.6mm; text-align: left; vertical-align: top; font-size: 8.4pt; }
th { color: var(--c); font-weight: 700; border-bottom: 1px solid var(--c); }
tr { break-inside: avoid; }
ul, ol { margin: 1mm 0; padding-left: 5mm; }
li { margin: .6mm 0; }
.sur { font-size: 7.5pt; letter-spacing: .14em; text-transform: uppercase; color: #b07a9a; margin: 0; }
.couverture { break-after: page; padding-top: 30mm; }
.couverture h1 { font-size: 30pt; color: var(--c); line-height: 1.1; margin: 4mm 0 2mm; }
.couverture .type { font-size: 13pt; color: #b07a9a; margin-bottom: 12mm; font-family: 'DejaVu Serif', Georgia, serif; font-style: italic; }
.fiche { border-top: 1px solid var(--c); border-bottom: 1px solid var(--c); padding: 3mm 0; margin: 6mm 0; }
.fiche table td { border: 0; padding: .8mm 0; font-size: 9.5pt; }
.fiche table td:first-child { width: 45mm; color: #b07a9a; }
.avert { font-size: 8.5pt; color: #b07a9a; border-left: 2px solid #ecc6d6; padding-left: 3mm; margin-top: 8mm; }
.vue { break-after: page; }
.vue h2, .sommaire h2, .annexe h2 { font-size: 17pt; color: var(--c); border-bottom: 1px solid var(--c); padding-bottom: 1.5mm; margin-bottom: 3mm; }
.essentiel { font-size: 10.5pt; border-left: 2px solid var(--c); padding-left: 4mm; margin: 3mm 0 6mm; }
.sommaire ol.chap { padding-left: 6mm; }
.sommaire ol.chap > li { font-weight: 700; color: var(--c); margin-top: 2mm; }
.sommaire ol.chap ol { font-weight: 400; color: #5b3a6e; font-size: 8.6pt; columns: 2; column-gap: 6mm; }
.chapitre { break-before: page; }
.chapitre > h2 { font-size: 20pt; color: var(--c); padding-bottom: 2mm; border-bottom: 1px solid var(--c); margin-bottom: 2mm; }
.chapitre > h2 .cn { display: block; font-size: 9pt; letter-spacing: .14em; text-transform: uppercase; color: #b07a9a; font-family: 'DejaVu Sans', Arial, sans-serif; }
.idee { font-style: italic; font-size: 10.5pt; margin: 2mm 0 5mm; }
.notion { margin: 0 0 6mm; padding-top: 3mm; border-top: .6px dashed #ecc6d6; }
.notion h3 { font-size: 12.5pt; color: var(--c); break-after: avoid; }
.nn { font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 9pt; color: #b07a9a; margin-right: 2mm; }
.niv { font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 6.8pt; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; border: .7px solid currentColor; border-radius: 3mm; padding: .2mm 1.6mm; vertical-align: 1px; color: #b07a9a; }
.niv-F { color: #c23f6a; } .niv-A { color: #d39a1e; } .niv-P { color: #8a9bb0; }
.lab { display: block; font-size: 7.4pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--c); margin-top: 2.4mm; break-after: avoid; }
.lab2 { font-size: 7.4pt; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--c); }
.probleme { font-style: italic; }
.probleme .lab { font-style: normal; }
.definition { border-left: 2px solid var(--c); padding-left: 3mm; }
.definition p { font-weight: 600; }
.bt { font-weight: 700; margin-top: 2mm; }
.attention { border: .8px solid #d39a1e; border-radius: 2mm; padding: 1.5mm 3mm; color: #9a6a10; }
.formule { border: .8px solid var(--c); border-radius: 2mm; padding: 1.5mm 3mm; margin: 2mm 0; break-inside: avoid; }
.formule .f { font-family: 'DejaVu Sans Mono', monospace; color: var(--c); font-size: 9.6pt; }
.leg { font-size: 8.2pt; }
.exemple { border: .8px dashed var(--c); border-radius: 2mm; padding: 1mm 3mm 1.5mm; margin-top: 2.4mm; }
.exemple.contre { border-color: #d39a1e; }
.exemple .lab { margin-top: 1mm; }
.src { font-size: 7.6pt; color: #b07a9a; }
.confusions li, .verif li { break-inside: avoid; }
.pied-notion { margin-top: 2mm; font-size: 7.8pt; color: #9b7a9a; }
.pied-notion p { margin: .5mm 0; }
.entrainement { break-before: page; }
.h-entr { font-size: 15pt; color: var(--c); border-bottom: 1px solid var(--c); padding-bottom: 1mm; }
.flash li { break-inside: avoid; margin-bottom: 2mm; }
.flash .q { font-weight: 700; margin-bottom: .5mm; }
.exo { border-top: .6px dashed #ecc6d6; padding-top: 2mm; margin-top: 3mm; }
.exo-t { font-weight: 700; color: var(--c); font-size: 10pt; break-after: avoid; }
.sq > li { margin-bottom: 2mm; }
.ecriture { width: auto; min-width: 90mm; }
.n { text-align: right; font-variant-numeric: tabular-nums; }
.err { color: #9a6a10; }
.annexe { break-before: page; }
.annexe ol li, .annexe ul li { break-inside: avoid; }
.biblio li { margin-bottom: 1.5mm; font-size: 8.4pt; }
.biblio .url { color: #b07a9a; word-break: break-all; font-size: 7.4pt; }
`;

function document(m) {
  const l = m.langue in L ? m.langue : 'fr';
  const T = L[l];
  const c = COULEURS[m.couleur] ?? '#9b5bb5';
  const synth = existsSync(join(RACINE, `content/syntheses/${m.id}.json`)) ? lire(`content/syntheses/${m.id}.json`) : null;
  const fichiers = m.chapitres.map((ch) => (existsSync(join(RACINE, `content/${m.id}/${ch.id}.json`)) ? lire(`content/${m.id}/${ch.id}.json`) : null));
  const nbNotions = m.chapitres.reduce((s, ch) => s + ch.notions.length, 0);
  const nbEx = fichiers.reduce((s, f) => s + (f?.exercices?.length ?? 0), 0);
  const nbFlash = fichiers.reduce((s, f) => s + (f?.flashcards?.length ?? 0), 0);
  const sem = m.semestres?.length ? m.semestres.join(', ') : 'complément hors maquette';
  const langues = { fr: 'français', en: 'anglais', es: 'espagnol' };
  const lignes = [
    ['Diplôme', 'Licence 3 LEA anglais-espagnol, parcours commerce international'],
    ['Établissement', 'Université d’Orléans, UFR Lettres, langues et sciences humaines'],
    ['Semestre', sem],
    m.emploiDuTemps ? ['Emploi du temps', `${m.emploiDuTemps.intitule ?? ''} (${m.emploiDuTemps.seances.join(' + ')})`] : null,
    m.enseignant ? ['Enseignant(e)', m.enseignant] : null,
    m.code ? ['Code de l’EC', m.code] : null,
    ['Langue du cours', langues[m.langue] ?? m.langue],
    m.languesEtudiees ? ['Langues travaillées', m.languesEtudiees.map((x) => langues[x]).join(', ')] : null,
    ['Contenu', `${m.chapitres.length} chapitres · ${nbNotions} notions · ${nbFlash} questions de révision · ${nbEx} exercices corrigés`],
    ['Édition', new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })],
  ].filter(Boolean);
  const couverture = `<section class="couverture"><p class="sur">Licence 3 LEA · Université d’Orléans · ${esc(sem)}</p><h1>${esc(m.titre)}</h1><p class="type">Cours complet</p>
    <div class="fiche"><table><tbody>${lignes.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
    ${m.noteCompletude ? `<p class="avert">${txt(m.noteCompletude)}</p>` : ''}
    <p class="avert">Document de travail rédigé à partir des sources indiquées dans chaque fiche et en bibliographie. Les exemples marqués « situation fictive » sont inventés pour l’application. En cas de différence avec le cours de l’enseignant, c’est le cours qui fait foi.</p></section>`;
  const vue = `<section class="vue">${synth ? `<h2>${l === 'en' ? 'Overview' : l === 'es' ? 'Visión de conjunto' : 'Vue d’ensemble'}</h2><p class="essentiel">${txt(synth.essentiel)}</p>` : ''}
    <div class="sommaire"><h2>${l === 'en' ? 'Contents' : l === 'es' ? 'Índice' : 'Sommaire'}</h2><ol class="chap">${m.chapitres.map((ch) => `<li>${txt(ch.titre)}<ol>${ch.notions.map((n) => `<li>${txt(n.titre)}</li>`).join('')}</ol></li>`).join('')}</ol></div></section>`;
  const chapitres = m.chapitres.map((ch, i) => {
    const f = fichiers[i];
    const idee = synth?.chapitres.find((x) => x.chapitre === ch.id)?.idee;
    const notions = ch.notions.map((n, k) => {
      const data = f?.notions.find((x) => x.id === n.id) ?? { id: n.id, titre: n.titre, niveau: n.niveau };
      return notion(data, l, `${i + 1}.${k + 1}`);
    }).join('');
    return `<section class="chapitre"><h2><span class="cn">${l === 'en' ? 'Chapter' : l === 'es' ? 'Capítulo' : 'Chapitre'} ${i + 1}</span>${txt(ch.titre)}</h2>${idee ? `<p class="idee"><span class="lab2">${T.idee}</span> ${txt(idee)}</p>` : ''}${notions}${f ? entrainement(f, l) : ''}</section>`;
  }).join('');
  const glossaire = [];
  const vus = new Set();
  for (const f of fichiers) for (const n of f?.notions ?? []) for (const t of n.termes ?? []) { const k = (t.fr || '').toLowerCase(); if (!vus.has(k)) { vus.add(k); glossaire.push(t); } }
  glossaire.sort((a, b) => a.fr.localeCompare(b.fr, 'fr'));
  const idsSources = [...new Set(fichiers.flatMap((f) => (f?.notions ?? []).flatMap((n) => n.sources ?? [])))].map((x) => SOURCES.get(x)).filter(Boolean);
  const annexes = `${synth ? `<section class="annexe"><h2>${T.parCoeur}</h2><ol>${synth.parCoeur.map((x) => `<li>${txt(x)}</li>`).join('')}</ol><h2 style="margin-top:8mm">${T.pieges}</h2><ul>${synth.pieges.map((x) => `<li>${txt(x)}</li>`).join('')}</ul></section>` : ''}
    ${glossaire.length ? `<section class="annexe"><h2>${l === 'en' ? 'Glossary' : l === 'es' ? 'Glosario' : 'Glossaire'} FR · EN · ES</h2><table class="termes"><thead><tr><th>FR</th><th>EN</th><th>ES</th><th>${T.definition}</th></tr></thead><tbody>${glossaire.map((t) => `<tr><td><strong>${txt(t.fr)}</strong></td><td>${txt(t.en)}</td><td>${txt(t.es)}</td><td>${txt(t.definition)}</td></tr>`).join('')}</tbody></table></section>` : ''}
    ${idsSources.length ? `<section class="annexe"><h2>${l === 'en' ? 'Bibliography' : l === 'es' ? 'Bibliografía' : 'Bibliographie'}</h2><ol class="biblio">${idsSources.map((s) => `<li><strong>${txt(s.titre)}</strong>${s.auteur ? `, ${txt(s.auteur)}` : ''}${s.consulte ? ` (consulté le ${esc(s.consulte)})` : ''}${s.pertinence ? `. ${txt(s.pertinence)}` : ''}${s.url ? `<br><span class="url">${esc(s.url)}</span>` : ''}</li>`).join('')}</ol></section>` : ''}`;
  return { html: `<!doctype html><html lang="${m.langue}"><head><meta charset="utf-8"><title>${esc(m.titre)} · cours complet</title><style>:root{--c:${c}}${CSS}</style></head><body>${couverture}${vue}${chapitres}${annexes}</body></html>`, nbNotions, nbEx, nbFlash };
}

const nomFichier = (m) => {
  const sem = m.semestres?.length ? m.semestres.join('-') : 'Complement';
  const sigle = m.code ? ` ${m.code}` : '';
  return `${sem} - ${m.titre.replace(/[/:]/g, ' -').replace(/\s+/g, ' ')} - cours complet${sigle}.pdf`;
};

const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(SORTIE, { recursive: true });
const nav = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const page = await nav.newPage();
const tmp = join(SORTIE, '.tmp.html');
const faits = [];
for (const m of catalogue.matieres.filter((x) => (!seulement.length || seulement.includes(x.id)) && x.completude !== 'absente' && x.chapitres.length)) {
  const d = document(m);
  writeFileSync(tmp, d.html);
  await page.goto('file://' + tmp);
  const nom = nomFichier(m);
  await page.pdf({ path: join(SORTIE, nom), format: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: `<div style="font-size:7px;width:100%;padding:0 14mm;display:flex;justify-content:space-between;color:#c58aab;font-family:sans-serif"><span>${esc(m.titre)} · cours complet · L3 LEA, Université d’Orléans</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>` });
  faits.push(nom);
  console.log(`✓ ${nom} (${d.nbNotions} notions, ${d.nbFlash} questions, ${d.nbEx} exercices)`);
}
rmSync(tmp, { force: true });
await nav.close();
