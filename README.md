# Braise : un jeu de dragon en 3D, fait par Codex et Tripo

**[Jouer dans le navigateur](https://fabstech-lab.github.io/jeu-dragon-codex-tripo/)** · [Inspecter les dragons](https://fabstech-lab.github.io/jeu-dragon-codex-tripo/inspection.html) · [Tous les prompts, dans l'ordre](PROMPTS.md)

Braise est un bébé dragon. Il vole au-dessus de la cour d'un château, attrape des cristaux bleus et crache du feu sur les chevaliers qui veulent le capturer. Une partie dure 60 secondes.

Le jeu a été écrit par Codex (OpenAI Codex CLI). Les modèles 3D, le squelette et la texture viennent de Tripo Studio, que Codex pilotait par son serveur MCP. Il a été fabriqué pour une vidéo de la chaîne YouTube [@fabstech](https://www.youtube.com/@fabstech) ; le lien de la vidéo sera ajouté ici à sa sortie.

## Ce que ça a demandé

| Étape | Travail de Codex | Crédits Tripo |
|---|---|---|
| 1. Le jeu en formes simples | 11 min 28 s | 0 |
| Inventaire Tripo + image de référence | 3 min 29 s | 0 |
| 2. Le héros : H3.1 contre H3.5, inspection, retopologie P2, Smart UV, texture 2K, squelette, essais de mouvement | 22 min 21 s | 175 |
| 3. Le chevalier, le cristal et la torche (Smart Mesh P2) | 5 min 55 s | 350 |
| 4. Tout assembler et jouer une partie | 7 min 15 s | 0 |
| **Total** | **50 min 28 s** | **525** |

Codex avait annoncé 565 crédits. Le catalogue de mouvements de Tripo n'a pas de vol, et les deux essais de mouvement à partir d'un texte déformaient les ailes. Codex a donc gardé le squelette de Tripo et a codé lui-même l'attente, le vol et le feu (voir les notes plus bas).

## Lancer le jeu chez toi

```sh
npm ci
npm run dev
```

Puis ouvre l'adresse affichée par Vite. `npm run build` produit la version statique dans `dist/`.

## Essayer Tripo

La vidéo est sponsorisée par Tripo. Si tu t'inscris avec [ce lien](https://studio.tripo3d.ai/home?invite_code=QOPXY8&utm_source=YouTube&utm_medium=kol&utm_campaign=kol_Fabs), tu reçois dans les 24 heures 500 crédits offerts et −60 % sur ton premier mois de Pro ou de Max. Tu peux aussi t'inscrire sur [studio.tripo3d.ai](https://studio.tripo3d.ai/), cliquer sur ton avatar, puis « Redeem Code », et entrer le code **QOPXY8**.

## Licence

Le dépôt est sous licence MIT (voir `LICENSE`). Les modèles de `public/models/` ont été générés avec Tripo Studio, sur un forfait Max. Les images de `ref/` ont été dessinées par Codex avec son outil d'image.

## Notes de Codex

Ce qui suit est la documentation écrite par Codex pendant le tournage.

### Jouer

Une partie dure 60 secondes de jeu. Déplace Braise avec les flèches, ZQSD ou WASD.
Appuie sur Espace pour tirer dans la direction du vol. Garde la touche enfoncée pour tirer en continu.
Le tir s’oriente vers un chevalier proche devant Braise. Sur écran tactile, utilise le joystick et le bouton de feu.

- Un cristal rapporte 10 points.
- Un chevalier touché rapporte 25 points.
- Une capture coûte jusqu’à 20 points. Braise bénéficie ensuite d’environ 1,5 seconde d’invincibilité.

Échap ou P met le jeu en pause et permet de reprendre. Le record est conservé dans le stockage local du navigateur pour cette adresse.

### Inspecter les dragons

Depuis le menu, ouvre **Inspecter** (loupe sur petit écran) ou va sur [`inspection.html`](https://fabstech-lab.github.io/jeu-dragon-codex-tripo/inspection.html).
Le H3.5 original est à gauche et le P2 avec Smart UV à droite. Les deux vues partagent la caméra, l’éclairage et l’échelle. Le pourcentage indique la variation du nombre de triangles à droite par rapport à la gauche.
Chaque sélecteur propose H3.1, H3.5, P2, P2 texturé, le squelette Tripo, les essais Tripo et la version du jeu.

Choisis **Vue entière**, **Tête**, **Cornes** ou **Griffes** pour recadrer les deux dragons.
Fais glisser pour tourner, utilise la molette pour zoomer autour du pointeur et garde le clic droit enfoncé pour déplacer le cadrage.
Sur écran tactile, utilise un doigt pour tourner ou deux doigts dans la même vue pour zoomer et déplacer.

Le mode **Filaire** du P2 affiche les arêtes du fichier OBJ. Bien que la retopologie ait ciblé 10 000 quads avec Smart UV, Tripo a livré 9 641 quads et 3 806 triangles. Le GLB de jeu contient 23 088 triangles contre 999 062 pour H3.5. Le mode **Texturé** affiche la couleur sur les versions qui la possèdent. La version **Squelette** superpose les os du rig Tripo.

#### Comparer les mouvements

- [Attente](https://fabstech-lab.github.io/jeu-dragon-codex-tripo/inspection.html?animation=attente) et [Vol](https://fabstech-lab.github.io/jeu-dragon-codex-tripo/inspection.html?animation=vol) affichent le résultat Tripo brut à gauche et la version retenue à droite. Choisis une animation et mets-la en pause dans chaque vue.
- [Feu](https://fabstech-lab.github.io/jeu-dragon-codex-tripo/inspection.html?animation=feu) compare le vol seul au vol avec tir. L’animation de la mâchoire et du cou est intégrée au GLB. Le jeu et le comparateur ajoutent la flamme sur le point d’attache `Muzzle`.

Les deux essais par texte ont été adaptés au squelette bipède de 78 os et conservés dans `public/models/braise-tripo.glb`. En attente, les bras se replient dans le torse et les ailes se déforment. En vol, les ailes passent devant les yeux. Les deux animations retenues utilisent des mouvements locaux sur un squelette enrichi de huit articulations et points d’attache. Le modèle du jeu conserve la texture Seamless 2K de 2 048 × 2 048 pixels.

#### Reconstruire le GLB de jeu

Depuis la racine, `node scripts/animate-braise.mjs` produit `public/models/braise-game.glb` à partir de `public/models/braise-rig.glb`, sans appel à Tripo. Le script dépend de ce maillage et de la pose de référence de Braise. Il conserve les UV et la texture. Les clips s’appellent `Attente`, `Vol` et `Feu`. Le jeu superpose `Feu` au vol à chaque tir.

### Modèles en jeu

Les quatre GLB de `public/models/` sont chargés une seule fois par page. Les formes simples de Braise, des chevaliers et des cristaux servent pendant le chargement ou en cas d’erreur.

- `braise-game.glb` est piloté par `src/braise.js`. Le tir part de `Muzzle`.
- `knight-game.glb` fournit `walk` et `hurt`. Chaque chevalier a son propre squelette et partage le maillage et la texture avec les autres. La marche suit sa vitesse. À l’impact, les 25 points sont attribués une seule fois. Le chevalier ne peut plus capturer Braise et reste visible pendant les 0,5 s du coup. Le délai de réapparition commence dès l’impact.
- `crystal-blue.glb` tourne au centre du halo de chaque cristal.
- `torch.glb` est placé sur quatre socles autour de la cour. Le halo vacille sans ajouter de lumière dynamique.

Les fabriques se trouvent dans `src/models.js`. Pour régénérer les animations du chevalier à partir de `knight-tripo.glb`, lancer `node scripts/animate-knight.mjs` en local.

L’axe vertical est +Y et les personnages regardent vers +Z. À l’échelle 1, le dragon mesure environ 3,55 unités de haut et d’envergure au repos. Le chevalier mesure 2,3 unités, avec l’origine au sol. Le cristal mesure 1,24 unité et son origine est au centre. Les collisions sont calculées dans le plan XZ par `src/main.js`, indépendamment des maillages.

Le décor est dans `src/world.js`, les primitives dans `src/shapes.js` et les sons dans `src/audio.js`.
