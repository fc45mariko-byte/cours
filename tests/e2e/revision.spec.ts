// Pages de révision interactives : chaque interaction de chaque page est jouée (erreur puis réussite),
// hors ligne (fichier local, réseau coupé), sur bureau et sur mobile.
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect, type Page, type Locator } from '@playwright/test';

const DOSSIER = resolve('revision/tci');
const PAGES = readdirSync(DOSSIER).filter((f) => f.startsWith('tci.') && f.endsWith('.html'));

async function ouvrir(page: Page, fichier: string) {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.context().route(/^https?:/, (r) => r.abort()); // aucune ressource réseau : la page doit être autonome
  await page.goto(pathToFileURL(resolve(DOSSIER, fichier)).href);
  await expect(page.locator('.activite').first()).toBeVisible();
  return erreurs;
}

const activites = (page: Page) => page.evaluate(() => (window as any).CHAPITRE.activites.map((a: any) => ({ id: a.id, type: a.type })));

async function jouerOrdre(sec: Locator, page: Page, id: string) {
  const ids: string[] = await page.evaluate((id) => (window as any).CHAPITRE.activites.find((a: any) => a.id === id).items.map((x: any) => x.id), id);
  await sec.getByRole('button', { name: 'Vérifier le processus' }).click();
  await expect(sec.locator('.echec')).toBeVisible(); // ordre mélangé : au moins une erreur
  await expect(sec.locator('.carte.ko .casse').first()).toBeVisible();
  for (let i = 0; i < ids.length; i++) {
    for (;;) {
      const ordre = await sec.locator('.carte').evaluateAll((els) => els.map((e) => e.getAttribute('data-id')));
      const j = ordre.indexOf(ids[i]);
      if (j === i) break;
      await sec.locator(`.carte[data-id="${ids[i]}"] .haut`).click();
    }
  }
  await sec.getByRole('button', { name: 'Vérifier le processus' }).click();
  await expect(sec.locator('.succes')).toBeVisible();
  await expect(sec.locator('.carte.ko')).toHaveCount(0);
}

async function jouerCurseurs(sec: Locator, page: Page, id: string) {
  // Toutes les combinaisons explorées en page : aucun calcul invalide, chaque défi atteignable.
  const bilan = await page.evaluate((id) => {
    const a = (window as any).CHAPITRE.activites.find((x: any) => x.id === id);
    const tirer = (x: any, k: number) => {
      if (x.bascule) return k % 2 === 0;
      const max = x.valeurs ? x.valeurs.length - 1 : x.max, min = x.valeurs ? 0 : x.min, pas = x.valeurs ? 1 : (x.step || 1);
      if (k === 0) return min; if (k === 1) return max;
      const u = Math.random();
      if (u < 0.25) return min; if (u < 0.5) return max; // coins de l'espace des réglages
      return min + Math.round((Math.random() * (max - min)) / pas) * pas;
    };
    const invalides: string[] = []; const trouves: Record<number, any> = {};
    for (let k = 0; k < 20000; k++) {
      const v: any = {}; a.variables.forEach((x: any) => { v[x.id] = tirer(x, k < 2 ? k : 2 + Math.floor(Math.random() * 1000)); });
      const r = a.calcul(v, (window as any).U); const html = typeof r === 'string' ? r : r.html; const etat = typeof r === 'string' ? null : r.etat;
      if (/NaN|undefined|Infinity/.test(html)) invalides.push(JSON.stringify(v));
      (a.defis || []).forEach((d: any, i: number) => { if (!(i in trouves) && d.test(v, etat)) trouves[i] = v; });
    }
    return { invalides: invalides.slice(0, 3), defis: (a.defis || []).length, trouves, variables: a.variables.map((x: any) => ({ id: x.id, bascule: !!x.bascule })) };
  }, id);
  expect(bilan.invalides).toEqual([]);
  expect(Object.keys(bilan.trouves).length, `défis atteignables de ${id}`).toBe(bilan.defis);
  const avant = await sec.locator('.sortie').innerHTML();
  // Jouer chaque défi via les vraies commandes.
  const regler = async (v: any) => {
    for (const x of bilan.variables) {
      const input = sec.locator(`#${id}-${x.id}`);
      if (x.bascule) { if ((await input.isChecked()) !== v[x.id]) await input.click(); }
      else await input.evaluate((el: HTMLInputElement, val) => { el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); }, v[x.id]);
    }
  };
  for (const v of Object.values(bilan.trouves)) await regler(v);
  if (bilan.defis) await expect(sec.locator('.defis li.fait')).toHaveCount(bilan.defis);
  else { const x = bilan.variables.find((y) => !y.bascule)!; await sec.locator(`#${id}-${x.id}`).evaluate((el: HTMLInputElement) => { el.value = el.max; el.dispatchEvent(new Event('input', { bubbles: true })); }); }
  expect(await sec.locator('.sortie').innerHTML()).not.toBe(avant);
}

