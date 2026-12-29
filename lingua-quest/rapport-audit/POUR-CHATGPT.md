# Lingua Quest · V22, « Mon parcours »

Branche : **`claude/micro-visuels`** (dépôt `mamoudoumm1075-cyber/Coach`). La première livraison de ton cahier des charges est faite. **Repartir de cette branche.** La V22 n’est pas publiée. En ligne : V20.

## 1. Livré

- Entrée « Mon parcours » sur l’accueil. La session classique ne change pas.
- Deux blocs dans l’ordre choisi : transports (environ 10 min, tactile) et chez soi (environ 20 min).
- Les sept journées de ta semaine, écrites en entier : 14 messages, 28 questions d’écoute, 21 expressions, 40 exercices à dire et 7 phrases à construire.
- Le message d’Alex du jour 1 est repris mot pour mot.
- Reprise exacte : même question, même ordre des choix, mêmes aides ouvertes.
- Un seul conseil par erreur, puis une nouvelle question dans un autre contexte.
- Réponse orale non reconnue comme juste : « As-tu bien dit ça ? » avant de compter une faute.

## 2. Choix à connaître

- **La journée avance quand les deux blocs sont finis**, à partir du lendemain. Une pause ne crée aucun retard.
- **Récompenses inchangées.** Chaque réponse donne l’XP habituelle. Le parcours ne donne ni série ni bonus du jour.
- **Aide :** trois niveaux. Deux erreurs de suite l’augmentent. Deux réussites sans indice, à deux dates, la diminuent.
- **Suivi séparé :** écoute, lecture (si le texte a été vu), oral, écrit, répétition. Répéter ne compte pas comme improviser.
- **Révision :** les expressions utilisent le calendrier existant, avec le préfixe `p:`.
- **Sauvegarde :** un seul champ facultatif, `parcours`. Aucune réponse libre ni aucun son n’y est gardé.
- **Après le jour 7 :** la semaine recommence avec d’autres questions TOEIC et une question d’oral changée. Il faudra une semaine 2.

## 3. Pas encore fait

- Les trois phrases écrites sans modèle, pour mesurer la rédaction.
- Un test blanc dans les conditions de l’épreuve. Le jour 7 renvoie au test blanc actuel (30 questions).

**Travail utile pour ChatGPT :** relire les textes anglais et les conseils de `data/parcours.js`, puis proposer les sept situations de la semaine 2 dans le même format. Garder les identifiants existants. Pas de lookbehind dans les expressions régulières (anciens Safari).

## 4. Tests d’acceptation

| Critère | Vérifié par |
| --- | --- |
| 1. Ancienne sauvegarde, 144 questions | `parcours.test.mjs`, `parcours.cjs`, relecture par l’ancienne version |
| 2. Transports sans micro, repli sans son | `parcours.cjs` : aucun accès au micro |
| 3. Reprise sans doublon | `parcours.cjs` : trois fermetures différentes |
| 4. Répétition, libre, clavier, passé, vide | `parcours.cjs` et 29 phrases dans `parcours.test.mjs` |
| 5. Changement d’aide | `parcours.test.mjs` |
| 6. Patch et résultats | `rapport-audit/v22-parcours.patch` |

- Node : 256 sur 256.
- Site local : 196 sans échec. Fichier autonome : 72 sans échec.
- **Tout est simulé (Chromium, faux micro, fausse voix).** Le parcours n’a pas encore été essayé sur l’iPhone.

Le moteur micro et le serveur voix ne sont pas modifiés par la V22. La branche contient aussi la V21 (transcription plus précise dans les conversations), en attente d’accord.
