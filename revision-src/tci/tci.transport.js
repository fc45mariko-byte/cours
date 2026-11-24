(function () {
  var CONV = [
    { nom: 'Route : CMR (Genève 1956)', kg: 8.33, doc: 'lettre de voiture CMR' },
    { nom: 'Rail : CIM (COTIF)', kg: 17, doc: 'lettre de voiture CIM' },
    { nom: 'Air : Montréal (1999)', kg: 26, doc: 'LTA' },
    { nom: 'Mer : La Haye-Visby', kg: 2, colis: 666.67, doc: 'connaissement' },
  ];
  window.CHAPITRE = {
    id: 'tci.transport', matiere: 'Techniques du commerce international', matiereId: 'tci',
    titre: 'Transport international',
    idee: 'Le mode de transport est un arbitrage coût, délai, sécurité et nature de la marchandise ; chaque mode a son calcul de fret, son document et sa convention qui plafonne la responsabilité.',
    activites: [
      {
        id: 'fret', type: 'curseurs', titre: 'Poids ou volume : ce que le transporteur facture',
        consigne: 'Un envoi de cartons. Changez le poids, les dimensions et les taux : regardez quelle grandeur est facturée en maritime et en aérien.',
        variables: [
          { id: 'kg', label: 'Poids brut total', min: 50, max: 3000, step: 50, val: 600, unite: 'kg' },
          { id: 'L', label: 'Longueur totale', min: 50, max: 400, step: 10, val: 240, unite: 'cm' },
          { id: 'l', label: 'Largeur', min: 50, max: 240, step: 10, val: 120, unite: 'cm' },
          { id: 'hh', label: 'Hauteur', min: 30, max: 240, step: 10, val: 150, unite: 'cm' },
          { id: 'tm', label: 'Taux maritime (par UP)', min: 20, max: 200, step: 5, val: 60, unite: '€' },
          { id: 'ta', label: 'Taux aérien (par kg taxable)', min: 1, max: 8, step: 0.5, val: 3.5, dec: 1, unite: '€' },
        ],
        calcul: function (v, U) {
          var m3 = v.L * v.l * v.hh / 1e6, t = v.kg / 1000;
          var up = Math.max(t, m3), vol = v.L * v.l * v.hh / 6000, taxable = Math.max(v.kg, vol);
          var html = '<table><tr><th></th><th>Maritime (1 t = 1 m³)</th><th>Aérien (1 m³ = 167 kg)</th></tr>' +
            '<tr><th>Poids</th><td class="n">' + U.n(t, 2) + ' t</td><td class="n">' + U.n(v.kg) + ' kg</td></tr>' +
            '<tr><th>Volume / poids volumétrique</th><td class="n">' + U.n(m3, 2) + ' m³</td><td class="n">' + U.n(vol) + ' kg</td></tr>' +
            '<tr><th>Base facturée</th><td class="n"><strong>' + U.n(up, 2) + ' UP</strong> (' + (m3 > t ? 'volume' : 'poids') + ')</td><td class="n"><strong>' + U.n(taxable) + ' kg</strong> (' + (vol > v.kg ? 'volumétrique' : 'réel') + ')</td></tr>' +
            '<tr><th>Fret de base</th><td class="n gros">' + U.eur(up * v.tm) + '</td><td class="n gros">' + U.eur(taxable * v.ta) + '</td></tr></table>' +
            '<p class="small">Densité de l’envoi : ' + U.n(v.kg / m3) + ' kg/m³. ' + (v.kg / m3 < 167 ? 'En dessous de 167 kg/m³, l’avion facture le volume.' : 'Au-dessus de 167 kg/m³, l’avion facture le poids réel.') + '</p>';
          return { html: html, etat: { mer: m3 > t, air: vol > v.kg } };
        },
        defis: [
          { texte: 'Un envoi facturé au poids réel en aérien mais au volume en maritime.', test: function (v, e) { return !e.air && e.mer; }, bravo: 'densité entre 167 et 1 000 kg/m³ ; l’inverse est impossible' },
          { texte: 'Un envoi facturé au poids dans les deux modes.', test: function (v, e) { return !e.air && !e.mer; }, bravo: 'marchandise très dense' },
          { texte: 'Un envoi facturé au volume dans les deux modes.', test: function (v, e) { return e.air && e.mer; }, bravo: 'marchandise légère et encombrante' },
        ],
        pourquoi: 'Chaque transporteur vend de la place et de la charge : il facture la plus pénalisante des deux. La place est bien plus rare en avion, d’où un ratio de 167 kg par m³ contre 1 000 kg par m³ en maritime : une marchandise légère paie son volume en aérien. [Établi]',
      },
      {
        id: 'plafond', type: 'curseurs', titre: 'Une perte en route : combien rembourse le transporteur ?',
        consigne: 'Une marchandise est perdue. Changez le mode, le poids, la valeur et le cours du DTS : comparez l’indemnité plafonnée à la perte réelle.',
        variables: [
          { id: 'c', label: 'Mode et convention', valeurs: CONV.map(function (c) { return c.nom; }), val: 0 },
          { id: 'kg', label: 'Poids perdu', min: 10, max: 5000, step: 10, val: 500, unite: 'kg' },
          { id: 'colis', label: 'Nombre de colis (maritime)', min: 1, max: 40, step: 1, val: 2 },
          { id: 'val', label: 'Valeur de la marchandise', min: 1000, max: 200000, step: 1000, val: 40000, unite: '€' },
          { id: 'dts', label: 'Cours du DTS', min: 1.0, max: 1.4, step: 0.01, val: 1.2, dec: 2, unite: '€' },
        ],
        calcul: function (v, U) {
          var c = CONV[v.c];
          var plafondDts = c.colis ? Math.max(c.colis * v.colis, c.kg * v.kg) : c.kg * v.kg;
          var plafond = plafondDts * v.dts, indem = Math.min(plafond, v.val), trou = v.val - indem;
          return { html: '<table><tr><th>Document</th><td>' + c.doc + '</td></tr>' +
            '<tr><th>Plafond</th><td>' + (c.colis ? 'le plus élevé de 666,67 DTS par colis ou 2 DTS par kg' : U.n(c.kg, 2) + ' DTS par kg') + ' = ' + U.n(plafondDts) + ' DTS = ' + U.eur(plafond) + '</td></tr>' +
            '<tr><th>Indemnité du transporteur</th><td class="n gros">' + U.eur(indem) + '</td></tr>' +
            '<tr><th>Perte non couverte</th><td class="n ' + (trou > 0 ? 'r' : 'v') + '">' + U.eur(trou) + ' (' + U.pct(trou / v.val, 0) + ')</td></tr></table>' +
            '<div class="jauge" aria-hidden="true"><span style="width:' + (indem / v.val * 100) + '%"></span></div>', etat: { trou: trou, c: v.c } };
        },
        defis: [
          { texte: 'Un cas où le transporteur rembourse toute la valeur.', test: function (v, e) { return e.trou <= 0; }, bravo: 'marchandise lourde et peu chère' },
          { texte: 'En maritime, un cas où le plafond par colis l’emporte sur le plafond au kilo.', test: function (v) { return v.c === 3 && 666.67 * v.colis > 2 * v.kg; }, bravo: 'colis légers' },
        ],
        pourquoi: 'Les conventions limitent la responsabilité du transporteur au poids (ou au colis), jamais à la valeur : une marchandise légère et chère est presque toujours mal remboursée. L’écart se couvre par une assurance facultés, qui indemnise sur la valeur assurée. [Établi ; cours du DTS variable]',
      },
      {
        id: 'cout-total', type: 'curseurs', titre: 'Mer ou air : le coût logistique total',
        consigne: 'Le fret aérien est plus cher, mais la marchandise immobilisée coûte aussi. Faites varier la valeur, les délais et le coût du financement.',
        variables: [
          { id: 'val', label: 'Valeur de la marchandise', min: 5000, max: 2000000, step: 5000, val: 150000, unite: '€' },
          { id: 'fm', label: 'Fret maritime (porte à porte)', min: 500, max: 10000, step: 100, val: 1800, unite: '€' },
          { id: 'fa', label: 'Fret aérien (porte à porte)', min: 1000, max: 40000, step: 500, val: 9000, unite: '€' },
          { id: 'jm', label: 'Délai maritime', min: 10, max: 60, step: 1, val: 35, unite: 'jours' },
          { id: 'ja', label: 'Délai aérien', min: 1, max: 10, step: 1, val: 4, unite: 'jours' },
          { id: 'i', label: 'Coût annuel du stock (financement)', min: 1, max: 30, step: 1, val: 8, unite: '%' },
        ],
        calcul: function (v, U) {
          var sm = v.val * v.i / 100 * v.jm / 365, sa = v.val * v.i / 100 * v.ja / 365, tm = v.fm + sm, ta = v.fa + sa;
          return { html: '<table><tr><th></th><th>Mer</th><th>Air</th></tr><tr><th>Fret</th><td class="n">' + U.eur(v.fm) + '</td><td class="n">' + U.eur(v.fa) + '</td></tr>' +
            '<tr><th>Stock immobilisé pendant le transport</th><td class="n">' + U.eur(sm) + '</td><td class="n">' + U.eur(sa) + '</td></tr>' +
            '<tr><th>Total</th><td class="n gros">' + U.eur(tm) + '</td><td class="n gros">' + U.eur(ta) + '</td></tr></table><p><strong>' + (ta < tm ? 'L’aérien revient moins cher au total' : 'Le maritime reste moins cher au total') + '</strong> (écart ' + U.eur(Math.abs(tm - ta)) + ').</p>', etat: { air: ta < tm } };
        },
        defis: [{ texte: 'Trouvez un cas où l’avion coûte moins cher au total que le bateau.', test: function (v, e) { return e.air; }, bravo: 'forte valeur, long délai maritime' }],
        pourquoi: 'Pendant le transport, la marchandise est payée mais pas encore vendue : son financement est un coût. Plus elle vaut cher et plus le trajet est long, plus ce coût pèse face à l’écart de fret. Le calcul réel ajoute ruptures, emballage et assurance. [Simplifié pour le cours]',
      },
      {
        id: 'modes', type: 'trous', titre: 'Modes, documents, conventions : la grille de mémoire',
        consigne: 'Complétez sans regarder.',
        boites: [
          { titre: 'Route', contenu: ['Document : lettre de voiture ', { r: ['CMR'] }, ' ; plafond ', { r: ['8.33', '8,33'], aide: 'Plafond route en DTS par kg' }, ' DTS/kg'] },
          { titre: 'Rail', contenu: ['Document : lettre de voiture ', { r: ['CIM'] }, ' ; plafond ', { r: ['17'], aide: 'Plafond rail en DTS par kg' }, ' DTS/kg'] },
          { titre: 'Air', contenu: ['Document : ', { r: ['LTA', 'lettre de transport aérien', 'AWB'] }, ' ; convention de ', { r: ['Montréal', 'Montreal'] }, ' ; plafond ', { r: ['26'], aide: 'Plafond air en DTS par kg' }, ' DTS/kg'] },
          { titre: 'Mer', contenu: ['Document : ', { r: ['connaissement', 'B/L', 'bill of lading'] }, ' ; règles de ', { r: ['La Haye-Visby', 'La Haye Visby'] }, ' ; 666,67 DTS par colis ou ', { r: ['2'], aide: 'Plafond maritime en DTS par kg' }, ' DTS/kg'] },
          { titre: 'Unités', contenu: ['Un conteneur 40 pieds = ', { r: ['2'], aide: 'Nombre d’EVP dans un 40 pieds' }, ' EVP. Conteneur complet : ', { r: ['FCL'] }, ' ; groupage : ', { r: ['LCL'] }] },
        ],
        pourquoi: 'Chaque mode a sa convention internationale, son document et son plafond : c’est ce trio qui détermine ce que vous récupérez en cas de sinistre et quel document la banque recevra. [Établi]',
      },
    ],
  };
})();
