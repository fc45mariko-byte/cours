window.CHAPITRE = {
  id: 'tci.douane', matiere: 'Techniques du commerce international', matiereId: 'tci',
  titre: 'Douane',
  idee: 'La taxation d’une importation dépend de trois éléments : l’espèce tarifaire (ce qu’est la marchandise), l’origine (d’où elle vient) et la valeur en douane (combien elle vaut).',
  activites: [
    {
      id: 'calcul', type: 'curseurs', titre: 'Calculez ce que coûte le passage en douane',
      consigne: 'Une importation en France depuis un pays tiers. Faites varier les coûts, le taux de droit et l’origine : observez ce qui entre dans la valeur en douane, dans la base de TVA, et ce qui reste un coût définitif.',
      variables: [
        { id: 'prix', label: 'Prix facturé (FOB port d’origine)', min: 5000, max: 200000, step: 1000, val: 40000, unite: '€' },
        { id: 'fret', label: 'Fret jusqu’à l’entrée dans l’UE', min: 0, max: 15000, step: 100, val: 3000, unite: '€' },
        { id: 'ass', label: 'Assurance jusqu’à l’entrée dans l’UE', min: 0, max: 2000, step: 50, val: 200, unite: '€' },
        { id: 'apres', label: 'Transport après l’entrée (jusqu’au premier lieu de destination)', min: 0, max: 5000, step: 100, val: 900, unite: '€' },
        { id: 'taux', label: 'Taux du droit de douane (TARIC)', min: 0, max: 20, step: 0.5, val: 6.5, dec: 1, unite: '%' },
        { id: 'pref', label: 'Origine préférentielle prouvée (droit nul)', bascule: true, val: false },
      ],
      calcul: function (v, U) {
        var vd = v.prix + v.fret + v.ass, taux = v.pref ? 0 : v.taux / 100, droits = vd * taux, base = vd + droits + v.apres, tva = base * 0.2;
        return { html: '<table><tr><th>Valeur en douane</th><td>prix + fret + assurance jusqu’à l’entrée dans l’UE (pas le transport après l’entrée)</td><td class="n">' + U.eur(vd) + '</td></tr>' +
          '<tr><th>Droits de douane</th><td>' + U.eur(vd) + ' × ' + U.pct(taux) + (v.pref ? ' (préférence tarifaire)' : '') + '</td><td class="n">' + U.eur(droits) + '</td></tr>' +
          '<tr><th>Base de TVA</th><td>valeur en douane + droits + transport jusqu’au premier lieu de destination</td><td class="n">' + U.eur(base) + '</td></tr>' +
          '<tr><th>TVA import (20 %)</th><td>autoliquidée sur la déclaration de TVA, puis déduite</td><td class="n">' + U.eur(tva) + '</td></tr>' +
          '<tr><th>Coût fiscal définitif</th><td>les droits seulement : la TVA est récupérable</td><td class="n gros">' + U.eur(droits) + '</td></tr></table>', etat: { droits: droits } };
      },
      defis: [
        { texte: 'Faites dépasser de plus de 2 000 € la base de TVA par rapport à « valeur en douane + droits ».', test: function (v) { return v.apres > 2000; }, bravo: 'seul le transport après l’entrée creuse cet écart' },
        { texte: 'Annulez les droits sans toucher au taux.', test: function (v) { return v.pref; }, bravo: 'l’origine préférentielle' },
      ],
      pourquoi: 'La valeur en douane s’arrête à la frontière de l’UE : ce qui est payé après n’entre pas dans les droits. La TVA, elle, se calcule sur tout ce qui est payé jusqu’au premier lieu de destination, droits compris. Pour une entreprise, seuls les droits sont un coût définitif, car la TVA import est autoliquidée et déduite. [Établi]',
    },
    {
      id: 'elements', type: 'casser', titre: 'Retirez un des trois éléments de taxation',
      consigne: 'Décochez un élément : quelles opérations du service des douanes deviennent impossibles ?',
      elements: [
        { id: 'espece', label: 'Espèce tarifaire (code SH / NC / TARIC)', sansLui: 'sans classement, aucun taux de droit, aucune mesure (quota, antidumping, licence) ne peut être déterminé.' },
        { id: 'origine', label: 'Origine (préférentielle ou non)', sansLui: 'impossible d’appliquer une préférence tarifaire ou une mesure visant un pays (antidumping, embargo).' },
        { id: 'valeur', label: 'Valeur en douane', sansLui: 'le taux est connu mais il ne s’applique à rien : pas de montant de droits ni de base de TVA.' },
      ],
      etapes: [
        { label: 'Trouver le taux du droit applicable', requiert: ['espece'] },
        { label: 'Appliquer un droit réduit ou nul d’accord commercial', requiert: ['espece', 'origine'] },
        { label: 'Appliquer une mesure antidumping visant un pays', requiert: ['espece', 'origine'] },
        { label: 'Calculer le montant des droits', requiert: ['espece', 'origine', 'valeur'] },
        { label: 'Calculer la TVA import', requiert: ['espece', 'origine', 'valeur'] },
      ],
      pourquoi: 'Les droits = valeur × taux ; le taux dépend de l’espèce et peut être modifié par l’origine. Les trois éléments sont donc indissociables : une erreur sur l’un fausse toute la liquidation. [Établi]',
    },
    {
      id: 'incidents', type: 'chaine', titre: 'Trois erreurs douanières',
      consigne: 'Déclenchez une erreur et suivez la chaîne des conséquences.',
      evenements: [
        {
          id: 'classement', label: 'Un contrôle révèle que la marchandise était déclarée sous un code à 2 % au lieu de 8 %',
          etapes: ['La douane peut contrôler a posteriori les déclarations déjà acceptées.', 'Elle reclasse la marchandise et recalcule les droits sur toutes les importations concernées.', 'L’importateur paie la différence de droits, éventuellement avec intérêts et sanctions.', 'Ce surcoût n’avait pas été intégré dans les prix de vente : la marge disparaît après coup.'],
          pourquoi: 'Le déclarant est responsable de l’espèce déclarée. Le classement tarifaire est technique : une erreur peut coûter cher longtemps après l’importation. [Établi ; sanctions selon les cas]',
          eviter: 'demander un renseignement tarifaire contraignant (RTC) en cas de doute : il engage l’administration.',
        },
        {
          id: 'eur1', label: 'Des produits fabriqués dans un pays ayant un accord avec l’UE arrivent sans preuve d’origine préférentielle',
          etapes: ['L’accord prévoit un droit réduit ou nul pour les produits originaires.', 'Sans preuve d’origine (EUR.1 ou déclaration d’origine selon l’accord), la douane ne peut pas accorder la préférence.', 'Le droit plein s’applique.', 'L’importateur paie un droit qu’il aurait pu éviter (un remboursement ultérieur est parfois possible avec une preuve produite après coup).'],
          pourquoi: 'La préférence n’est pas automatique : il faut à la fois respecter les règles d’origine de l’accord <strong>et</strong> le prouver. [Établi]',
          eviter: 'exiger la preuve d’origine dans le contrat d’achat et vérifier les règles d’origine de l’accord.',
        },
        {
          id: 'perfectionnement', label: 'Une entreprise importe des tissus pour fabriquer des vestes entièrement réexportées, sans régime particulier',
          etapes: ['Les tissus sont mis en libre pratique : droits payés à l’entrée.', 'Les vestes partent hors de l’UE : la marchandise n’est pas consommée dans l’UE.', 'Les droits payés sur les tissus restent un coût qui alourdit le prix à l’export.', 'Sous le régime du perfectionnement actif, les tissus auraient été importés en suspension de droits.'],
          pourquoi: 'Les régimes particuliers (perfectionnement, entrepôt, transit, admission temporaire) suspendent les droits quand la marchandise ne fait que passer ou être transformée avant de repartir. [Établi]',
          eviter: 'demander une autorisation de perfectionnement actif.',
        },
      ],
    },
    {
      id: 'memoire', type: 'trous', titre: 'La douane, de mémoire',
      consigne: 'Complétez sans regarder.',
      boites: [
        { titre: 'Nomenclatures', contenu: ['SH : ', { r: ['6'], aide: 'Nombre de chiffres du SH' }, ' chiffres ; NC : ', { r: ['8'], aide: 'Nombre de chiffres de la NC' }, ' chiffres ; TARIC : ', { r: ['10'], aide: 'Nombre de chiffres du TARIC' }, ' chiffres'] },
        { titre: 'Les 3 éléments de taxation', contenu: [{ r: ['espèce', 'espece', 'espèce tarifaire'] }, ', ', { r: ['origine'] }, ', ', { r: ['valeur', 'valeur en douane'] }] },
        { titre: 'Origine non préférentielle', contenu: ['Pays de la dernière transformation ', { r: ['substantielle'] }] },
        { titre: 'Opérateur', contenu: ['Identifiant de l’opérateur dans l’UE : numéro ', { r: ['EORI'] }, ' ; statut de confiance : ', { r: ['OEA', 'opérateur économique agréé', 'operateur economique agree'] }] },
        { titre: 'Régimes', contenu: ['Importer pour transformer puis réexporter : perfectionnement ', { r: ['actif'] }, ' ; exporter pour réparer puis réimporter : perfectionnement ', { r: ['passif'] }] },
      ],
      pourquoi: 'Classer (espèce), localiser (origine), chiffrer (valeur) : la douane applique toujours ces trois opérations, puis le régime choisi décide si les droits sont payés, suspendus ou limités. [Établi]',
    },
  ],
};
