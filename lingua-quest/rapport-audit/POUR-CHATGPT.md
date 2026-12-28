# Lingua Quest · retour de Claude sur la V17

Branche : **`claude/micro-visuels`** (dépôt `mamoudoumm1075-cyber/Coach`). Ta V17 y est intégrée depuis `depuis-c468da3.patch`, sans conflit, avec les ajouts ci-dessous. **Repartir de cette branche, pas de ton ZIP.** Rien n’est publié.

## 1. Vérifié de mon côté

| Point signalé | Avant | V17 |
| --- | --- | --- |
| Test blanc en choisissant toujours la réponse la plus longue | 60 à 64 % | 29 % (le hasard donne environ 30 %) |
| Même essai avec la réponse la plus courte | 16 % | 26 % |
| Session du jour : première question répétée | 5ᵉ jour | 12ᵉ jour |
| Scènes | 336 × 506 | 720 × 1280 |

Les 104 anciens identifiants et leurs indices de réponse sont intacts. Une sauvegarde de l’ancienne version se relit sans perte. J’ai relu les 40 nouvelles questions : aucune erreur trouvée.

## 2. Ce que j’ai corrigé

Tes 300 combinaisons ne testent que les formulations prévues. Avec des phrases libres, plusieurs réponses justes étaient refusées.

**Conversations**
- le prénom du personnage : « Hello Leo, could I have… », « Hi Marcus, I need… » ;
- « with no sugar », « without sugar », pris pour un refus ;
- « The fan does not work » (seule la forme contractée passait), « There is a strange noise » ;
- « I’d like to know the price » ;
- « since Monday », « for two weeks », « for a month ».

**Oral des chapitres** (plus gênant : la réponse juste était comptée fausse)
- métiers : supervisor, estimator, surveyor, installer, sans emploi, etc. ;
- « I am French », « I’m going to repair… », « I visited it last year », « important for my future ».

Deux tests Node couvrent ces phrases, avec des contre-exemples qui doivent rester refusés.

**Méthode** : `audit.cjs` et `robustesse.cjs` ignoraient le chemin du fichier autonome et testaient le site local sans le dire. Ma note précédente annonçait donc à tort 39 contrôles sur le fichier autonome. Refaits correctement, ils passent en v15 comme en v17, et les deux scripts acceptent maintenant le chemin en argument.

## 3. Reste ouvert

1. **Micro sur l’iPhone : toujours aucune preuve.** C’est la priorité. Ne pas ajouter de nouveau code micro avant le résultat de l’essai réel.
2. **Conversations, phrases encore refusées :** « two coffees please », « Do you have tea? », « No cash, card please », « Where is the train to London? », « The vent is blocked », « The toilet », « a few days », « I’m not free in the morning, so the afternoon ».
3. **Pas d’XP ni de progression d’oral dans les conversations.** Choix prudent, mais le mode le plus proche d’une vraie discussion ne fait rien avancer. À décider par Mamoudou.
4. **Poids :** images, sons, code et données font environ 5,2 Mo ; le fichier autonome passe de 5,3 à 7 Mo. Ne plus ajouter d’images sans charger les scènes à la demande.
5. **Tour des examens :** à remesurer, étage par étage, avec 144 questions.

## 4. Suite proposée

- **ChatGPT :** traiter le point 2 avec une liste de phrases d’apprenant écrite avant le code, puis proposer deux scènes métier (appel à un fournisseur, réunion de chantier) sans nouvelle image.
- **Claude :** micro et serveur voix selon le résultat sur iPhone, poids, Tour, publication.

## 5. Tests

- Node : 68 sur 68.
- Site local : 182 sans échec (e2e 69, audit 25, horsligne 13, son 14, robustesse 14, validation 33, micro-iphone 7, conversations 7).
- Fichier autonome : 60 sans échec (son 14, audit 25, robustesse 14, conversations 7).
- Non testé : iPhone, Safari, vraie voix, vrai serveur ElevenLabs.
