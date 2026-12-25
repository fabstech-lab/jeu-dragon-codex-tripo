# Les prompts, dans l'ordre

Voici tous les messages envoyés à Codex pour faire ce jeu, copiés tels quels depuis les journaux de session, sans retouche.
Les durées comptent le travail de Codex, sans les moments où il attendait une réponse.

Réglages : Codex CLI 0.180, modèle GPT-6.3-Astra, réflexion « high », bac à sable `workspace-write` avec accès réseau. Codex démarre dans un dossier vide.

## Étape 1 : le jeu en formes simples (23/12/2026, 11 min 28 s, 0 crédit)

```
Crée-moi un petit jeu 3D jouable dans le navigateur, avec Three.js, dans ce dossier. Braise, un bébé dragon, vole au-dessus de la cour d'un château, à côté d'une cascade : il attrape des cristaux bleus et crache du feu (touche Espace) sur les chevaliers qui essaient de le capturer. Une partie dure 60 secondes, le but est de faire le meilleur score. Pour l'instant, utilise seulement des formes simples : on remplacera les modèles 3D ensuite. Lance un serveur local et donne-moi l'adresse.
```

## Brancher Tripo à Codex (dans un terminal, hors de Codex)

```sh
codex plugin marketplace add Tripo-Developer/Tripo-Studio-MCP
codex plugin add tripo-studio-mcp@tripo-studio
codex mcp add tripo --url https://msapi.tripo3d.ai/mcp
```

La troisième commande ouvre la connexion au compte Tripo dans le navigateur. Le serveur MCP n'utilise pas de clé API.

Astuce : au premier essai, la question est partie avant que le serveur Tripo ait fini de démarrer, et Codex a travaillé sans lui. Ajoute ceci au profil Codex pour qu'il attende Tripo avant de répondre :

```toml
[mcp_servers.tripo]
required = true
startup_timeout_sec = 60
```

## L'inventaire (1 min 30 s, 0 crédit)

```
Tu as maintenant accès à Tripo Studio par MCP. Avant de générer quoi que ce soit, fais l'inventaire : liste les outils Tripo que tu vois, les versions de modèles disponibles (H3.1, H3.5, Smart Mesh P2), et ce qu'il faut pour poser un squelette et des animations sur un dragon. Ne lance aucune génération et ne dépense aucun crédit.
```

## L'image de référence, dessinée par Codex (2 min, 0 crédit Tripo)

```
Dessine-moi l'image de référence de Braise, pour la transformer ensuite en modèle 3D avec Tripo : un bébé dragon rouge, style dessin animé, avec de grands aplats de couleurs, gros yeux turquoise, ventre et cornes dorés, ailes ouvertes, des écailles bien dessinées, des cornes et des griffes nettes. Le corps entier, vu de trois quarts face, seul, sur un fond blanc uni, sans ombre ni décor. Range l'image dans ref/braise.png.
```

Le dessin était trop plat pour donner du volume en 3D. Deuxième essai, nouvelle session :

```
Garde exactement le même Braise que dans ref/braise.png (bébé dragon rouge, gros yeux turquoise, ventre et cornes dorés, ailes ouvertes), mais cette fois en rendu 3D façon figurine de jeu vidéo, pour que Tripo comprenne bien les volumes : vu de trois quarts face, corps entier, écailles sculptées en relief, cornes et griffes nettes, lumière de studio douce, couleurs franches, seul sur un fond blanc uni, sans décor ni ombre portée. Range l'image dans ref/braise-v2.png et garde la première.
```

C'est `ref/braise-v2.png` qui part chez Tripo.

## Étape 2a : H3.1 contre H3.5 (2 min 51 s, 45 crédits)

```
Utilise Tripo pour créer Braise, le héros du jeu : un bébé dragon rouge, style dessin animé, gros yeux turquoise, ventre et cornes dorés, ailes ouvertes, avec des écailles bien dessinées, des cornes et des griffes nettes. Pars de l'image de référence ref/braise-v2.png. Je veux comparer les deux modèles de Tripo : génère-le une fois en H3.1 et une fois en H3.5, avec exactement la même image et les mêmes réglages, sans texture pour l'instant. Avant de lancer, annonce le prix de chaque génération, puis lance-les tout de suite : je valide d'avance jusqu'à 60 crédits au total, au-delà arrête-toi et demande-moi. Range les deux fichiers dans le dossier du jeu.
```

Le serveur MCP ne peut pas bloquer une dépense au-delà d'un plafond, alors Codex a demandé confirmation. Réponse choisie : « Lancer sur la base des 45 crédits estimés ».

## Étape 2b : la page d'inspection (7 min 23 s, 0 crédit)

```
Fais-moi une page d'inspection dans le jeu : les deux dragons côte à côte, H3.1 à gauche et H3.5 à droite, avec la même caméra, la même lumière et la même échelle. Je veux pouvoir basculer entre blanc et filaire (et texturé quand on aura les textures), voir le nombre de faces de chacun, et zoomer en même temps sur les deux, sur la tête, les cornes et les griffes. Ne dépense aucun crédit Tripo.
```

## Étape 2c : préparer le héros pour le jeu (12 min 7 s, 130 crédits)

```
On garde le H3.5. Prépare-le pour le jeu, dans cet ordre : Retopology P2 en quads avec Smart UV, puis Seamless Texture en 2K, puis un squelette, puis les animations : attendre, voler et cracher du feu. Montre-moi le plan avec le prix de chaque étape, puis attends mon feu vert avant de lancer. Ajoute chaque version à la page d'inspection pour que je compare avant et après la retopologie.
```

Après son plan chiffré :

```
C'est bon, lance. Une chose : avant de tout faire dans le code, essaie la génération de mouvement de Tripo à partir d'un texte pour l'attente et pour le vol, et garde la meilleure version de chaque (Tripo ou code). Reste sous 200 crédits au total, ratés compris.
```

Codex a de nouveau demandé confirmation, faute de plafond possible. Réponse choisie : « Accepter l'estimation de 150 crédits sans garantie de plafond réel, avec un seul essai par opération ». Débit réel : 130.

## Étape 3 : le chevalier et le décor (5 min 55 s, 350 crédits)

```
Maintenant le reste. Un chevalier en armure, même style dessin animé, avec un squelette et deux animations : marcher et prendre un coup. Puis deux objets pour le décor : un cristal bleu et une torche. Ce sont des éléments secondaires : utilise Smart Mesh P2, plus léger que H3.5. Montre-moi le plan avec le prix de chaque étape, puis attends mon feu vert avant de lancer. Range tout dans le dossier du jeu.
```

Après son plan chiffré (370 crédits estimés) :

```
C'est bon, lance. Plafond de 450 crédits au total, ratés compris : j'accepte ton estimation de 370 sans garantie de plafond côté Tripo, avec un seul essai par opération.
```

## Étape 4 : tout assembler (7 min 15 s, 0 crédit)

```
Remplace les formes simples du jeu par les modèles du dossier : Braise avec ses animations et le feu sur la touche Espace ; les chevaliers, qui marchent et qui prennent un coup quand le feu les touche ; les cristaux et les torches. Garde le jeu fluide. Puis joue une partie pour vérifier que tout marche, et dis-moi ce que tu n'as pas pu vérifier. Ne dépense aucun crédit Tripo.
```

## Total

50 min 28 s de travail de Codex et 525 crédits Tripo. Codex avait annoncé 565 crédits. Aucun essai raté n'a été facturé.
