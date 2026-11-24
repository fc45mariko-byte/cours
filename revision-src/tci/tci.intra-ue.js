(function () {
  var DEST = ['Client en France', 'Client assujetti dans un autre État membre (Allemagne)', 'Client hors UE (Suisse)'];
  window.CHAPITRE = {
    id: 'tci.intra-ue', matiere: 'Techniques du commerce international', matiereId: 'tci',
    titre: 'Échanges intracommunautaires',
    idee: 'Entre États membres, pas de douane : la vente entre entreprises est exonérée chez le vendeur (livraison intracommunautaire) et la TVA est autoliquidée par l’acheteur dans son pays (acquisition intracommunautaire).',
    activites: [
      {
        id: 'lic', type: 'casser', titre: 'Retirez une condition de l’exonération',
        consigne: 'Un vendeur français facture 50 000 € HT à une entreprise allemande, sans TVA. Décochez une condition : l’exonération tient-elle encore, et combien cela coûte-t-il ?',
        elements: [
          { id: 'assujetti', label: 'L’acheteur est un assujetti (une entreprise)', sansLui: 'vente à un particulier : ce n’est pas une livraison intracommunautaire exonérée ; d’autres règles de TVA s’appliquent.' },
          { id: 'transport', label: 'Transport physique vers l’Allemagne, prouvé (CMR, factures de transport…)', sansLui: 'sans preuve de sortie du territoire français, l’administration considère la vente comme réalisée en France.' },
          { id: 'numero', label: 'Numéro de TVA intracommunautaire valide de l’acheteur sur la facture', sansLui: 'sans numéro valide de l’acquéreur, l’exonération n’est pas applicable.' },
          { id: 'etat', label: 'État récapitulatif déposé', sansLui: 'l’opération n’est pas déclarée : l’exonération peut être refusée et des amendes s’appliquent.' },
        ],
        etapes: [
          { label: 'La facture peut être émise sans TVA', requiert: ['assujetti', 'transport', 'numero', 'etat'] },
          { label: 'L’acheteur autoliquide la TVA en Allemagne', requiert: ['assujetti', 'numero'] },
          { label: 'L’administration peut croiser les déclarations des deux pays', requiert: ['numero', 'etat'] },
        ],
        calcul: function (a, U) {
          var ok = a.assujetti && a.transport && a.numero && a.etat;
          return ok ? '<p class="v">Exonération valable : la facture porte la mention « Exonération de TVA, article 262 ter I du CGI ». TVA due par le vendeur : 0 €.</p>'
            : '<p class="r">Exonération remise en cause : le vendeur doit la TVA française sur la vente, soit ' + U.eur(50000 * 0.2) + ', qu’il n’a pas facturée à son client.</p>';
        },
        pourquoi: 'L’exonération chez le vendeur n’est que la moitié du mécanisme : elle n’est admise que si la TVA est due ailleurs, par un assujetti identifié, dans un autre État membre, et si l’opération est déclarée. Une condition manquante, et la TVA retombe sur le vendeur. [Établi]',
      },
      {
        id: 'destinations', type: 'curseurs', titre: 'Même vente, trois destinations',
        consigne: 'Faites varier la destination et le montant : comparez la TVA facturée, qui la déclare, les formalités et la preuve à conserver.',
        variables: [
          { id: 'd', label: 'Destination', valeurs: DEST, val: 1 },
          { id: 'ht', label: 'Montant HT', min: 1000, max: 200000, step: 1000, val: 50000, unite: '€' },
        ],
        calcul: function (v, U) {
          var l = [
            ['TVA française 20 % : ' + U.eur(v.ht * 0.2), 'le vendeur la collecte et la reverse', 'aucune', 'facture'],
            ['aucune (mention article 262 ter I du CGI)', 'l’acheteur allemand l’autoliquide : il déclare la TVA allemande et la déduit sur la même déclaration (net 0 € s’il a un droit à déduction complet)', 'aucune formalité douanière ; état récapitulatif (et EMEBI au-dessus des seuils)', 'transport vers l’autre État membre + numéro de TVA de l’acheteur'],
            ['aucune (exportation exonérée)', 'l’importateur suisse paie droits et TVA à l’importation en Suisse', 'déclaration d’exportation en douane', 'sortie de l’UE visée par la douane'],
          ][v.d];
          return '<table><tr><th>TVA sur la facture</th><td>' + l[0] + '</td></tr><tr><th>Qui déclare la TVA</th><td>' + l[1] + '</td></tr><tr><th>Formalités</th><td>' + l[2] + '</td></tr><tr><th>Preuve de l’exonération</th><td>' + l[3] + '</td></tr><tr><th>Montant TTC facturé</th><td class="n gros">' + U.eur(v.d === 0 ? v.ht * 1.2 : v.ht) + '</td></tr></table>';
        },
        pourquoi: 'La TVA est un impôt sur la consommation, perçu dans le pays de destination. En France, le vendeur la collecte. Vers un autre État membre, l’acheteur la déclare chez lui (autoliquidation). Hors UE, l’exportation est exonérée et le pays d’importation taxe. [Établi]',
      },
      {
        id: 'autoliq', type: 'ordre', titre: 'Le circuit d’une livraison intracommunautaire',
        consigne: 'Remettez dans l’ordre les étapes, du contrôle du client à la déclaration.',
        items: [
          { id: 'verif', texte: 'Le vendeur vérifie le numéro de TVA intracommunautaire de l’acheteur (VIES)', siMalPlace: 'facturer sans TVA avant d’avoir vérifié le numéro, c’est risquer une exonération refusée.' },
          { id: 'facture', texte: 'Il émet une facture HT avec les deux numéros de TVA et la mention d’exonération', siMalPlace: 'la facture doit porter le numéro vérifié : elle ne peut pas le précéder.' },
          { id: 'transport', texte: 'La marchandise est transportée vers l’autre État membre ; le vendeur conserve les preuves', siMalPlace: 'sans transport effectif vers un autre État membre, il n’y a pas de livraison intracommunautaire.' },
          { id: 'etat', texte: 'Le vendeur dépose l’état récapitulatif', siMalPlace: 'l’état récapitulatif déclare des opérations réalisées : il vient après la livraison.' },
          { id: 'autoliq', texte: 'L’acheteur déclare la TVA due dans son pays et la déduit sur la même déclaration', siMalPlace: 'l’acheteur autoliquide une acquisition qu’il a reçue : pas avant la livraison.' },
        ],
        pourquoi: 'Le vendeur sécurise l’exonération (numéro vérifié, facture, preuve du transport, déclaration). L’acheteur boucle le circuit en autoliquidant. Les deux déclarations se répondent, ce qui permet les contrôles croisés entre États. [Établi]',
      },
      {
        id: 'memoire', type: 'trous', titre: 'Intra-UE, de mémoire',
        consigne: 'Complétez sans regarder.',
        boites: [
          { titre: 'Les deux faces', contenu: ['Chez le vendeur : ', { r: ['LIC', 'livraison intracommunautaire'] }, ' exonérée ; chez l’acheteur : ', { r: ['AIC', 'acquisition intracommunautaire'] }, ' taxée par ', { r: ['autoliquidation'] }] },
          { titre: 'Mention sur la facture', contenu: ['« Exonération de TVA, article ', { r: ['262 ter I', '262 ter I du CGI', '262 ter'] }, ' du CGI »'] },
          { titre: 'Déclarations depuis 2022', contenu: ['Fiscale : l’état ', { r: ['récapitulatif', 'recapitulatif'] }, ' ; statistique : l’', { r: ['EMEBI'] }] },
          { titre: 'Export hors UE', contenu: ['Preuve de l’exonération : la ', { r: ['sortie de l’UE', "sortie de l'UE", 'sortie'] }, ' visée par la douane'] },
        ],
        pourquoi: 'Les échanges intra-UE remplacent la frontière douanière par un circuit fiscal : la TVA suit la marchandise grâce aux numéros d’identification et aux déclarations. [Établi]',
      },
    ],
  };
})();
