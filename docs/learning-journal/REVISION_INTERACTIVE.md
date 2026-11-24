# Révision interactive (sans QCM)

Une page HTML autonome par chapitre : `revision/<matière>/<chapitre>.html`, plus `revision/<matière>/index.html`.
Publiée par GitHub Pages ; fonctionne hors ligne (service worker du site, ou page téléchargée), sans compte.

- Sources : `revision-src/moteur.js` et `moteur.css` (moteur commun), `revision-src/<matière>/<chapitre>.js` (contenu : `window.CHAPITRE`).
- Génération : `node scripts/revision.mjs` (inclus dans `npm run index`) ; contrôles : chaque chapitre du catalogue a sa page, formats connus, explication présente, liens et éléments cohérents. Écrit aussi `app/src/generated/revision.json` (liens depuis l'application).
- Formats : `ordre` (construire le processus ; ce qui casse pour chaque étape mal placée), `curseurs` (variables et sorties recalculées, défis vérifiés sur l'état), `chaine` (cause et effet pas à pas, prédiction libre, ce qui l'aurait évité), `schema` (relier les acteurs par type de flux, diagnostic sens inversé / mauvais flux / flux inexistant, schéma correct révélé avec légende), `casser` (retirer un élément et voir les étapes en panne), `trous` (rappel libre, insensible aux accents et à la casse).
- Chaque activité se termine par « Pourquoi le système se comporte ainsi » ; progression gardée dans le navigateur (`localStorage`).
- Tests : `tests/e2e/revision.spec.ts` joue chaque interaction de chaque page (erreur puis réussite), réseau coupé, bureau et mobile, glisser-déposer compris ; vérifie que chaque défi est atteignable et qu'aucun calcul ne produit de valeur invalide.
- Contenu : Techniques du commerce international (9 chapitres, 35 activités), d'après les fiches du cours.
