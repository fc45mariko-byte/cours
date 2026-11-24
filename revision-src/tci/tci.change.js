window.CHAPITRE = {
  id: 'tci.change', matiere: 'Techniques du commerce international', matiereId: 'tci',
  titre: 'Risque de change',
  idee: 'Une créance ou une dette en devise change de valeur en euros entre la facture et le paiement ; on la couvre à terme (flux certain), par option (flux incertain) ou par des techniques internes.',
  activites: [
    {
      id: 'couverture', type: 'curseurs', titre: 'Le dollar bouge : sans couverture, à terme, ou par option',
      consigne: 'Une facture de <strong>100 000 USD</strong> payable dans quelques mois. Cotation : 1 EUR = S USD. Choisissez exportateur ou importateur, puis faites bouger le cours à l’échéance et les taux.',
      variables: [
        { id: 'imp', label: 'Je suis l’importateur (je dois payer les USD)', bascule: true, val: false },
        { id: 's0', label: 'Cours le jour de la facture (1 EUR =)', min: 0.95, max: 1.25, step: 0.01, val: 1.08, dec: 2, unite: 'USD' },
        { id: 'st', label: 'Cours le jour du paiement (1 EUR =)', min: 0.85, max: 1.35, step: 0.01, val: 1.15, dec: 2, unite: 'USD' },
        { id: 'n', label: 'Échéance', min: 30, max: 360, step: 30, val: 90, unite: 'jours' },
        { id: 'iu', label: 'Taux d’intérêt USD', min: 0, max: 8, step: 0.25, val: 4.5, dec: 2, unite: '%' },
        { id: 'ie', label: 'Taux d’intérêt EUR', min: 0, max: 8, step: 0.25, val: 3, dec: 2, unite: '%' },
        { id: 'p', label: 'Prime de l’option (en % du montant)', min: 0.5, max: 4, step: 0.1, val: 1.5, dec: 1, unite: '%' },
      ],
      calcul: function (v, U) {
        var M = 100000, K = v.s0;
        var F = v.s0 * (1 + v.iu / 100 * v.n / 360) / (1 + v.ie / 100 * v.n / 360);
        var ref = M / v.s0, nu = M / v.st, terme = M / F, prime = v.p / 100 * M / K;
        var exerce = v.imp ? v.st < K : v.st > K;
        var opt = (exerce ? M / K : M / v.st) + (v.imp ? prime : -prime);
        var lignes = [['Sans couverture', nu], ['Couverture à terme (' + (v.imp ? 'achat' : 'vente') + ' à ' + U.n(F, 4) + ')', terme], ['Option ' + (v.imp ? 'd’achat USD' : 'de vente USD') + ' au prix d’exercice ' + U.n(K, 2) + (exerce ? ' (exercée)' : ' (abandonnée)'), opt]];
        var meilleur = lignes.reduce(function (b, l) { return (v.imp ? l[1] < b[1] : l[1] > b[1]) ? l : b; });
        var html = '<p>Cours à terme : F = ' + U.n(v.s0, 2) + ' × (1 + ' + U.n(v.iu, 2) + ' % × ' + v.n + '/360) ÷ (1 + ' + U.n(v.ie, 2) + ' % × ' + v.n + '/360) = <strong>' + U.n(F, 4) + '</strong> ' + (F > v.s0 ? '(déport du dollar : taux USD plus élevé)' : F < v.s0 ? '(report du dollar : taux USD plus faible)' : '') + '</p>' +
          '<table><tr><th>' + (v.imp ? 'Coût en euros des 100 000 USD' : 'Euros reçus pour 100 000 USD') + '</th><th>Montant</th><th>Écart / jour de la facture</th></tr>' +
          lignes.map(function (l) { var ecart = v.imp ? ref - l[1] : l[1] - ref; return '<tr><td>' + (l === meilleur ? '<strong>' + l[0] + '</strong> ★' : l[0]) + '</td><td class="n">' + U.eur(l[1]) + '</td><td class="n ' + (ecart >= 0 ? 'v' : 'r') + '">' + (ecart >= 0 ? '+' : '') + U.eur(ecart) + '</td></tr>'; }).join('') + '</table>' +
          '<p class="small">Référence au jour de la facture : ' + U.eur(ref) + '. ' + (v.imp ? 'L’importateur perd si le dollar monte (S baisse).' : 'L’exportateur perd si le dollar baisse (S monte).') + '</p>';
        return { html: html, etat: { best: lignes.indexOf(meilleur), exerce: exerce } };
      },
      defis: [
        { texte: 'Exportateur : un cours à l’échéance où ne pas se couvrir aurait été le meilleur choix.', test: function (v, e) { return !v.imp && e.best === 0; }, bravo: 'le dollar a monté' },
        { texte: 'Exportateur : l’option est exercée et bat la couverture à terme.', test: function (v, e) { return !v.imp && e.exerce && e.best === 2; } },
        { texte: 'Importateur : le cours à l’échéance où l’option est abandonnée.', test: function (v, e) { return v.imp && !e.exerce; }, bravo: 'le dollar a baissé : on achète au comptant' },
        { texte: 'Rendez le cours à terme inférieur au comptant.', test: function (v) { return v.iu < v.ie; }, bravo: 'taux USD < taux EUR' },
      ],
      pourquoi: 'Le terme <strong>fige</strong> le cours : plus de perte, mais plus de gain non plus. L’option fixe un cours plancher (ou plafond) et laisse profiter d’une évolution favorable, contre une prime payée d’avance. Le cours à terme n’est pas une prévision : il découle de l’écart de taux d’intérêt entre les deux monnaies. [Établi ; cotation et option simplifiées]',
    },
    {
      id: 'scenarios', type: 'chaine', titre: 'Trois décisions de change et leurs conséquences',
      consigne: 'Déclenchez une décision et suivez ses conséquences.',
      evenements: [
        {
          id: 'appel', label: 'Une entreprise répond à un appel d’offres en USD et vend les USD à terme… puis perd l’appel d’offres',
          etapes: ['La vente à terme l’oblige à livrer 100 000 USD à la banque à l’échéance.', 'Elle ne recevra jamais ces dollars : aucune facture n’existe.', 'Elle doit acheter les dollars au comptant à l’échéance pour honorer le contrat.', 'Si le dollar a monté, elle perd la différence : la couverture a créé un risque au lieu de le supprimer.'],
          pourquoi: 'La couverture à terme convient à un flux <strong>certain</strong>. Pour un flux incertain (devis, appel d’offres), l’option est adaptée : si l’affaire ne se fait pas, on perd seulement la prime. [Établi]',
          eviter: 'une option de change (ou une assurance prospection / change négociation) tant que le contrat n’est pas signé.',
        },
        {
          id: 'baisse', label: 'Un exportateur facture 100 000 USD sans se couvrir ; le dollar perd 10 % avant le paiement',
          etapes: ['Le client paie bien 100 000 USD : son montant ne change pas.', 'Convertis en euros, ces dollars valent 10 % de moins que prévu.', 'Si la marge de l’opération était inférieure à 10 %, l’opération devient déficitaire.', 'Le risque de change a absorbé la marge commerciale.'],
          pourquoi: 'Le risque de change ne touche que celui qui compte en une autre monnaie que celle du contrat : ici, l’exportateur qui raisonne en euros. [Établi]',
          eviter: 'une vente à terme dès la facture, une option, ou une facturation en euros.',
        },
        {
          id: 'euros', label: 'L’exportateur décide de tout facturer en euros',
          etapes: ['Il ne porte plus de risque de change : il reçoit le montant prévu en euros.', 'Le risque passe au client étranger, qui doit acheter des euros.', 'Le client compare avec des concurrents qui facturent dans sa monnaie.', 'L’exportateur peut perdre des ventes ou devoir baisser son prix.'],
          pourquoi: 'Le risque de change ne disparaît pas : il est <strong>transféré</strong>. Facturer en euros est une technique interne simple, mais elle a un coût commercial. [Établi]',
          eviter: 'arbitrer selon le rapport de force et la concurrence ; d’autres techniques internes : compensation (netting), termaillage, clause de change.',
        },
      ],
    },
    {
      id: 'memoire', type: 'trous', titre: 'Les réflexes du change',
      consigne: 'Complétez de mémoire.',
      boites: [
        { titre: 'Qui fait quoi à terme', contenu: ['L’exportateur qui attend des devises les ', { r: ['vend', 'vend à terme'] }, ' à terme ; l’importateur qui doit payer les ', { r: ['achète', 'achete', 'achète à terme'] }, ' à terme'] },
        { titre: 'Options', contenu: ['Un call est une option d’', { r: ['achat'] }, ' ; un put une option de ', { r: ['vente'] }, ' ; le prix payé d’avance s’appelle la ', { r: ['prime'] }] },
        { titre: 'Conversion (1 EUR = S USD)', contenu: ['Montant EUR = montant USD ', { r: ['÷ S', '/ S', 'divisé par S', 'divise par S', '/S', '÷S'], aide: 'Opération pour convertir des USD en EUR' }] },
        { titre: 'Choisir', contenu: ['Flux certain (facture émise) : couverture à ', { r: ['terme'] }, ' ; flux incertain (devis) : ', { r: ['option', 'une option'] }] },
        { titre: 'Comptant', contenu: ['Livraison sous ', { r: ['2', 'deux'] }, ' jours ouvrés'] },
      ],
      pourquoi: 'Deux questions suffisent à choisir : je reçois ou je paie des devises (sens de la couverture) ? le flux est-il certain (terme) ou incertain (option) ? [Établi]',
    },
  ],
};
