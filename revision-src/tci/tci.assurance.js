(function () {
  // Risques : [libellé, couvert en C, en B, en A]
  var RISQUES = [
    ['Incendie ou explosion', 1, 1, 1], ['Naufrage, échouement', 1, 1, 1], ['Collision du navire', 1, 1, 1], ['Contribution à l’avarie commune', 1, 1, 1],
    ['Tremblement de terre, foudre', 0, 1, 1], ['Entrée d’eau de mer dans la cale', 0, 1, 1], ['Vol', 0, 0, 1], ['Casse lors de la manutention', 0, 0, 1],
    ['Mouille (eau de pluie, condensation)', 0, 0, 1], ['Emballage insuffisant', 0, 0, 0], ['Vice propre de la marchandise', 0, 0, 0], ['Retard', 0, 0, 0], ['Freinte de route (perte normale de poids)', 0, 0, 0],
  ];
  var CLAUSES = ['Clauses C', 'Clauses B', 'Clauses A'];
  window.CHAPITRE = {
    id: 'tci.assurance', matiere: 'Techniques du commerce international', matiereId: 'tci',
    titre: 'Assurances',
    idee: 'L’assurance « facultés » indemnise sur la valeur assurée, au-delà des plafonds du transporteur, à condition de prendre des réserves à temps ; l’assurance-crédit couvre l’impayé.',
    activites: [
      {
        id: 'clauses', type: 'curseurs', titre: 'Un sinistre, trois niveaux de garantie',
        consigne: 'Choisissez le sinistre et le niveau de garantie (Institute Cargo Clauses 2009). Faites varier la valeur CIF : voyez ce que l’assureur paie.',
        variables: [
          { id: 'r', label: 'Sinistre', valeurs: RISQUES.map(function (r) { return r[0]; }), val: 6 },
          { id: 'c', label: 'Garantie souscrite', valeurs: CLAUSES, val: 0 },
          { id: 'cif', label: 'Valeur CIF de la marchandise', min: 5000, max: 200000, step: 5000, val: 60000, unite: '€' },
          { id: 'res', label: 'Réserves écrites et motivées prises dans le délai', bascule: true, val: true },
        ],
        calcul: function (v, U) {
          var r = RISQUES[v.r], couvert = r[v.c + 1] === 1, exclu = !r[3];
          var vala = v.cif * 1.1;
          var paie = couvert ? vala : 0;
          var html = '<p>' + r[0] + ' en ' + CLAUSES[v.c] + ' : <span class="gros ' + (couvert ? 'v' : 'r') + '">' + (couvert ? 'couvert' : exclu ? 'exclu, même en A' : 'non couvert') + '</span></p>' +
            '<table><tr><th>Valeur assurée (110 % du CIF)</th><td class="n">' + U.eur(vala) + '</td></tr><tr><th>Indemnité (perte totale)</th><td class="n gros">' + U.eur(paie) + '</td></tr>' +
            '<tr><th>Recours de l’assureur contre le transporteur</th><td>' + (!couvert ? '—' : v.res ? 'préservé : l’assureur, subrogé, se retourne contre le transporteur' : '<span class="r">compromis</span> : sans réserves à temps, la marchandise est présumée livrée conforme ; l’assureur peut réduire ou refuser l’indemnité') + '</td></tr></table>';
          return { html: html, etat: { couvert: couvert, exclu: exclu } };
        },
        defis: [
          { texte: 'Un sinistre couvert en B mais pas en C.', test: function (v) { var r = RISQUES[v.r]; return v.c === 1 && r[2] && !r[1]; } },
          { texte: 'Un sinistre que seules les clauses A couvrent.', test: function (v) { var r = RISQUES[v.r]; return v.c === 2 && r[3] && !r[2]; } },
          { texte: 'Un sinistre jamais couvert, même en A.', test: function (v, e) { return e.exclu && v.c === 2; } },
        ],
        pourquoi: 'C et B couvrent une liste d’événements majeurs ; A couvre tout sauf les exclusions. Certaines pertes ne sont jamais assurées car elles ne sont pas fortuites (vice propre, emballage insuffisant, freinte, retard). L’indemnité porte sur la valeur assurée, et le recours contre le transporteur suppose des réserves à temps. [Établi ; réduction en l’absence de réserves : simplifié]',
      },
      {
        id: 'evenements', type: 'chaine', titre: 'Avarie commune et réserves tardives',
        consigne: 'Déclenchez un événement et suivez qui paie.',
        evenements: [
          {
            id: 'avarie', label: 'Le capitaine jette une partie de la cargaison à la mer pour sauver le navire',
            etapes: ['C’est un sacrifice volontaire dans l’intérêt commun : une avarie commune est déclarée.', 'Le coût du sacrifice est réparti entre le navire et toutes les cargaisons, au prorata de leur valeur (Règles d’York et d’Anvers).', 'Votre marchandise est intacte, mais vous devez verser une contribution.', 'L’armateur peut retenir votre marchandise tant que cette contribution n’est pas garantie.', 'Votre assureur facultés (même en clauses C) prend en charge la contribution et fournit la garantie.'],
            pourquoi: 'L’avarie commune fait payer ceux qui ont été <strong>sauvés</strong>, pas seulement ceux qui ont perdu. Sans assurance, un chargeur dont la marchandise est intacte peut devoir payer une somme importante pour la récupérer. [Établi]',
            eviter: 'rien n’évite la contribution ; seule une assurance facultés la prend en charge.',
          },
          {
            id: 'reserves', label: 'Mouille constatée au déballage ; les réserves au transporteur maritime sont envoyées au bout de 5 jours',
            etapes: ['En maritime, les réserves doivent être écrites, précises et motivées, dans les 3 jours pour un dommage non apparent.', 'À 5 jours, elles sont tardives : la marchandise est présumée livrée conforme.', 'Le recours contre le transporteur devient très difficile : c’est au réceptionnaire de prouver que le dommage a eu lieu pendant le transport.', 'L’assureur, qui comptait exercer ce recours, peut réduire ou refuser l’indemnité.'],
            pourquoi: 'L’assureur indemnise puis se retourne contre le responsable (subrogation). Les délais de réserves existent pour figer la preuve : le réceptionnaire doit protéger ce recours. [Établi ; délais : mer 3 j, CMR 7 j, air 14 j]',
            eviter: 'contrôler à la livraison, réserves écrites immédiates, puis confirmation motivée dans le délai.',
          },
          {
            id: 'credit', label: 'Le client étranger fait faillite avec 80 000 € de factures impayées ; l’assurance-crédit garantit 90 %',
            etapes: ['L’assurance facultés ne couvre pas ce risque : la marchandise est arrivée intacte.', 'L’assureur-crédit avait accordé une limite (agrément) sur ce client.', 'Si la créance est dans la limite, il indemnise un pourcentage : ici 72 000 €.', 'Les 8 000 € restants sont la quotité non garantie, supportée par l’exportateur.'],
            pourquoi: 'L’assurance facultés couvre la marchandise, l’assurance-crédit couvre le paiement. La quotité non garantie incite l’exportateur à rester prudent. [Établi ; pourcentage variable selon le contrat]',
            eviter: 'respecter les limites accordées par client, ou exiger un crédit documentaire.',
          },
        ],
      },
      {
        id: 'sinistre-ordre', type: 'ordre', titre: 'La procédure en cas de dommage',
        consigne: 'Mettez dans l’ordre ce que fait le réceptionnaire face à un colis endommagé.',
        items: [
          { id: 'constat', texte: 'Constater le dommage à la livraison, en présence du livreur si possible', siMalPlace: 'tout ce qui suit repose sur un constat : sans lui, il n’y a rien à motiver.' },
          { id: 'reserves', texte: 'Adresser au transporteur des réserves écrites, précises et motivées, dans le délai', siMalPlace: 'des réserves tardives font présumer une livraison conforme et compromettent le recours.' },
          { id: 'assureur', texte: 'Prévenir l’assureur (ou le commissaire d’avaries) et demander une expertise', siMalPlace: 'l’expertise doit intervenir vite, avant que la marchandise soit déplacée ou utilisée ; elle suppose le dommage constaté.' },
          { id: 'dossier', texte: 'Constituer le dossier : police ou certificat, facture, document de transport, réserves, rapport d’expertise', siMalPlace: 'le dossier rassemble les pièces produites aux étapes précédentes : il ne peut pas les précéder.' },
          { id: 'indem', texte: 'L’assureur indemnise sur la base de la valeur assurée', siMalPlace: 'l’assureur ne paie qu’au vu du dossier complet.' },
          { id: 'recours', texte: 'L’assureur, subrogé, exerce le recours contre le transporteur', siMalPlace: 'la subrogation suppose que l’assureur ait d’abord payé.' },
        ],
        pourquoi: 'L’ordre suit la logique de la preuve : constater, conserver le recours (réserves), faire chiffrer (expertise), documenter, être indemnisé ; l’assureur récupère ensuite ce qu’il peut auprès du responsable. [Établi]',
      },
      {
        id: 'memoire', type: 'trous', titre: 'Assurances : de mémoire',
        consigne: 'Complétez sans regarder.',
        boites: [
          { titre: 'Garanties ICC 2009', contenu: ['La plus large : clauses ', { r: ['A'] }, ' ; la plus restreinte : clauses ', { r: ['C'] }] },
          { titre: 'Polices', contenu: ['Une expédition : police ', { r: ['au voyage'] }, ' ; toutes les expéditions d’une période : police d’', { r: ['abonnement'] }, ' (ou flottante)'] },
          { titre: 'Délais de réserves', contenu: ['Mer : ', { r: ['3'] }, ' jours ; route (CMR) : ', { r: ['7'] }, ' jours ; air : ', { r: ['14'] }, ' jours'] },
          { titre: 'Avaries', contenu: ['Supportée par le seul propriétaire : avarie ', { r: ['particulière'] }, ' ; répartie entre tous : avarie ', { r: ['commune'] }] },
          { titre: 'Impayé', contenu: ['Le risque de non-paiement se couvre par l’assurance-', { r: ['crédit', 'credit'] }] },
        ],
        pourquoi: 'Deux assurances, deux objets : la marchandise (facultés, avec ses niveaux A, B, C) et la créance (assurance-crédit). Les délais de réserves conditionnent l’indemnisation. [Établi]',
      },
    ],
  };
})();