async function jouerChaine(sec: Locator, page: Page, id: string) {
  const evs: { id: string; n: number }[] = await page.evaluate((id) => (window as any).CHAPITRE.activites.find((a: any) => a.id === id).evenements.map((e: any) => ({ id: e.id, n: e.etapes.length })), id);
  for (const ev of evs) {
    await sec.locator(`[data-ev="${ev.id}"]`).click();
    await expect(sec.locator('.etapes-chaine li')).toHaveCount(1);
    for (let k = 1; k < ev.n; k++) await sec.getByRole('button', { name: /Et ensuite/ }).click();
    await expect(sec.locator('.etapes-chaine li')).toHaveCount(ev.n);
    await expect(sec.locator('.scene .pourquoi')).toBeVisible();
    await expect(sec.getByRole('button', { name: /Et ensuite/ })).toHaveCount(0);
  }
}

async function jouerSchema(sec: Locator, page: Page, id: string) {
  const a = await page.evaluate((id) => { const x = (window as any).CHAPITRE.activites.find((y: any) => y.id === id); return { liens: x.liens, noeuds: x.noeuds.map((n: any) => n.id), types: x.types.map((t: any) => t.id) }; }, id);
  const noeud = (n: string) => sec.locator(`.schema-svg.jeu [data-noeud="${n}"]`);
  const tracer = async (de: string, ar: string, type: string) => { await sec.locator(`.palette [data-type="${type}"]`).click(); await noeud(de).click(); await noeud(ar).click(); };
  // Un lien inversé : message « sens inversé ».
  const l0 = a.liens[0];
  await tracer(l0.a, l0.de, l0.type);
  await sec.getByRole('button', { name: 'Vérifier les liens' }).click();
  await expect(sec.locator('.casses li').first()).toContainText(/sens inversé|ce n’est pas ce flux|n’existe pas/);
  await expect(sec.locator('.schema-svg.jeu line.ko')).toHaveCount(1);
  await sec.getByRole('button', { name: 'Tout effacer' }).click();
  for (const l of a.liens) await tracer(l.de, l.a, l.type);
  await expect(sec.locator('.schema-svg.jeu line')).toHaveCount(a.liens.length);
  await sec.getByRole('button', { name: 'Vérifier les liens' }).click();
  await expect(sec.locator('.retour .succes')).toBeVisible();
  await expect(sec.locator('.correct .schema-svg')).toBeVisible();
  await expect(sec.locator('.correct .legende-liens li')).toHaveCount(a.liens.length);
}

async function jouerCasser(sec: Locator, page: Page, id: string) {
  const els: { id: string; sansLui: string }[] = await page.evaluate((id) => (window as any).CHAPITRE.activites.find((a: any) => a.id === id).elements.map((e: any) => ({ id: e.id, sansLui: e.sansLui })), id);
  await expect(sec.locator('.mecanisme .panne')).toHaveCount(0);
  for (const e of els) {
    const c = sec.locator(`#${id}-${e.id}`);
    await c.uncheck();
    await expect(sec.locator('.mecanisme .panne').first(), `retirer ${e.id} casse quelque chose`).toBeVisible();
    await expect(sec.locator('.mecanisme')).toContainText(e.sansLui.slice(0, 30));
    await c.check();
    await expect(sec.locator('.mecanisme .panne')).toHaveCount(0);
  }
}

