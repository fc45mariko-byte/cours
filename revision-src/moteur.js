// Moteur des pages de révision interactives (sans QCM). Lit window.CHAPITRE et window.CHAPITRES.
// Six formats : ordre (construire le processus), curseurs (variables), chaine (cause et effet),
// schema (relier les acteurs), casser (retirer un élément), trous (compléter le schéma de mémoire).
(function () {
  'use strict';
  var C = window.CHAPITRE;
  var TOUS = window.CHAPITRES || [];

  // ---------- utilitaires ----------
  function h(tag, attrs) {
    var e = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) ajouter(e, arguments[i]);
    return e;
  }
  function ajouter(e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { ajouter(e, x); }); return; }
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  var SVG = 'http://www.w3.org/2000/svg';
  function s(tag, attrs) {
    var e = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  var ARTICLES = /^(le|la|les|l'|un|une|des|du|de la|de l'|d')\s*/;
  function norm(x) {
    return String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[’`]/g, "'").replace(/(\d),(\d)/g, '$1.$2').replace(/®/g, '')
      .replace(/[^a-z0-9.%'<>=+/-]+/g, ' ').trim().replace(ARTICLES, '').trim();
  }
  function nombre(x, d) {
    if (d == null) d = 0;
    return Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/ /g, ' ');
  }
  var U = {
    n: nombre,
    eur: function (x, d) { return nombre(x, d == null ? 0 : d) + ' €'; },
    pct: function (x, d) { return nombre(x * 100, d == null ? 1 : d) + ' %'; },
    esc: function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
  };
  window.U = U;
  function melanger(arr) {
    var a = arr.slice();
    for (var essai = 0; essai < 20; essai++) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      if (a.some(function (x, k) { return x !== arr[k]; })) return a;
    }
    return a.slice().reverse();
  }
  var CLE = 'revision:' + C.id;
  function lireFaits() { try { return JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { return {}; } }
  function noterFait(id) {
    var f = lireFaits(); f[id] = Date.now();
    try { localStorage.setItem(CLE, JSON.stringify(f)); } catch (e) { /* stockage indisponible */ }
    var lien = document.querySelector('[data-nav="' + id + '"]');
    if (lien) lien.classList.add('fait');
  }
  function bouton(texte, action, classe) { return h('button', { type: 'button', class: 'btn' + (classe ? ' ' + classe : ''), onclick: action }, texte); }

  // Explication finale d'une activité.
  function blocPourquoi(texte) {
    return h('div', { class: 'pourquoi', hidden: true, role: 'status' }, h('strong', {}, 'Pourquoi le système se comporte ainsi'), h('p', { html: texte }));
  }
  function montrer(bloc, id) { if (bloc) { bloc.hidden = false; } noterFait(id); }

  // ---------- 1. Construire le processus ----------
  function ordre(a, zone, fin) {
    var courant = melanger(a.items);
    var liste = h('ol', { class: 'ordre' });
    var retour = h('div', { class: 'retour', 'aria-live': 'polite' });
    var verifie = false;
    function rendre() {
      liste.replaceChildren.apply(liste, courant.map(function (it, i) {
        var li = h('li', { class: 'carte', 'data-id': it.id },
          h('span', { class: 'poignee', title: 'Glisser pour déplacer', 'aria-hidden': 'true' }, '⠿'),
          h('span', { class: 'num' }, String(i + 1)),
          h('span', { class: 'texte' }, it.texte),
          h('span', { class: 'fleches' },
            h('button', { type: 'button', class: 'mini haut', 'aria-label': 'Monter : ' + it.texte, disabled: i === 0, onclick: function () { bouger(i, -1); } }, '↑'),
            h('button', { type: 'button', class: 'mini bas', 'aria-label': 'Descendre : ' + it.texte, disabled: i === courant.length - 1, onclick: function () { bouger(i, 1); } }, '↓')));
        li.querySelector('.poignee').addEventListener('pointerdown', function (e) { glisser(e, li); });
        return li;
      }));
    }
    function bouger(i, d) {
      var j = i + d; if (j < 0 || j >= courant.length) return;
      var t = courant[i]; courant[i] = courant[j]; courant[j] = t;
      rendre(); retour.replaceChildren();
      var b = liste.children[j].querySelector(d < 0 ? '.haut' : '.bas');
      (b && !b.disabled ? b : liste.children[j].querySelector('.mini:not([disabled])')).focus();
    }
    function glisser(e, li) {
      // Écoute sur la fenêtre : déplacer la carte dans le DOM annulerait une capture du pointeur.
      e.preventDefault();
      var pid = e.pointerId; li.classList.add('tire');
      function bouge(ev) {
        if (ev.pointerId !== pid) return;
        ev.preventDefault();
        var autres = Array.prototype.filter.call(liste.children, function (x) { return x !== li; });
        var avant = autres.find(function (x) { var r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
        if (avant) { if (li.nextSibling !== avant) liste.insertBefore(li, avant); } else if (liste.lastChild !== li) liste.append(li);
      }
      function lache(ev) {
        if (ev.pointerId !== pid) return;
        window.removeEventListener('pointermove', bouge); window.removeEventListener('pointerup', lache); window.removeEventListener('pointercancel', lache);
        var ids = Array.prototype.map.call(liste.children, function (x) { return x.getAttribute('data-id'); });
        courant = ids.map(function (id) { return a.items.find(function (x) { return x.id === id; }); });
        rendre(); retour.replaceChildren();
      }
      window.addEventListener('pointermove', bouge, { passive: false }); window.addEventListener('pointerup', lache); window.addEventListener('pointercancel', lache);
    }
    function verifier() {
      verifie = true; var erreurs = 0;
      Array.prototype.forEach.call(liste.children, function (li, i) {
        var it = courant[i]; var ok = it.id === a.items[i].id;
        li.classList.toggle('ok', ok); li.classList.toggle('ko', !ok);
        if (!ok) { erreurs++; li.append(h('div', { class: 'casse' }, h('strong', {}, 'Ce qui casse : '), it.siMalPlace)); }
      });
      if (!erreurs) { retour.replaceChildren(h('p', { class: 'succes' }, a.succes || 'Le processus est complet : chaque étape dispose de ce dont elle a besoin.')); fin(); }
      else retour.replaceChildren(h('p', { class: 'echec' }, erreurs + ' étape' + (erreurs > 1 ? 's sont mal placées' : ' est mal placée') + ' : lisez ce qui casse, puis corrigez.'), solution);
    }
    var solution = bouton('Voir l’ordre qui fonctionne', function () { courant = a.items.slice(); rendre(); verifier(); }, 'discret');
    rendre();
    zone.append(liste, h('div', { class: 'actions' }, bouton('Vérifier le processus', function () { rendre(); verifier(); })), retour);
  }

  // ---------- 2. Curseurs et variables ----------
  function curseurs(a, zone, fin) {
    var v = {}; var touche = false;
    var sortie = h('div', { class: 'sortie', 'aria-live': 'polite' });
    var defis = (a.defis || []).map(function (d) { return { d: d, el: h('li', {}, d.texte), ok: false }; });
    var commandes = a.variables.map(function (x) {
      v[x.id] = x.val;
      var aff = h('output', { class: 'valeur' });
      var input;
      function maj() {
        aff.textContent = x.valeurs ? x.valeurs[v[x.id]] : x.bascule ? (v[x.id] ? 'oui' : 'non') : (x.fmt ? x.fmt(v[x.id]) : nombre(v[x.id], x.dec || 0) + (x.unite ? ' ' + x.unite : ''));
      }
      if (x.bascule) {
        input = h('input', { type: 'checkbox', id: a.id + '-' + x.id, class: 'bascule' });
        input.checked = !!x.val;
        input.addEventListener('change', function () { v[x.id] = input.checked; maj(); calculer(true); });
      } else {
        input = h('input', { type: 'range', id: a.id + '-' + x.id, min: x.valeurs ? 0 : x.min, max: x.valeurs ? x.valeurs.length - 1 : x.max, step: x.valeurs ? 1 : (x.step || 1), value: x.val });
        input.addEventListener('input', function () { v[x.id] = Number(input.value); maj(); calculer(true); });
      }
      maj();
      return h('div', { class: 'commande' + (x.bascule ? ' ligne' : '') }, h('label', { for: a.id + '-' + x.id }, x.label), x.bascule ? input : null, aff, x.bascule ? null : input);
    });
    function calculer(utilisateur) {
      var r = a.calcul(v, U); var html = typeof r === 'string' ? r : r.html; var etat = typeof r === 'string' ? null : r.etat;
      sortie.innerHTML = html;
      defis.forEach(function (x) {
        if (!x.ok && utilisateur && x.d.test(v, etat)) { x.ok = true; x.el.classList.add('fait'); x.el.append(h('span', { class: 'coche' }, ' ✓ ' + (x.d.bravo || 'trouvé'))); }
      });
      if (utilisateur && !touche) { touche = true; fin(); }
    }
    zone.append(h('div', { class: 'commandes' }, commandes), sortie);
    if (defis.length) zone.append(h('div', { class: 'defis' }, h('strong', {}, 'À trouver en bougeant les curseurs'), h('ul', {}, defis.map(function (x) { return x.el; }))));
    calculer(false);
  }

  // ---------- 3. Cause et effet ----------
  function chaine(a, zone, fin) {
    var scene = h('div', { class: 'scene', 'aria-live': 'polite' });
    var boutons = a.evenements.map(function (ev) {
      return h('button', { type: 'button', class: 'declencheur', 'data-ev': ev.id, onclick: function () { lancer(ev); } }, h('span', { class: 'eclair', 'aria-hidden': 'true' }, '⚡'), ev.label);
    });
    function lancer(ev) {
      boutons.forEach(function (b) { b.classList.toggle('actif', b.getAttribute('data-ev') === ev.id); });
      var n = 0;
      var liste = h('ol', { class: 'etapes-chaine' });
      var prediction = h('textarea', { class: 'prediction', rows: 2, placeholder: 'Avant de cliquer : que se passe-t-il ensuite ? (pour vous, rien n’est corrigé)', 'aria-label': 'Votre prédiction' });
      var suite = bouton('Et ensuite ?', etape);
      var conclusion = h('div', { class: 'pourquoi', hidden: true }, h('strong', {}, 'Pourquoi'), h('p', { html: ev.pourquoi }), ev.eviter ? h('p', { class: 'eviter', html: '<strong>Ce qui l’aurait évité : </strong>' + ev.eviter }) : null);
      function etape() {
        liste.append(h('li', { class: 'apparait' }, ev.etapes[n])); n++;
        prediction.value = '';
        if (n >= ev.etapes.length) { suite.remove(); prediction.remove(); conclusion.hidden = false; fin(ev.id); }
        else suite.textContent = 'Et ensuite ? (' + n + '/' + ev.etapes.length + ')';
      }
      scene.replaceChildren(h('p', { class: 'evenement' }, h('strong', {}, 'Événement : '), ev.label), ev.contexte ? h('p', { class: 'small' }, ev.contexte) : null, liste, prediction, h('div', { class: 'actions' }, suite), conclusion);
      etape();
    }
    zone.append(h('div', { class: 'declencheurs' }, boutons), scene);
  }

  // ---------- 4. Relier les acteurs ----------
  function schema(a, zone, fin) {
    var W = a.largeur || 600, H = a.hauteur || 460, NW = a.noeudL || 190, NH = a.noeudH || 60;
    var types = a.types; var courant = types[0].id; var sel = null; var liens = [];
    var noeud = {}; a.noeuds.forEach(function (n) { noeud[n.id] = n; });
    var retour = h('div', { class: 'retour', 'aria-live': 'polite' });
    var palette = h('div', { class: 'palette', role: 'group', 'aria-label': 'Type de flux à tracer' }, types.map(function (t) {
      return h('button', { type: 'button', class: 'flux-' + t.id, 'data-type': t.id, 'aria-pressed': String(t.id === courant), style: '--c:' + t.couleur, onclick: function () { courant = t.id; Array.prototype.forEach.call(palette.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-type') === courant)); }); } }, h('span', { class: 'pastille' }), t.label);
    }));
    function dessin(classe) {
      var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'schema-svg ' + (classe || ''), role: 'img' });
      var defs = s('defs');
      types.concat([{ id: 'ko', couleur: '#c0392b' }]).forEach(function (t) {
        var m = s('marker', { id: classe + '-fl-' + t.id + '-' + a.id, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
        m.append(s('path', { d: 'M0,0 L10,5 L0,10 z', fill: t.couleur })); defs.append(m);
      });
      svg.append(defs, s('g', { class: 'liens' }), s('g', { class: 'noeuds' }));
      return svg;
    }
    var svg = dessin('jeu');
    function bord(cx, cy, dx, dy) {
      var t = Math.min(dx ? (NW / 2 + 4) / Math.abs(dx) : Infinity, dy ? (NH / 2 + 4) / Math.abs(dy) : Infinity);
      return [cx + dx * t, cy + dy * t];
    }
    function tracer(cible, ls, prefixe, etiquettes) {
      var g = cible.querySelector('.liens'); g.replaceChildren();
      var paires = {};
      ls.forEach(function (l) { var k = [l.de, l.a].sort().join('|'); (paires[k] = paires[k] || []).push(l); });
      ls.forEach(function (l) {
        var A = noeud[l.de], B = noeud[l.a]; var k = [l.de, l.a].sort().join('|'); var groupe = paires[k];
        var idx = groupe.indexOf(l); var off = (idx - (groupe.length - 1) / 2) * 22;
        var P = noeud[k.split('|')[0]], Q = noeud[k.split('|')[1]];
        var lx = Q.x - P.x, ly = Q.y - P.y, len = Math.hypot(lx, ly) || 1; var px = -ly / len, py = lx / len;
        var dx = (B.x - A.x) / len, dy = (B.y - A.y) / len;
        var a0 = bord(A.x + px * off, A.y + py * off, dx, dy), b0 = bord(B.x + px * off, B.y + py * off, -dx, -dy);
        var t = types.find(function (x) { return x.id === l.type; });
        var couleur = l.etat === 'ko' ? '#c0392b' : t.couleur;
        var ligne = s('line', { x1: a0[0], y1: a0[1], x2: b0[0], y2: b0[1], stroke: couleur, 'stroke-width': 4, 'marker-end': 'url(#' + prefixe + '-fl-' + (l.etat === 'ko' ? 'ko' : l.type) + '-' + a.id + ')', class: 'lien ' + (l.etat || ''), 'data-de': l.de, 'data-a': l.a, 'data-type': l.type });
        if (l.etat === 'ko') ligne.setAttribute('stroke-dasharray', '8 6');
        g.append(ligne);
        if (etiquettes) {
          // Repère numéroté au milieu du lien ; le libellé est dans la légende sous le schéma.
          var num = ls.indexOf(l) + 1, f = 0.5 + ((idx % 2) ? 0.14 : -0.14) * (groupe.length > 1 ? 1 : 0);
          var mx = a0[0] + (b0[0] - a0[0]) * f, my = a0[1] + (b0[1] - a0[1]) * f;
          var c = s('circle', { cx: mx, cy: my, r: 13, fill: couleur, class: 'repere' }); g.append(c);
          var tx = s('text', { x: mx, y: my + 5, class: 'repere-num', 'text-anchor': 'middle' }); tx.textContent = String(num); g.append(tx);
        }
      });
    }
    function poserNoeuds(cible, interactif) {
      var g = cible.querySelector('.noeuds'); g.replaceChildren();
      a.noeuds.forEach(function (n) {
        var grp = s('g', { class: 'noeud' + (sel === n.id && interactif ? ' choisi' : ''), 'data-noeud': n.id, transform: 'translate(' + (n.x - NW / 2) + ',' + (n.y - NH / 2) + ')' });
        if (interactif) { grp.setAttribute('tabindex', '0'); grp.setAttribute('role', 'button'); grp.setAttribute('aria-label', n.label.replace(/\n/g, ' ')); }
        grp.append(s('rect', { width: NW, height: NH, rx: 12 }));
        var lignes = n.label.split('\n'); var tx = s('text', { x: NW / 2, y: NH / 2 - (lignes.length - 1) * 11 + 7, 'text-anchor': 'middle' });
        lignes.forEach(function (l, i) { var sp = s('tspan', { x: NW / 2, dy: i ? 22 : 0 }); sp.textContent = l; tx.append(sp); });
        grp.append(tx);
        if (interactif) {
          grp.addEventListener('click', function () { cliquer(n.id); });
          grp.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cliquer(n.id); } });
        }
        g.append(grp);
      });
    }
    function cliquer(id) {
      if (!sel) sel = id;
      else if (sel === id) sel = null;
      else {
        var i = liens.findIndex(function (l) { return l.de === sel && l.a === id && l.type === courant; });
        if (i >= 0) liens.splice(i, 1); else liens.push({ de: sel, a: id, type: courant });
        sel = null; liens.forEach(function (l) { delete l.etat; }); retour.replaceChildren();
      }
      maj();
      var f = svg.querySelector('[data-noeud="' + id + '"]'); if (f) f.focus();
    }
    function maj() { tracer(svg, liens, 'jeu', false); poserNoeuds(svg, true); aide.textContent = sel ? 'Départ : ' + noeud[sel].label.replace(/\n/g, ' ') + '. Touchez l’acteur d’arrivée.' : 'Choisissez un type de flux, touchez l’acteur de départ, puis l’acteur d’arrivée. Retouchez un même lien pour l’effacer.'; }
    var nomT = function (id) { return types.find(function (t) { return t.id === id; }).label.toLowerCase(); };
    var nomN = function (id) { return noeud[id].label.replace(/\n/g, ' '); };
    function verifier() {
      var msgs = [];
      liens.forEach(function (l) {
        var bon = a.liens.some(function (c) { return c.de === l.de && c.a === l.a && c.type === l.type; });
        l.etat = bon ? 'ok' : 'ko';
        if (bon) return;
        var inverse = a.liens.find(function (c) { return c.de === l.a && c.a === l.de && c.type === l.type; });
        var autre = a.liens.find(function (c) { return c.de === l.de && c.a === l.a; });
        msgs.push(nomN(l.de) + ' → ' + nomN(l.a) + ' (' + nomT(l.type) + ') : ' + (inverse ? 'sens inversé. ' + (inverse.si || '') : autre ? 'ce n’est pas ce flux qui circule ici, mais : ' + nomT(autre.type) + (autre.label ? ' (' + autre.label + ')' : '') + '.' : 'ce flux n’existe pas dans ce montage.'));
      });
      var manquants = a.liens.filter(function (c) { return !liens.some(function (l) { return l.de === c.de && l.a === c.a && l.type === c.type; }); });
      tracer(svg, liens, 'jeu', false); poserNoeuds(svg, true);
      var bons = liens.filter(function (l) { return l.etat === 'ok'; }).length;
      var contenu = [h('p', { class: manquants.length || msgs.length ? 'echec' : 'succes' }, bons + ' flux corrects sur ' + a.liens.length + (msgs.length ? ', ' + msgs.length + ' incorrect' + (msgs.length > 1 ? 's' : '') : '') + (manquants.length ? ', ' + manquants.length + ' manquant' + (manquants.length > 1 ? 's' : '') : '') + '.')];
      if (msgs.length) contenu.push(h('ul', { class: 'casses' }, msgs.map(function (m) { return h('li', {}, m); })));
      if (manquants.length) {
        var ce = manquants.filter(function (c) { return c.si; }).slice(0, 3);
        if (ce.length) contenu.push(h('p', { class: 'small' }, h('strong', {}, 'Sans les flux manquants : '), ce.map(function (c) { return c.si; }).join(' ')));
      }
      if (!manquants.length && !msgs.length) { contenu.push(h('p', {}, 'Le circuit est complet.')); revelation(true); }
      else contenu.push(bouton('Révéler le schéma correct', function () { revelation(false); }, 'discret'));
      retour.replaceChildren.apply(retour, contenu);
    }
    var correct = h('div', { class: 'correct', hidden: true });
    function revelation(reussi) {
      var sv = dessin('sol'); tracer(sv, a.liens, 'sol', true); poserNoeuds(sv, false);
      correct.replaceChildren(h('strong', {}, reussi ? 'Le schéma de référence' : 'Le schéma correct (comparez avec le vôtre)'), sv,
        h('ol', { class: 'legende-liens' }, a.liens.map(function (l) {
          var t = types.find(function (x) { return x.id === l.type; });
          return h('li', { style: '--c:' + t.couleur }, h('span', { class: 'pastille' }), ' ' + nomN(l.de) + ' → ' + nomN(l.a) + ' : ', h('strong', {}, l.label || t.label), ' (' + t.label.toLowerCase() + ')');
        })));
      correct.hidden = false; fin();
    }
    var aide = h('p', { class: 'small aide' });
    var legende = h('p', { class: 'legende' }, types.map(function (t) { return h('span', { style: '--c:' + t.couleur }, h('span', { class: 'pastille' }), t.label); }));
    maj();
    zone.append(palette, aide, h('div', { class: 'schema-cadre' }, svg), h('div', { class: 'actions' },
      bouton('Vérifier les liens', verifier),
      bouton('Annuler le dernier', function () { liens.pop(); liens.forEach(function (l) { delete l.etat; }); retour.replaceChildren(); maj(); }, 'discret'),
      bouton('Tout effacer', function () { liens = []; sel = null; retour.replaceChildren(); maj(); }, 'discret')), retour, legende, correct);
  }

  // ---------- 5. Casser le mécanisme ----------
  function casser(a, zone, fin) {
    var actif = {}; var touche = false;
    a.elements.forEach(function (e) { actif[e.id] = true; });
    var etat = h('ol', { class: 'mecanisme', 'aria-live': 'polite' });
    var extra = h('div', { class: 'sortie' });
    var interrupteurs = a.elements.map(function (e) {
      var input = h('input', { type: 'checkbox', class: 'bascule', id: a.id + '-' + e.id, checked: true });
      input.addEventListener('change', function () { actif[e.id] = input.checked; rendre(); if (!touche) { touche = true; fin(); } });
      return h('div', { class: 'commande ligne' }, input, h('label', { for: a.id + '-' + e.id }, e.label));
    });
    function rendre() {
      etat.replaceChildren.apply(etat, a.etapes.map(function (st) {
        var manque = st.requiert.filter(function (id) { return !actif[id]; });
        var ok = !manque.length;
        var el = a.elements.find(function (x) { return x.id === manque[0]; });
        return h('li', { class: ok ? 'marche' : 'panne' }, h('span', { class: 'etat' }, ok ? '✓' : '✗'), h('span', {}, h('strong', {}, st.label), ok ? null : h('span', { class: 'casse' }, ' — sans « ' + el.label + ' » : ' + el.sansLui)));
      }));
      if (a.calcul) extra.innerHTML = a.calcul(actif, U); else extra.hidden = true;
    }
    rendre();
    zone.append(h('div', { class: 'deux' }, h('div', {}, h('p', { class: 'small aide' }, 'Éléments du mécanisme (décochez pour retirer)'), interrupteurs), h('div', {}, h('p', { class: 'small aide' }, 'Ce qui fonctionne'), etat, extra)));
  }

  // ---------- 6. Compléter le schéma de mémoire ----------
  function trous(a, zone, fin) {
    var champs = [];
    var retour = h('div', { class: 'retour', 'aria-live': 'polite' });
    var grille = h('div', { class: 'trous' + (a.fleches ? ' avec-fleches' : '') }, a.boites.map(function (b, bi) {
      return h('div', { class: 'boite' }, b.titre ? h('p', { class: 'boite-titre' }, b.titre) : null, h('p', {}, b.contenu.map(function (seg) {
        if (typeof seg === 'string') return seg;
        var largeur = Math.max.apply(null, seg.r.map(function (x) { return x.length; }));
        var input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': seg.aide || ('Case ' + (champs.length + 1) + ' de « ' + (b.titre || 'schéma') + ' »'), style: 'width:' + Math.min(18, Math.max(4, largeur + 1)) + 'em' });
        var attendu = h('span', { class: 'attendu', hidden: true });
        champs.push({ input: input, r: seg.r, attendu: attendu });
        return h('span', { class: 'trou' }, input, attendu);
      })));
    }));
    function verifier() {
      var faux = 0;
      champs.forEach(function (c) {
        var ok = c.r.some(function (x) { return norm(x) === norm(c.input.value); });
        c.input.classList.toggle('ok', ok); c.input.classList.toggle('ko', !ok);
        c.attendu.hidden = ok; c.attendu.textContent = ok ? '' : '→ ' + c.r[0];
        if (!ok) faux++;
      });
      if (!faux) { retour.replaceChildren(h('p', { class: 'succes' }, 'Tout est juste : le schéma est reconstruit de mémoire.')); fin(); }
      else retour.replaceChildren(h('p', { class: 'echec' }, faux + ' case' + (faux > 1 ? 's' : '') + ' à revoir : la réponse attendue s’affiche à côté. Effacez et réessayez sans regarder.'),
        bouton('Effacer les cases fausses', function () { champs.forEach(function (c) { if (c.input.classList.contains('ko')) { c.input.value = ''; c.input.classList.remove('ko'); c.attendu.hidden = true; } }); retour.replaceChildren(); var p = champs.find(function (c) { return !c.input.value; }); if (p) p.input.focus(); }, 'discret'),
        bouton('Terminer ici', function () { fin(); }, 'discret'));
    }
    zone.append(grille, h('div', { class: 'actions' }, bouton('Vérifier', verifier)), retour);
  }

  var FORMATS = {
    ordre: ['Construire le processus', ordre], curseurs: ['Faire varier', curseurs], chaine: ['Cause et effet', chaine],
    schema: ['Relier les acteurs', schema], casser: ['Casser le mécanisme', casser], trous: ['Compléter de mémoire', trous],
  };

  // ---------- page ----------
  function page() {
    var faits = lireFaits();
    var racine = document.getElementById('app');
    var i = TOUS.findIndex(function (x) { return x.id === C.id; });
    var nav = h('nav', { class: 'sommaire', 'aria-label': 'Activités' }, h('ol', {}, C.activites.map(function (a) {
      return h('li', {}, h('a', { href: '#' + a.id, 'data-nav': a.id, class: faits[a.id] ? 'fait' : '' }, h('span', { class: 'type' }, FORMATS[a.type][0]), a.titre));
    })));
    var sections = C.activites.map(function (a) {
      var zone = h('div', { class: 'zone' });
      var pq = a.pourquoi ? blocPourquoi(a.pourquoi) : null;
      var sec = h('section', { class: 'activite', id: a.id }, h('p', { class: 'type' }, FORMATS[a.type][0]), h('h2', {}, a.titre), h('p', { class: 'consigne', html: a.consigne }), zone, pq);
      FORMATS[a.type][1](a, zone, function () { montrer(pq, a.id); });
      return sec;
    });
    var prec = TOUS[i - 1], suiv = TOUS[i + 1];
    racine.replaceChildren();
    ajouter(racine, [
      h('header', { class: 'entete' },
        h('p', { class: 'surtitre' }, h('a', { href: './index.html' }, C.matiere), ' · chapitre ' + (i + 1) + ' / ' + TOUS.length),
        h('h1', {}, C.titre),
        h('p', { class: 'idee' }, C.idee),
        h('p', { class: 'small' }, 'Pas de QCM : manipulez le système, vérifiez, lisez pourquoi. Fonctionne hors ligne, sans compte ; la progression reste sur cet appareil.')),
      nav, sections,
      h('footer', { class: 'pied' },
        h('div', { class: 'suite' }, prec ? h('a', { href: './' + prec.id + '.html' }, '← ' + prec.titre) : h('span'), suiv ? h('a', { href: './' + suiv.id + '.html' }, suiv.titre + ' →') : h('span')),
        h('p', { class: 'small' }, h('a', { href: './index.html' }, 'Tous les chapitres'), ' · ', h('a', { href: '../../#/synthese/' + C.matiereId + '?ch=' + C.id }, 'Synthèse du chapitre'), ' · ', h('a', { href: location.pathname.split('/').pop(), download: C.id + '.html' }, 'Télécharger cette page (hors ligne)')))]);
  }
  page();
})();
