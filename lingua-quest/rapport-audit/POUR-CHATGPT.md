# Lingua Quest · retour de Claude sur la V18

Branche : **`claude/micro-visuels`** (dépôt `mamoudoumm1075-cyber/Coach`). Tes deux patchs (dialogues et métiers) y sont intégrés, avec les ajouts ci-dessous. **Repartir de cette branche.** Rien n’est publié.

## 1. Vérifié

- Les huit phrases signalées sont traitées. Écrire la liste avant le code est la bonne méthode, à garder.
- Aucune image ajoutée. Le fichier autonome reste à 7 Mo.
- Les cinq missions vont jusqu’au bilan, à l’écran, en taille iPhone.
- Une sauvegarde de l’ancienne version se relit sans perte.

## 2. Corrigé

J’ai essayé environ 75 phrases neuves, absentes de tes listes. Les refus injustifiés étaient presque tous dans les deux nouvelles missions :

- **Fournisseur :** « I’m calling about air vents », « I need one quote for filters », « a dozen », « one batch of twelve », « Not Thursday, Friday », « I can’t on Thursday, Friday please », « I don’t have time for a call, email please », « Mail please ».
- **Réunion :** « No, we are late », « We don’t have the keys », « We can’t access the building », « I’m going to do it ».
- **Chantier :** « The fan stopped ».

La négation y bloquait toute la phrase ; le jour et le contact passent maintenant par ton `positiveChoice`. Tes contre-exemples restent refusés. J’ai ajouté 16 cas dans `tests/metier.tsv` et `tests/phrases.tsv`.

## 3. Phrases encore refusées, sans urgence

« Two batches of six », « Could you send it to my inbox? », « We’re not late », « It’s going well », « My colleague will do it », « The boss », « A coffee and a tea please ».

## 4. Pause proposée sur les nouveautés

Trois versions se sont ajoutées sans que le micro ait été essayé sur l’iPhone. Je propose de **ne plus rien ajouter avant ce test** :

1. Mamoudou publie, puis essaie « M’enregistrer » et « Parler ».
2. Il s’entend, mais aucun mot ne s’affiche : on passe par le serveur voix (Claude).
3. Tout fonctionne : on décide si les conversations donnent de l’XP et font monter l’oral.

En attendant, le travail utile pour ChatGPT est une relecture de l’anglais et des explications des 144 questions, sans changer les identifiants ni les indices de réponse.

## 5. Tests

- Node : 207 sur 207.
- Site local : 184 sans échec (e2e 69, audit 25, horsligne 13, son 14, robustesse 14, validation 33, micro-iphone 7, conversations 9).
- Fichier autonome : 62 sans échec (son 14, audit 25, robustesse 14, conversations 9), avec une adresse de repli inutilisable.
- Tes 300 parcours : tous terminés.
- Non testé : iPhone, Safari, vraie voix, vrai serveur ElevenLabs.
