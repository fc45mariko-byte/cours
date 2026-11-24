(function () {
  var TECH = ['Paiement d’avance', 'Crédit documentaire confirmé', 'Crédit documentaire irrévocable (non confirmé)', 'Remise documentaire D/P', 'Remise documentaire D/A', 'Compte ouvert (virement après livraison)'];
  var EVTS = ['Aucun incident', 'L’acheteur refuse de payer', 'L’acheteur devient insolvable', 'La banque émettrice fait défaut', 'Le pays de l’acheteur bloque les transferts'];
  // Résultat pour le vendeur : [payé ?, qui paie / ce qui reste, contrôle de la marchandise]
  function issue(t, e, conformes) {
    if (e === 0) return ['oui', ['avant l’expédition', 'par la banque confirmante', 'par la banque émettrice', 'par l’acheteur, contre les documents', 'à l’échéance de la traite acceptée', 'après la livraison'][t], ''];
    if (t === 0) return ['oui', 'déjà encaissé avant l’expédition', ''];
    if ((t === 1 || t === 2) && !conformes) return ['non garanti', 'documents non conformes : les banques ne sont plus engagées, le vendeur dépend de l’acheteur', 'la banque garde les documents tant que l’acheteur n’a pas accepté les réserves'];
    if (t === 1) return ['oui', e === 3 || e === 4 ? 'la banque confirmante paie : elle couvre la banque émettrice et le risque pays' : 'les banques paient contre documents conformes, quoi que fasse l’acheteur', ''];
    if (t === 2) return e === 3 || e === 4 ? ['non', 'seule la banque émettrice était engagée : défaut ou blocage, le vendeur n’est pas payé', 'marchandise expédiée'] : ['oui', 'la banque émettrice s’est engagée à payer contre documents conformes', ''];
    if (t === 3 && e === 4) return ['non', 'l’acheteur a payé en monnaie locale et reçu les documents, mais les fonds ne peuvent pas sortir du pays', 'marchandise retirée par l’acheteur'];
    if (t === 3) return e === 3 ? ['non', 'aucune banque ne s’engage ; les documents sont bloqués dans le circuit bancaire', 'le vendeur garde le contrôle via le connaissement'] : ['non', 'aucune banque ne s’engage à payer', 'le vendeur garde le contrôle (connaissement non remis) mais doit revendre ou rapatrier la marchandise, à ses frais'];
    if (t === 4) return e === 1 ? ['non', 'l’acheteur refuse d’accepter la traite : documents non remis', 'le vendeur garde le contrôle, marchandise à revendre ou rapatrier'] : ['non', e === 2 ? 'l’acheteur a accepté la traite et retiré la marchandise, puis ne paie pas à l’échéance' : 'aucune banque ne s’engage', 'marchandise perdue pour le vendeur : l’acheteur a les documents ; il reste une traite acceptée (titre de créance)'];
    return ['non', 'aucune garantie : créance ordinaire sur l’acheteur', 'marchandise déjà livrée'];
  }
  window.CHAPITRE = {
    id: 'tci.paiement', matiere: 'Techniques du commerce international', matiereId: 'tci',
    titre: 'Paiements internationaux',
    idee: 'La technique de paiement arbitre entre la sécurité du vendeur, le coût et l’attente de l’acheteur ; seul le crédit documentaire engage une banque à payer contre documents conformes.',
    activites: [
      {
        id: 'credoc-ordre', type: 'ordre', titre: 'Construisez le déroulement d’un crédit documentaire',
        consigne: 'Remettez les étapes dans l’ordre. Quand une étape est mal placée, la vérification montre ce qui casse dans le circuit.',
        items: [
          { id: 'contrat', texte: 'Le contrat de vente prévoit un paiement par crédit documentaire', siMalPlace: 'sans clause au contrat, l’acheteur n’a aucune obligation d’ouvrir un crédit.' },
          { id: 'demande', texte: 'L’acheteur (donneur d’ordre) demande à sa banque d’ouvrir le crédit', siMalPlace: 'la banque émettrice n’agit que sur instruction de son client : rien ne peut être émis avant sa demande.' },
          { id: 'emission', texte: 'La banque émettrice émet le crédit et s’engage à payer contre documents conformes', siMalPlace: 'tant que le crédit n’est pas émis, aucune banque n’est engagée.' },
          { id: 'notif', texte: 'La banque notificatrice (ou confirmante) informe le vendeur ; la confirmante ajoute son engagement', siMalPlace: 'le vendeur ne peut pas vérifier les conditions du crédit ni compter dessus avant d’être notifié.' },
          { id: 'expedition', texte: 'Le vendeur (bénéficiaire) expédie et rassemble les documents exigés', siMalPlace: 'expédier avant d’avoir reçu et vérifié le crédit, c’est expédier sans engagement bancaire : un compte ouvert de fait.' },
          { id: 'presentation', texte: 'Le vendeur présente les documents dans les délais (21 jours au plus après l’expédition, avant la validité)', siMalPlace: 'on ne peut présenter que des documents qui existent, c’est-à-dire après l’expédition.' },
          { id: 'examen', texte: 'La banque examine les documents (5 jours ouvrés au plus) et paie s’ils sont conformes', siMalPlace: 'payer avant l’examen ferait disparaître la garantie de conformité pour l’acheteur.' },
          { id: 'remb', texte: 'La banque émettrice rembourse la banque qui a payé, débite l’acheteur et lui remet les documents', siMalPlace: 'si l’acheteur reçoit les documents avant ce stade, il peut retirer la marchandise sans que le circuit de paiement soit bouclé.' },
          { id: 'retrait', texte: 'L’acheteur retire la marchandise avec le connaissement', siMalPlace: 'sans les documents, le transporteur ne livre pas.' },
        ],
        pourquoi: 'Le crédit documentaire substitue l’engagement d’une banque à celui de l’acheteur, mais seulement contre des <strong>documents conformes</strong>. Chaque étape suppose la précédente : instruction → engagement → expédition → documents → examen → paiement → remise des documents. [Établi : UCP 600]',
      },
      {
        id: 'credoc-schema', type: 'schema', titre: 'Reliez les acteurs d’un crédit documentaire confirmé',
        consigne: 'Tracez les instructions et engagements, les documents, la marchandise et l’argent entre les cinq acteurs. Vérifiez, puis révélez le schéma pour comparer.',
        types: [{ id: 'i', label: 'Instruction / engagement', couleur: '#8e3b5f' }, { id: 'm', label: 'Marchandise', couleur: '#2f7a55' }, { id: 'd', label: 'Documents', couleur: '#3f6fa8' }, { id: 'a', label: 'Argent', couleur: '#b58a33' }],
        hauteur: 480,
        noeuds: [
          { id: 'ac', label: 'Acheteur\n(donneur d’ordre)', x: 105, y: 70 }, { id: 'v', label: 'Vendeur\n(bénéficiaire)', x: 495, y: 70 },
          { id: 't', label: 'Transporteur', x: 300, y: 200 },
          { id: 'be', label: 'Banque\némettrice', x: 105, y: 410 }, { id: 'bc', label: 'Banque\nconfirmante', x: 495, y: 410 },
        ],
        liens: [
          { de: 'ac', a: 'be', type: 'i', label: 'demande d’ouverture', si: 'Aucun crédit n’est émis.' },
          { de: 'be', a: 'bc', type: 'i', label: 'crédit + demande de confirmation', si: 'La banque du pays du vendeur n’est pas informée.' },
          { de: 'bc', a: 'v', type: 'i', label: 'notification + confirmation', si: 'Le vendeur expédie sans savoir s’il est couvert.' },
          { de: 'v', a: 't', type: 'm', label: 'expédition', si: 'Pas d’expédition, pas de documents de transport.' },
          { de: 't', a: 'ac', type: 'm', label: 'livraison contre B/L', si: 'La marchandise n’arrive pas.' },
          { de: 't', a: 'v', type: 'd', label: 'connaissement', si: 'Le vendeur n’a rien à présenter.' },
          { de: 'v', a: 'bc', type: 'd', label: 'présentation', si: 'Le vendeur n’est jamais payé.' },
          { de: 'bc', a: 'be', type: 'd', label: 'documents', si: 'La banque émettrice ne peut ni rembourser ni remettre les documents.' },
          { de: 'be', a: 'ac', type: 'd', label: 'remise des documents', si: 'L’acheteur ne peut pas retirer la marchandise.' },
          { de: 'bc', a: 'v', type: 'a', label: 'paiement', si: 'Le vendeur n’est pas payé.' },
          { de: 'be', a: 'bc', type: 'a', label: 'remboursement', si: 'La confirmante supporte seule le paiement.' },
          { de: 'ac', a: 'be', type: 'a', label: 'débit du compte', si: 'La banque émettrice finance l’opération à la place de son client.' },
        ],
        pourquoi: 'Deux circuits se croisent : les <strong>engagements</strong> descendent de l’acheteur vers le vendeur, les <strong>documents</strong> remontent du vendeur vers l’acheteur, et l’argent suit les documents en sens inverse. La confirmante paie le vendeur dans son propre pays, ce qui le protège contre la banque émettrice et le risque pays. [Établi]',
      },
      {
        id: 'securite', type: 'curseurs', titre: 'Changez la technique de paiement, déclenchez un incident',
        consigne: 'Choisissez une technique, puis un incident : le tableau montre si le vendeur est payé, par qui, et qui contrôle la marchandise.',
        variables: [
          { id: 't', label: 'Technique de paiement', valeurs: TECH, val: 3 },
          { id: 'e', label: 'Incident', valeurs: EVTS, val: 1 },
          { id: 'c', label: 'Documents conformes', bascule: true, val: true },
        ],
        calcul: function (v) {
          var r = issue(v.t, v.e, v.c);
          var cl = r[0] === 'oui' ? 'v' : r[0] === 'non' ? 'r' : 'a';
          var rang = ['très élevée', 'très élevée', 'élevée', 'moyenne', 'faible', 'très faible'][v.t];
          return { html: '<p>Vendeur payé : <span class="gros ' + cl + '">' + r[0] + '</span></p><table><tr><th>Ce qui se passe</th><td>' + r[1] + '</td></tr>' + (r[2] ? '<tr><th>Marchandise</th><td>' + r[2] + '</td></tr>' : '') + '<tr><th>Sécurité de la technique</th><td>' + rang + '</td></tr><tr><th>Engagement bancaire</th><td>' + (v.t === 1 ? 'émettrice + confirmante' : v.t === 2 ? 'émettrice' : 'aucun') + '</td></tr></table>', etat: r };
        },
        defis: [
          { texte: 'Un incident où le crédit confirmé protège mais pas le crédit non confirmé.', test: function (v) { return v.t === 1 && (v.e === 3 || v.e === 4) && v.c; }, bravo: 'défaut de la banque émettrice ou risque pays' },
          { texte: 'Une situation où le vendeur perd à la fois le paiement et la marchandise.', test: function (v, r) { return r[0] === 'non' && /perdue|livrée|retirée/.test(r[2]); }, bravo: 'D/A ou compte ouvert' },
          { texte: 'Un crédit documentaire qui ne protège plus le vendeur.', test: function (v) { return (v.t === 1 || v.t === 2) && !v.c && v.e > 0; }, bravo: 'documents non conformes' },
        ],
        pourquoi: 'La sécurité dépend de <strong>qui s’engage</strong> à payer. En remise documentaire, aucune banque ne s’engage : le vendeur garde au mieux le contrôle de la marchandise. Le crédit irrévocable ajoute l’engagement de la banque émettrice, le crédit confirmé celui d’une banque du pays du vendeur, à condition que les documents soient conformes. [Établi]',
      },
      {
        id: 'memoire', type: 'trous', titre: 'Vocabulaire du paiement international',
        consigne: 'Complétez de mémoire.',
        boites: [
          { titre: 'Rôles dans le crédit', contenu: ['Acheteur = ', { r: ['donneur d’ordre', "donneur d'ordre", 'donneur d ordre'] }, ' ; vendeur = ', { r: ['bénéficiaire', 'beneficiaire'] }] },
          { titre: 'Banques', contenu: ['La banque ', { r: ['notificatrice'] }, ' transmet sans s’engager ; la banque ', { r: ['confirmante'] }, ' ajoute son engagement'] },
          { titre: 'Remise documentaire', contenu: ['D/P : documents contre ', { r: ['paiement'] }, ' ; D/A : documents contre ', { r: ['acceptation', 'acceptation de traite'] }, ' ; règles ', { r: ['URC 522', 'URC522'] }] },
          { titre: 'Délais du crédit', contenu: ['Présentation : ', { r: ['21'] }, ' jours au plus après expédition ; examen : ', { r: ['5'] }, ' jours ouvrés ; règles ', { r: ['UCP 600', 'RUU 600', 'UCP600'] }] },
        ],
        pourquoi: 'Ces termes désignent des engagements différents : confondre notificatrice et confirmante, ou D/P et D/A, revient à se tromper sur le risque que porte le vendeur. [Établi]',
      },
    ],
  };
})();
