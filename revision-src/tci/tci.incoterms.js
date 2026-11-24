(function () {
  var REGLES = ['EXW', 'FCA', 'FAS', 'FOB', 'CFR', 'CIF', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'];
  var ETAPES = ['Chargement au départ', 'Pré-acheminement', 'Dédouanement export', 'Manutention / mise à bord au départ', 'Transport principal', 'Assurance transport', 'Dédouanement import (droits)', 'Post-acheminement', 'Déchargement au lieu convenu'];
  // Étapes payées par le vendeur (indices dans ETAPES) ; 'libre' = non obligatoire.
  var VENDEUR = {
    EXW: [], FCA: [0, 1, 2], FAS: [0, 1, 2], FOB: [0, 1, 2, 3], CFR: [0, 1, 2, 3, 4], CIF: [0, 1, 2, 3, 4, 5],
    CPT: [0, 1, 2, 3, 4], CIP: [0, 1, 2, 3, 4, 5], DAP: [0, 1, 2, 3, 4, 7], DPU: [0, 1, 2, 3, 4, 7, 8], DDP: [0, 1, 2, 3, 4, 6, 7],
  };
  var RISQUE = {
    EXW: [0, 'chez le vendeur, marchandise non chargée'], FCA: [1, 'remise au transporteur choisi par l’acheteur'], FAS: [3, 'le long du navire au port d’embarquement'],
    FOB: [3, 'à bord du navire au port d’embarquement'], CFR: [3, 'à bord du navire au port d’embarquement'], CIF: [3, 'à bord du navire au port d’embarquement'],
    CPT: [1, 'remise au premier transporteur'], CIP: [1, 'remise au premier transporteur'], DAP: [8, 'à destination, prête à être déchargée'], DPU: [8, 'à destination, une fois déchargée'], DDP: [8, 'à destination, prête à être déchargée, dédouanée à l’import'],
  };
  var MARITIMES = ['FAS', 'FOB', 'CFR', 'CIF'];

  window.CHAPITRE = {
    id: 'tci.incoterms', matiere: 'Techniques du commerce international', matiereId: 'tci',
    titre: 'Incoterms® 2020',
    idee: 'L’Incoterm fixe le point de livraison, donc le transfert des risques, et la répartition des frais, du dédouanement et des documents. Il ne règle ni la propriété ni le paiement.',
    activites: [
      {
        id: 'curseur', type: 'curseurs', titre: 'Faites glisser l’Incoterm : qui paie, qui porte le risque, quel prix annoncer',
        consigne: 'Un fabricant vend une machine dont le prix départ usine est fixé. Déplacez l’Incoterm et les coûts : la chaîne indique qui paie chaque étape (rose = vendeur, bleu = acheteur), le cadre doré marque le transfert du risque, et le prix à annoncer se recalcule.',
        variables: [
          { id: 'r', label: 'Incoterm', valeurs: REGLES, val: 3 },
          { id: 'exw', label: 'Prix départ usine (EXW)', min: 10000, max: 100000, step: 1000, val: 50000, unite: '€' },
          { id: 'pre', label: 'Chargement + pré-acheminement', min: 0, max: 3000, step: 100, val: 800, unite: '€' },
          { id: 'dex', label: 'Dédouanement export', min: 0, max: 1000, step: 50, val: 300, unite: '€' },
          { id: 'bord', label: 'Mise à bord / manutention départ', min: 0, max: 2000, step: 50, val: 600, unite: '€' },
          { id: 'fret', label: 'Transport principal (fret)', min: 0, max: 10000, step: 100, val: 2500, unite: '€' },
          { id: 'taux', label: 'Taux d’assurance', min: 0.1, max: 2, step: 0.1, val: 0.5, dec: 1, unite: '%' },
          { id: 'post', label: 'Post-acheminement', min: 0, max: 3000, step: 100, val: 700, unite: '€' },
          { id: 'dech', label: 'Déchargement à destination', min: 0, max: 1000, step: 50, val: 200, unite: '€' },
          { id: 'droits', label: 'Droits de douane import', min: 0, max: 10000, step: 100, val: 3000, unite: '€' },
        ],
        calcul: function (v, U) {
          var r = REGLES[v.r]; var vend = VENDEUR[r]; var risque = RISQUE[r];
          var t = v.taux / 100;
          var fob = v.exw + v.pre + v.dex + v.bord, cfr = fob + v.fret;
          var prix = { EXW: v.exw, FCA: v.exw + v.pre + v.dex, FAS: v.exw + v.pre + v.dex, FOB: fob, CFR: cfr, CIF: cfr / (1 - 1.1 * t), CPT: cfr, CIP: cfr / (1 - 1.1 * t), DAP: cfr + v.post, DPU: cfr + v.post + v.dech, DDP: cfr + v.post + v.droits }[r];
          var prime = (r === 'CIF' || r === 'CIP') ? prix - cfr : 0;
          var cases = ETAPES.map(function (e, i) {
            var qui = vend.indexOf(i) >= 0 ? 'vendeur' : 'acheteur';
            var note = i === 5 && (r !== 'CIF' && r !== 'CIP') ? (r[0] === 'D' ? ' (non obligatoire : le vendeur s’assure pour lui-même)' : ' (non obligatoire)') : '';
            return '<span class="' + qui + (i === risque[0] ? ' risque' : '') + '" title="' + e + '">' + e + '<br><strong>' + qui + '</strong>' + note + '</span>';
          }).join('');
          var html = '<p><span class="gros">' + r + '</span> · ' + (MARITIMES.indexOf(r) >= 0 ? 'maritime et fluvial uniquement' : 'tous modes de transport') + ' · famille ' + r[0] + '</p>' +
            '<div class="chaine-couts">' + cases + '</div>' +
            '<table><tr><th>Transfert du risque</th><td>' + risque[1] + '</td></tr>' +
            '<tr><th>Dédouanement export</th><td>' + (r === 'EXW' ? '<span class="a">acheteur</span>' : 'vendeur') + '</td></tr>' +
            '<tr><th>Dédouanement import</th><td>' + (r === 'DDP' ? '<span class="a">vendeur</span>' : 'acheteur') + '</td></tr>' +
            '<tr><th>Assurance obligatoire</th><td>' + (r === 'CIF' ? 'vendeur, clauses C minimum, 110 % : prime ' + U.eur(prime) : r === 'CIP' ? 'vendeur, clauses A minimum, 110 % : prime ' + U.eur(prime) : 'aucune') + '</td></tr>' +
            '<tr><th>Prix à annoncer</th><td class="n"><span class="gros">' + U.eur(prix) + '</span></td></tr></table>' +
            (r[0] === 'C' ? '<p class="small"><span class="a">Deux points critiques</span> : le vendeur paie jusqu’à destination, mais le risque est passé au départ.</p>' : '') +
            (r === 'DDP' ? '<p class="small">En DDP, le vendeur supporte aussi la TVA à l’import du pays de l’acheteur, qu’il ne peut pas toujours récupérer s’il n’y est pas établi. [Simplifié]</p>' : '');
          return { html: html, etat: { r: r, prix: prix } };
        },
        defis: [
          { texte: 'Le vendeur paie le fret jusqu’à destination mais ne porte plus le risque dès le départ.', test: function (v) { return REGLES[v.r][0] === 'C'; }, bravo: 'une règle C' },
          { texte: 'La seule règle où l’acheteur doit dédouaner à l’export.', test: function (v) { return REGLES[v.r] === 'EXW'; }, bravo: 'EXW' },
          { texte: 'La seule règle où le vendeur dédouane à l’import.', test: function (v) { return REGLES[v.r] === 'DDP'; }, bravo: 'DDP' },
          { texte: 'Une règle tous modes où le vendeur doit assurer en clauses A.', test: function (v) { return REGLES[v.r] === 'CIP'; }, bravo: 'CIP' },
          { texte: 'En CIF, montez le taux d’assurance à 2 % : la prime dépasse-t-elle 2 % du prix CFR ?', test: function (v) { return REGLES[v.r] === 'CIF' && v.taux >= 2; }, bravo: 'oui : base 110 % et prime calculée sur le CIF lui-même' },
        ],
        pourquoi: 'Le prix annoncé suit l’échelle EXW → FAS → FOB → CFR → CIF : chaque règle ajoute ce que le vendeur prend en charge. En C, le prix inclut le transport mais le risque reste au départ ; en D, les deux coïncident à l’arrivée. La prime CIF se calcule sur 110 % du prix CIF lui-même, d’où CIF = CFR ÷ (1 − 1,1 × taux). [Établi ; découpage des frais de terminal simplifié]',
      },
      {
        id: 'sinistres', type: 'chaine', titre: 'Un incident, trois Incoterms : qui perd ?',
        consigne: 'Déclenchez un incident et suivez qui supporte la perte.',
        evenements: [
          {
            id: 'naufrage', label: 'CIF Shanghai : le navire coule en haute mer, deux jours après le départ',
            etapes: ['En CIF, le risque est passé à l’acheteur dès la mise à bord au port d’embarquement.', 'La perte est donc pour l’acheteur, même si le vendeur a payé le fret jusqu’à Shanghai.', 'L’acheteur doit en principe payer le prix : l’Incoterm ne règle pas le paiement, le contrat oui.', 'Le vendeur avait l’obligation d’assurer (clauses C, 110 %) au profit de l’acheteur : le naufrage est couvert même en clauses C.', 'L’acheteur, porteur de la police ou du certificat d’assurance, est indemnisé par l’assureur.'],
            pourquoi: 'En CIF, le vendeur assure un risque qu’il ne porte pas : l’assurance est prise <strong>pour le compte de l’acheteur</strong>. C’est pourquoi le CIF impose une assurance alors que le CFR n’en impose pas. [Établi]',
            eviter: 'rien n’évite la perte physique ; en CFR, l’acheteur aurait dû s’assurer lui-même dès la mise à bord.',
          },
          {
            id: 'quai', label: 'FOB Le Havre : la grue lâche la caisse avant qu’elle soit à bord',
            etapes: ['En FOB, la livraison a lieu à bord du navire.', 'La caisse n’était pas encore à bord : le risque est toujours chez le vendeur.', 'Le vendeur doit livrer une marchandise conforme : il remplace ou répare à ses frais.', 'Il peut agir contre l’entreprise de manutention, et son assurance couvre l’écart si elle inclut ce trajet.'],
            pourquoi: 'Le point de livraison, et lui seul, fixe le transfert du risque. Quelques mètres séparent ici deux propriétaires du risque différents. [Établi]',
            eviter: 'une assurance du vendeur couvrant jusqu’à la mise à bord, ou un Incoterm F tous modes (FCA) si la marchandise est conteneurisée et remise au terminal.',
          },
          {
            id: 'conteneur', label: 'FOB utilisé pour un conteneur remis au terminal huit jours avant le départ',
            etapes: ['Le vendeur remet le conteneur au terminal : il n’a plus aucun contrôle dessus.', 'En FOB, le risque ne passe pourtant qu’à bord du navire, huit jours plus tard.', 'Un dommage au terminal reste à la charge du vendeur alors qu’il ne peut rien surveiller.', 'Avec FCA (terminal), le risque serait passé à l’acheteur dès la remise du conteneur.'],
            pourquoi: 'Les règles maritimes (FAS, FOB, CFR, CIF) sont pensées pour une marchandise chargée directement à bord. Pour le conteneur, la CCI recommande les règles tous modes (FCA, CPT, CIP). [Établi : recommandation de la CCI]',
            eviter: 'FCA terminal de départ au lieu de FOB.',
          },
        ],
      },
      {
        id: 'clause', type: 'casser', titre: 'Cassez la clause « FCA 12 rue des Docks, Le Havre, Incoterms® 2020 »',
        consigne: 'Retirez un morceau de la clause et regardez ce qui cesse d’être déterminé.',
        elements: [
          { id: 'regle', label: 'La règle : FCA', sansLui: 'on ne sait plus qui paie quoi ni où passe le risque.' },
          { id: 'lieu', label: 'Le lieu précis : 12 rue des Docks, Le Havre', sansLui: '« Le Havre » seul ne dit pas si la remise se fait chez le vendeur (chargement par lui) ou sur un terminal (pas de déchargement par lui).' },
          { id: 'edition', label: 'La mention « Incoterms® 2020 »', sansLui: 'on ignore quelle version s’applique (2010 et 2020 diffèrent, par exemple pour les clauses d’assurance du CIP).' },
        ],
        etapes: [
          { label: 'Répartition des frais', requiert: ['regle', 'edition'] },
          { label: 'Point exact de transfert du risque', requiert: ['regle', 'lieu'] },
          { label: 'Qui charge ou décharge le véhicule', requiert: ['regle', 'lieu'] },
          { label: 'Niveau d’assurance exigible', requiert: ['regle', 'edition'] },
          { label: 'Dédouanement export attribué', requiert: ['regle'] },
        ],
        pourquoi: 'Une règle sans lieu ne situe pas la livraison ; une règle sans édition renvoie à des textes différents. La CCI demande la formule complète : règle + lieu précis + « Incoterms® 2020 ». [Établi]',
      },
      {
        id: 'familles', type: 'trous', titre: 'Les 11 règles et leurs points de risque, de mémoire',
        consigne: 'Écrivez les sigles et les points de transfert sans regarder.',
        boites: [
          { titre: 'Famille E (départ)', contenu: [{ r: ['EXW'] }, ' : risque chez le vendeur, marchandise ', { r: ['non chargée', 'non chargee', 'pas chargée'] }] },
          { titre: 'Famille F (transport principal non payé)', contenu: [{ r: ['FCA'] }, ' (tous modes), ', { r: ['FAS'] }, ' (le long du navire), ', { r: ['FOB'] }, ' (à bord)'] },
          { titre: 'Famille C (transport principal payé)', contenu: ['Maritimes : ', { r: ['CFR'] }, ' et ', { r: ['CIF'] }, '. Tous modes : ', { r: ['CPT'] }, ' et ', { r: ['CIP'] }, '. Risque transféré au ', { r: ['départ', 'depart'] }] },
          { titre: 'Famille D (arrivée)', contenu: [{ r: ['DAP'] }, ' (prête à être déchargée), ', { r: ['DPU'] }, ' (déchargée), ', { r: ['DDP'] }, ' (dédouanée import)'] },
          { titre: 'Assurance obligatoire', contenu: ['CIF : clauses ', { r: ['C'] }, ' ; CIP : clauses ', { r: ['A'] }, ' ; à ', { r: ['110 %', '110%', '110'] }, ' du prix'] },
        ],
        pourquoi: 'Quatre familles, une logique : E et F, l’acheteur paie le transport principal ; C, le vendeur le paie mais le risque reste au départ ; D, le vendeur paie et porte le risque jusqu’à l’arrivée. [Établi]',
      },
    ],
  };
})();
