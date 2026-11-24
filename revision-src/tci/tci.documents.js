window.CHAPITRE = {
  id: 'tci.documents', matiere: 'Techniques du commerce international', matiereId: 'tci',
  titre: 'Documents du commerce international',
  idee: 'Seul le connaissement négociable représente la marchandise ; tous les documents doivent être cohérents entre eux et avec le crédit documentaire.',
  activites: [
    {
      id: 'vie-bl', type: 'ordre', titre: 'La vie d’un connaissement à ordre',
      consigne: 'Remettez dans l’ordre le parcours d’un connaissement dans une vente payée contre documents. Glissez les cartes (poignée ⠿) ou utilisez les flèches.',
      items: [
        { id: 'bord', texte: 'La marchandise est chargée à bord du navire', siMalPlace: 'un connaissement émis avant chargement ne peut pas porter la mention « à bord » : les banques le refusent en principe.' },
        { id: 'emis', texte: 'Le transporteur émet le connaissement « embarqué » en trois originaux', siMalPlace: 'sans connaissement émis, le vendeur n’a aucun titre à faire circuler.' },
        { id: 'endos', texte: 'Le vendeur endosse le connaissement et remet le jeu complet à sa banque', siMalPlace: 'si un original reste chez le vendeur, quelqu’un peut retirer la marchandise sans payer : la banque exige le jeu complet.' },
        { id: 'trans', texte: 'Les banques acheminent les documents jusqu’au pays de l’acheteur', siMalPlace: 'l’acheteur ne peut pas recevoir des documents qui ne sont pas encore arrivés dans sa banque.' },
        { id: 'paye', texte: 'L’acheteur paie (ou accepte) et reçoit le connaissement', siMalPlace: 'si l’acheteur reçoit le connaissement avant de payer, il contrôle la marchandise sans avoir payé : la garantie disparaît.' },
        { id: 'retire', texte: 'L’acheteur présente un original au transporteur et retire la marchandise', siMalPlace: 'sans original, le transporteur ne livre pas : il engagerait sa responsabilité envers le porteur légitime.' },
        { id: 'annule', texte: 'Les autres originaux perdent leur valeur', siMalPlace: 'les originaux ne s’annulent qu’après une livraison contre l’un d’eux.' },
      ],
      pourquoi: 'Le connaissement à ordre est un <strong>titre représentatif</strong> : qui le détient contrôle la marchandise. Toute la sécurité du paiement contre documents repose sur un ordre strict : la marchandise est à bord, le titre circule par les banques, et il n’est remis à l’acheteur qu’en échange du paiement. [Établi]',
    },
    {
      id: 'bl', type: 'casser', titre: 'Changez les caractéristiques du connaissement',
      consigne: 'Décochez une caractéristique du connaissement et voyez ce qui ne fonctionne plus pour le vendeur, la banque et l’acheteur.',
      elements: [
        { id: 'ordre', label: 'Établi « à ordre » (négociable)', sansLui: 'devenu nominatif, il ne se transmet plus par endossement : la banque ne peut plus le tenir en garantie ni le remettre contre paiement.' },
        { id: 'net', label: 'Net (aucune réserve du transporteur)', sansLui: 'un connaissement clausé (« emballage endommagé »…) est refusé en crédit documentaire (UCP 600, art. 27).' },
        { id: 'bord', label: 'Mention « embarqué » (shipped on board)', sansLui: 'un simple « reçu pour embarquement » ne prouve pas le chargement : refusé en principe par les banques.' },
        { id: 'jeu', label: 'Jeu complet d’originaux remis à la banque', sansLui: 'un original manquant permet à un tiers de retirer la marchandise sans payer.' },
      ],
      etapes: [
        { label: 'La banque accepte le document en crédit documentaire', requiert: ['net', 'bord', 'jeu'] },
        { label: 'Le titre se transmet par endossement', requiert: ['ordre'] },
        { label: 'La marchandise peut être revendue pendant le voyage', requiert: ['ordre', 'jeu'] },
        { label: 'L’acheteur n’obtient la marchandise qu’après paiement', requiert: ['ordre', 'jeu'] },
        { label: 'Le chargement à bord est prouvé', requiert: ['bord'] },
      ],
      pourquoi: 'Les trois fonctions du connaissement (reçu, preuve du contrat, titre) ne valent garantie que si le document est négociable, net, « à bord » et remis en jeu complet. Retirer une seule caractéristique fait tomber la garantie bancaire. [Établi]',
    },
    {
      id: 'ecarts', type: 'chaine', titre: 'Une incohérence entre documents',
      consigne: 'Déclenchez une anomalie et suivez ce qu’elle provoque dans un paiement par crédit documentaire.',
      evenements: [
        {
          id: 'poids', label: 'Le poids de la facture diffère de celui du connaissement',
          etapes: ['La banque examine les documents « en apparence » : elle compare chaque mention.', 'Elle relève une irrégularité (réserve).', 'Elle n’est plus tenue de payer : l’engagement bancaire ne joue que contre documents conformes.', 'Le vendeur dépend désormais de l’accord de l’acheteur pour lever la réserve : il est revenu à une situation proche de la remise documentaire.'],
          pourquoi: 'En crédit documentaire, la banque paie des <strong>documents</strong>, pas des marchandises. Une incohérence, même mineure, lui permet de refuser. [Établi : UCP 600]',
          eviter: 'une liste de contrôle croisant facture, liste de colisage, connaissement et crédit avant présentation.',
        },
        {
          id: 'tard', label: 'Les documents sont présentés 25 jours après l’expédition',
          etapes: ['Sauf autre délai fixé par le crédit, la présentation doit intervenir au plus tard 21 jours civils après l’expédition et avant la date de validité.', 'À 25 jours, la présentation est tardive.', 'La banque relève une irrégularité et peut refuser de payer.', 'Le vendeur doit obtenir l’accord de l’acheteur.'],
          pourquoi: 'Le délai de 21 jours protège l’acheteur : il doit recevoir les documents à temps pour retirer la marchandise à l’arrivée. [Établi : UCP 600, art. 14]',
          eviter: 'préparer les documents avant le départ et suivre les dates (expédition, présentation, validité).',
        },
        {
          id: 'lta', label: 'L’acheteur ne paie pas, mais la marchandise voyageait sous LTA à son nom',
          etapes: ['La LTA n’est pas un titre négociable : elle prouve le contrat et la prise en charge.', 'La compagnie aérienne livre au destinataire désigné sur la LTA, sans original à présenter.', 'L’acheteur retire la marchandise sans avoir payé.', 'Le vendeur n’a plus de garantie sur la marchandise.'],
          pourquoi: 'Seul le connaissement négociable donne le contrôle de la marchandise. Avec une LTA, une CMR ou un sea waybill, il faut sécuriser autrement : désigner la banque comme destinataire (avec son accord) ou utiliser un crédit documentaire. [Établi]',
          eviter: 'faire figurer la banque comme destinataire sur la LTA, avec son accord préalable.',
        },
      ],
    },
    {
      id: 'memoire', type: 'trous', titre: 'Les documents, de mémoire',
      consigne: 'Complétez sans regarder.',
      boites: [
        { titre: 'Les 3 fonctions du connaissement', contenu: [{ r: ['reçu', 'recu', 'reçu de la marchandise'] }, ' de la marchandise ; preuve du ', { r: ['contrat de transport', 'contrat'] }, ' ; titre ', { r: ['représentatif', 'representatif'] }, ' de la marchandise'] },
        { titre: 'Formes', contenu: [{ r: ['nominatif'] }, ' (personne désignée), ', { r: ['à ordre', 'a ordre'] }, ' (endossement), ', { r: ['au porteur'] }, ' (simple remise)'] },
        { titre: 'Documents non négociables', contenu: ['Air : ', { r: ['LTA'] }, ' ; route : ', { r: ['CMR'] }, ' ; mer : ', { r: ['sea waybill', 'seawaybill'] }] },
        { titre: 'Origine', contenu: ['Préférentielle : certificat ', { r: ['EUR.1', 'EUR1', 'EUR 1'] }, ' ; non préférentielle : certificat délivré par la ', { r: ['CCI', 'chambre de commerce'] }] },
      ],
      pourquoi: 'Un document de transport n’a pas le même pouvoir selon sa forme : seul le titre négociable permet de bloquer ou de vendre la marchandise pendant le voyage, ce qui en fait la pièce maîtresse du paiement contre documents. [Établi]',
    },
  ],
};