async function jouerTrous(sec: Locator, page: Page, id: string) {
  const reps: string[][] = await page.evaluate((id) => (window as any).CHAPITRE.activites.find((a: any) => a.id === id).boites.flatMap((b: any) => b.contenu.filter((s: any) => typeof s !== 'string').map((s: any) => s.r)), id);
  const champs = sec.locator('.trou input');
  await expect(champs).toHaveCount(reps.length);
  await champs.first().fill('zzz');
  await sec.getByRole('button', { name: 'Vérifier' }).click();
  await expect(sec.locator('.echec')).toBeVisible();
  await expect(sec.locator('.attendu').first()).toBeVisible();
  // Réponses attendues, avec variantes de saisie (majuscules, sans accents) pour la dernière forme acceptée.
  for (let i = 0; i < reps.length; i++) {
    const r = reps[i][reps[i].length - 1];
    await champs.nth(i).fill(i % 2 ? r.toUpperCase() : r.normalize('NFD').replace(/[̀-ͯ]/g, ''));
  }
  await sec.getByRole('button', { name: 'Vérifier' }).click();
  await expect(sec.locator('.succes')).toBeVisible();
}

const JOUEURS: Record<string, (s: Locator, p: Page, id: string) => Promise<void>> = { ordre: jouerOrdre, curseurs: jouerCurseurs, chaine: jouerChaine, schema: jouerSchema, casser: jouerCasser, trous: jouerTrous };

for (const fichier of PAGES) {
  test(`révision ${fichier} : toutes les interactions, hors ligne`, async ({ page }) => {
    test.setTimeout(120_000);
    const erreurs = await ouvrir(page, fichier);
    const debord = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(debord).toBeLessThanOrEqual(1);
    expect(await page.locator('text=/QCM/').count()).toBeLessThanOrEqual(1); // seule la mention « Pas de QCM »
    for (const a of await activites(page)) {
      const sec = page.locator(`section#${a.id.replace('.', '\\.')}`);
      await sec.scrollIntoViewIfNeeded();
      await JOUEURS[a.type](sec, page, a.id);
      if (a.type !== 'chaine') await expect(sec.locator(':scope > .pourquoi')).toBeVisible();
      await expect(page.locator(`[data-nav="${a.id}"]`)).toHaveClass(/fait/);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    // Progression conservée après rechargement.
    await page.reload();
    await expect(page.locator('.sommaire a.fait')).toHaveCount((await activites(page)).length);
    expect(erreurs).toEqual([]);
  });
}

test('révision : réordonner en glissant la poignée', async ({ page }) => {
  await ouvrir(page, 'tci.paiement.html');
  const sec = page.locator('section#credoc-ordre');
  const cartes = sec.locator('.carte');
  await cartes.nth(0).scrollIntoViewIfNeeded();
  const derniere = await cartes.nth(2).getAttribute('data-id');
  const poignee = cartes.nth(2).locator('.poignee');
  const cible = await cartes.first().boundingBox();
  const b = await poignee.boundingBox();
  await page.mouse.move(b!.x + b!.width / 2, b!.y + b!.height / 2);
  await page.mouse.down();
  await page.mouse.move(b!.x + 5, cible!.y + 2, { steps: 12 });
  await page.mouse.up();
  await expect(cartes.first()).toHaveAttribute('data-id', derniere!);
});

test('révision : sommaire de la matière', async ({ page }) => {
  await page.goto(pathToFileURL(resolve(DOSSIER, 'index.html')).href);
  await expect(page.locator('.index-liste li')).toHaveCount(PAGES.length);
});
