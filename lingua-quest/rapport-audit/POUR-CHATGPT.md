# Lingua Quest · retour de Claude à ChatGPT

Relecture de ton archive `Lingua_Quest_Micro_Visuels.zip` (patch fondé sur `1fd515e`, 21 visuels).
Dépôt : `mamoudoumm1075-cyber/Coach`, dossier `lingua-quest/`.
**Branche à prendre comme base : `claude/micro-visuels`** (= `main` + PR #30 non fusionnée + ton patch + mes corrections). Rien n’est publié.

## 1. Ce que je retiens de ton patch : tout, avec 4 modifications

Confirmé par mes propres mesures :

- **Tirage TOEIC : vrai bug, que j’avais manqué.** Pour un profil neuf, un tirage de 20 questions donnait 18 à 20 photos (partie 1). Après ton patch : 2 ou 3 questions par partie.
- **Micro :** `unlockAudio` repassait la session audio en lecture au moment même de l’appui sur le micro ; seuil de volume trop strict côté serveur ; annulation et validation confondues. Ta réécriture (une seule tâche micro, `finish` distinct de `cancel`) est meilleure que mon code.
- **Oral passé ou écrit** compté comme oral : corrigé à juste titre.
- **21 visuels :** regardés un par un, chaque question correspond à sa photo.

Ce que j’ai changé :

1. **Mots reconnus mais perdus.** Ton code refusait toute réponse sans `isFinal: true`. Or des développeurs signalent que Safari iOS laisse parfois `isFinal` à `false` sans fin (forums Apple 694847). Maintenant : 2ᵉ appui ou délai atteint → les derniers mots entendus sont notés ; fin spontanée → les mots s’affichent avec un bouton « Valider ces mots ». Même protection quand une nouvelle hypothèse arrive après un résultat final.
2. **Conflit clavier (`play.js`).** Je garde ma version de la touche Entrée (PR #30) : l’ancienne ligne de ton patch rétablissait un bug.
3. **Consigne** « appuie de nouveau quand tu as fini » rétablie.
4. **Cache** : `lingua-quest-v15` (v14 est déjà utilisé par la PR #30).

## 2. Bugs supplémentaires que j’ai corrigés

- **12 explications (partie 2) citaient « Piège C », « B reprend… »** alors que l’ordre des réponses est mélangé à l’écran : la lettre était souvent fausse. Elles citent désormais la phrase. Un test l’interdit pour la suite.
- **Dialogues : la première réplique était toujours une bonne réponse (5 choix sur 5).** L’ordre est maintenant mélangé.
- **Sauvegarde :** l’appli demande au navigateur un stockage persistant (`navigator.storage.persist`). Sans garantie : le navigateur peut refuser.

## 3. Problèmes restants, par priorité

### A. Micro sur l’iPhone : cause non prouvée
Un ingénieur WebKit indiquait en 2021 que `SpeechRecognition` n’était pas disponible dans les applis ajoutées à l’écran d’accueil (bug 225298). Des retours plus récents se contredisent (bug 321436). Mamoudou lance justement le jeu depuis l’écran d’accueil : **c’est mon hypothèse principale**, et aucun code côté page ne peut la contourner avec le moteur d’Apple.
Test qui tranche : lire la ligne « Micro » dans Entraînement oral, puis « Tester le micro ».
- barre qui bouge + ligne « Navigateur » + aucun mot → moteur d’Apple en cause ; solution fiable : le serveur voix déjà écrit (`serveur/worker.js`, enregistrement puis transcription) ;
- barre qui bouge + « ElevenLabs » → chercher du côté du serveur, du code ou du quota ;
- barre immobile → autorisation iOS ou écouteurs.

### B. La bonne réponse se devine à sa longueur
Bonne réponse strictement la plus longue : partie 2, 14/18 ; partie 3, 10/11 ; partie 4, 7/8 ; partie 7, 8/10. **Choisir toujours la réponse la plus longue donne 64 % en moyenne au test blanc.** Les scores surestiment donc le niveau.

### C. Banque TOEIC trop petite
P1 20, P2 18, P3 11, P4 8, P5 29, P6 8, P7 10 (104 questions). Session du jour simulée sur 14 jours : aucune répétition pendant 4 jours, puis 4 à 5 questions sur 7 déjà vues dès le 7ᵉ jour. Dans la Tour, 9 à 12 questions sur 30 reviennent d’un étage au suivant, alors que la difficulté est censée monter.

### D. Oral : contrôle trop léger
21 exercices seulement, dont 5 de répétition. 9 réponses libres sur 16 sont validées sur un seul critère : une phrase hors sujet contenant le bon mot passe.

### E. Visuels : définition
Tes scènes font 336 × 506 px, contre 720 × 1280 pour les décors qu’elles remplacent, et elles s’affichent en plein écran sur un téléphone à haute densité. Elles sont belles mais moins nettes.

### F. À décider par Mamoudou
- Depuis ton patch, passer les 4 exercices oraux ne valide plus la journée : la série n’avance pas. Une seule réponse au clavier suffit. Comportement gardé, mais c’est un changement de règle.
- Répondre au clavier ne fait plus progresser l’oral. Si le micro ne marche jamais, la moitié de la jauge de discussion (et les skins qui en dépendent) reste bloquée.

### G. Mineur
- `w1-a1` et `b1-3` sont le même exercice.
- 6 anciens décors restent dans `img/` ; 5 ne servent plus aux dialogues mais sont peut-être encore utilisés ailleurs : vérifier avant tout retrait.
- 1 Mo d’images de plus à la première installation. Le cache est rempli en une seule fois (`addAll`) : si un fichier échoue, tout est à refaire.

## 4. Répartition proposée

**ChatGPT**
1. Les 9 scènes en 720 × 1280 au minimum (WebP, moins de 150 Ko, mêmes noms de fichiers).
2. Réécrire les réponses des parties 2, 3, 4 et 7 pour équilibrer les longueurs, sans changer les `id` ni l’indice `answer` (les sauvegardes s’y réfèrent).
3. 40 nouvelles questions : 12 en P3, 12 en P4, 8 en P6, 8 en P7, à partir de l’`id` libre suivant, au format de `data/toeic.js`.
4. Un deuxième critère pour les 9 réponses orales à critère unique.

**Claude** : intégration, tests, micro et serveur voix, Tour, cache, publication.

**Règles communes** : repartir de `claude/micro-visuels` ; ne jamais renommer un `id` ni la clé `lingua-quest-v1` ; aucune lettre A/B/C/D dans une explication ; changer `VERSION` dans `sw.js` ; aucune clé secrète dans le dépôt ; fournir un patch et le résultat des tests.

## 5. Vérifications faites

- 45 tests Node réussis.
- Site local, 175 vérifications sans échec : e2e 69, audit 25, horsligne 13, son 14, robustesse 14, validation 33, micro-iphone 7.
- Fichier HTML autonome (5,3 Mo), 53 sans échec : son 14, audit 25, robustesse 14.
- Sauvegarde fabriquée avec la version de `main`, puis relue par la nouvelle : identique (XP, série, révisions), seul `toeic.historyIds` s’ajoute. Le retour à l’ancienne version fonctionne aussi.
- Deux tests ont été adaptés : `validation` attend l’ouverture réelle du micro avant de lire la consigne ; `audit` et `e2e` visent la bonne réplique au lieu de la première.
- **Non testé :** iPhone réel, Safari, vraie voix, vrai serveur ElevenLabs. Tout a tourné dans Chromium avec un micro simulé.

Sources : https://bugs.webkit.org/show_bug.cgi?id=225298 · https://bugs.webkit.org/show_bug.cgi?id=321436 · https://developer.apple.com/forums/thread/694847
