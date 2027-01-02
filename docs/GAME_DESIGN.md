# Game design — L’Épi d’Ambre (V2)

Référence des mécaniques **en place** et registre des **décisions**. À lire avant de proposer ou de modifier une mécanique.

- **§1 à §4** : ce que fait le jeu aujourd’hui, réécrit avec la refonte du 2026-12-30.
- **§5** : ce qui est tranché. On n’y revient que si le joueur-concepteur le demande.
- **§6** : ce qui a été refusé. Ne pas le reproposer.
- **§7** : ce qui n’est pas tranché. Ne pas le coder sans décision.

Les valeurs ci-dessous sont des repères (départ → maximum). Les coûts et les courbes exacts vivent dans `src/engine/config/` : en cas d’écart, le code dit ce que fait le jeu, et ce document est à corriger.

---

## 1. Boucle de jeu

1. **Arroser** les cultures au pouce pour accélérer leur pousse, puis **faucher** les mûres : elles ont des PV, la Faux des dégâts. Sur téléphone, l’outil passe au-dessus du pouce, qui ne cache donc pas la culture.
2. Enchaîner des cases différentes : le **Combo** monte, puis la **Frénésie** éclate (dégâts, pousse et récolte dopés quelques secondes).
3. Dépenser la récolte à l’**Établi**, passer les vagues, battre le **Boss** qui barre la route : il ouvre un système.
4. Face à un mur, faire un **Prestige** : l’**Aura d’Ambre** grandit pour toujours, et le chemin déjà fait se retraverse en **sprint**.

Objectif : **six mois jusqu’à la vague 100** pour le joueur moyen (2 h 30 par jour), voir `src/dev/balance/targets.ts`.

### Les 21 Boss

Chaque Boss peut être affronté dès que le précédent est vaincu. Il se tient à une vague et **barre la route** tant qu’il n’a pas été battu une fois. Il reste battu après un Prestige.

| Boss | Vague | Ouvre |
|---|---|---|
| 1. Marmotte d’Ambre | 3 | Ruche (Abeille Faucheuse), hors ligne, Boutique de Rosée |
| 2. Bélier du Portail | 4 | Grange |
| 3. Sanglier-Braise | 5 | Combo et Frénésie |
| 4. Renard de Cuivre | 8 | Besace et Papillons ; le premier Papillon est garanti. **Arbre de talents** |
| 5. Corbeau Doré | 11 | Abeille Arroseuse |
| 6. Rat-Roi du Grenier | 14 | Moulin |
| 7. Hérisson des Ronces | 18 | Prestige, Palier 1 |
| 8. Crapaud de Rosée | 22 | Améliorations des Abeilles, en Pommes |
| 9. Blaireau Colporteur | 26 | Marché et Or |
| 10. Salamandre des Braises | 30 | Palier 2 |
| 11. Araignée de Soie | 35 | **Village** ; Papillons : jusqu’à 3 Perles |
| 12. Chouette du Temps | 40 | Abeille Glaneuse |
| 13. Cerf Doré | 45 | Cultures dorées |
| 14. Tortue de Pierre | 50 | Palier 3 |
| 15. Loup des Brumes | 55 | Essaims de Papillons |
| 16. Reine Frelon | 60 | Reine des Abeilles |
| 17. Taupe de Fer | 66 | Palier 4 |
| 18. Épouvantail Maudit | 72 | Parcelles dorées (Plan du champ) |
| 19. Héron d’Orage | 80 | Papillons Dorés |
| 20. Ours de Givre | 90 | Palier 5 |
| 21. Dragon d’Ambre | 100 | Couronne d’Ambre : dégâts et récolte ×2 |

### Le combat

1 min pour les Boss 1 à 6, puis 1 min 30, au pouce. PV d’un Boss = PV d’une culture de sa vague × sa résistance.
- **Points faibles** (×3) : fixes, mobiles, ou à toucher dans l’ordre.
- **Rupture** : les points faibles remplissent une jauge ; pleine, elle étourdit le Boss, qui prend beaucoup plus de dégâts.
- **Zones de danger** annoncées, qui immobilisent le pouce ; **garde** à briser ; **bouchées** de soin à intercepter ; **leurres** ; **rage** à la moitié des PV.
- **Leçons** : la première fois qu’une mécanique apparaît, le combat se fige presque le temps de lire une **carte** (image, nom, geste à faire), puis passe au ralenti (chrono compris) ; la caméra s’approche, une main montre le geste, et « Bien joué ! » salue la réussite. Un point faible qui se met à bouger n’a droit qu’à un mot, sans ralenti ni caméra. Ses conséquences (pouce bloqué, Boss soigné) sont montrées aussi. Une seule fois par partie (`config/bossLessons.ts`).
- Chaque Boss a son propre mélange (`config/bossFights.ts`). Les six premiers apprennent une chose chacun, après un début avec les points faibles seuls ; le Dragon a trois phases.
- Un joueur correct fait environ deux fois mieux qu’un pouce immobile. Couleurs : vert (le pouce suffit), orange (il faut viser), rouge (trop fort).
- **Étoiles**, 1 à 3 : gagner, garder un tiers du temps, n’être touché par aucune zone. Chacune donne +3 % de dégâts et de récolte, pour toujours. Revanche possible à tout moment.

## 2. Monnaies et ressources

| Ressource | Source | Sert à | Au Prestige |
|---|---|---|---|
| Sept récoltes : Blé (V.1), Pomme-Braise (V.10), Baie de Rosée (V.20), Citrouille-Lanterne (V.32), Raisin de Lune (V.46), Champi-Foudre (V.62), Lotus d’Étoile (V.80) | Champ, annoncées deux vagues avant | Établi, Moulin, Marché, Grange | Perdues |
| Produits du Moulin | Moulin | Améliorations du Moulin | **Conservés** |
| Or | Marché | Améliorations du Marché, Abeilles, cases de la Grange | **Conservé** |
| Ambre | Prestige | Améliorations permanentes ; tout l’Ambre **gagné** nourrit l’Aura, même dépensé | Conservé |
| Perles de Rosée | Fiole, puis rares Papillons dès le Boss 4 | Postes du Moulin, Boutique, puis ouvertures au Moulin, à la Ruche et au Village | Conservées |
| Trèfles de talent | 5 morceaux de trèfle chacun, tirés à chaque récolte de la fiole, dès le Boss 4 | Arbre de talents | Conservés |

Au Prestige, on perd la vague, le niveau du cycle, les récoltes et l’Établi (moins ce que retient la **Mémoire des outils**). Tout le reste demeure, postes du Moulin en marche compris.

## 3. Systèmes

### Champ
- Grille 5×5 : 1 case au départ, les 24 autres s’achètent une par une à la **Grange**.
- **Replantation d’un bloc** : une case fauchée reste vide jusqu’à ce que toutes le soient.
- **Culture Géante** : PV ×3, récolte ×5, XP ×4. **Culture dorée** (Boss 13) : récolte ×10, XP ×5. Les deux se cumulent.
- **Parcelles dorées** (Boss 18) : le joueur choisit 3 à 9 cases. Récolte ×3, chance de culture dorée ×3.
- **Combo** (Boss 3) : faucher une case *différente* de la précédente. +2 % de récolte par combo, **jusqu’à +20 %** (10 combos). **Au début, il couvre à peu près un champ** : il retombe avant que les cultures aient repoussé. Élan, à l’Établi, l’allonge assez pour passer d’une pousse à l’autre. Le talent Cadence ajoute 2 % par combo, le Prestige 4 %. L’Abeille ne le fait pas monter, mais ses récoltes en profitent.
- **Frénésie** : chaque culture fauchée à la main, ou par l’Abeille pendant un Combo, remplit une jauge, deux fois plus vite pendant un Combo. Elle s’allonge quand le champ grandit. Dégâts ×3, pousse ×4, récolte ×2 pendant 8 s ou plus ; la moitié de ces bonus sur une vague déjà battue. Sur le champ seulement, jamais contre un Boss.

### Vagues
- 100 vagues calculées : dix premières à la main, puis PV multipliés d’une vague à l’autre (`HP_CURVE`), le levier principal du rythme.
- Récolte de base : 1 par culture, puis un peu plus à chaque vague, toujours du même pas (+0,5 pour le Blé, +0,1 pour les autres). Chaque culture repart de 1.
- **Les bonus de récolte s’additionnent** (Établi, Moulin, Marché, Talents, Prestige, Aura, étoiles) : un joueur reste longtemps **autour du million** de chaque culture, et toujours loin du milliard (D-133). Les dégâts et les PV, eux, se multiplient toujours.
- **Sprint** : jusqu’à 2 vagues sous le record, un seul champ fauché suffit et la vague suivante arrive déjà mûre.

### Établi (par cycle)
- **Une ligne par culture** pour les Dégâts de Faux, l’Arrosage et la Quantité récoltée (D-130) : quinze niveaux en Blé, puis dix au plus pour chaque culture suivante. Chaque ligne s’ouvre à un niveau de cycle, sans attendre que la précédente soit finie.
- Géante, Papillon, Éclaboussure, XP, Coup Critique, Puissance Critique, Acharnement et Élan restent des lignes uniques, qui s’étalent sur plusieurs cultures.
- **Critiques** : chance de +20 % en Blé (niv. 22), puis puissance de +1,5 en Pommes et Baies (niv. 28). Le Moulin ajoute les siens, conservés au Prestige : +21 % et +3,4.
- Une ligne finie quitte la liste : il n’en reste qu’une vignette en bas de l’écran.
- **Le relais** : une culture ne donne pas chaque bonus au même endroit. L’Établi passe la main au Moulin ou au Marché, puis la reprend.

| Culture | Dégâts de Faux | Quantité récoltée | Arrosage |
|---|---|---|---|
| Blé | I, 15 niveaux | I, 15 niveaux | I, 15 niveaux |
| Pomme | II, niv. 30, puis Moulin | Talents (Récolte abondante) | II, niv. 35 (5 niveaux), puis Moulin (Terre humide) |
| Baie | III, niv. 50 | Marché | III, niv. 48 |
| Citrouille | Marché | II, niv. 65 | |
| Raisin | IV, niv. 85 | Moulin | IV, niv. 80 |
| Champi | Moulin | III, niv. 105 | |
| Lotus | V, niv. 130 | IV, niv. 125 | |

- **Tout acheter** : du moins cher au plus cher, pour relancer un cycle d’un appui.

### Grange (permanente, en récoltes puis en Or)
- Ouverte par le Boss 2. On y achète les cases 2 à 25, gardées au Prestige (`config/barn.ts`).
- **Prix pensés en temps de récolte** : des minutes au début, des heures à la fin. Blé seul jusqu’à la case 5, puis la culture du moment, les précédentes et toujours du Blé ; de l’Or à partir de la case 12.
- L’épargne reste dans les récoltes : un Prestige l’efface (Q-26).

### Prestige (permanent, en Ambre)
- **Ambre gagné** : uniquement selon la vague atteinte, multiplié d’une vague à la suivante ; la vague en cours compte au prorata.
- **L’Ambre mûrit** : une vague jamais récompensée paie tout de suite ; celles déjà payées redonnent leur Ambre peu à peu, en entier après 24 h, absences comprises.
- **Aura d’Ambre** : multiplie les dégâts d’après tout l’Ambre gagné depuis le début, et ajoute +5 % de récolte chaque fois que ce total double. L’écran montre l’avant et l’après.
- **Palier 1** : dégâts, récolte, arrosage, XP, Géantes, Combo. **Palier 2** : Mémoire des outils, portée, Éclaboussure, Papillons. **Palier 3** (jeu à la main) : cultures dorées, Longue Frénésie (+6 s), Frénésie ardente (dégâts ×3 à ×5), Combo tenace (2,4 à 3,9 s), Grand Combo (15 combos de plus), Second souffle (un Combo perdu garde jusqu’à la moitié), Ailes de nacre (Papillons à Perles). **Palier 4** (ce qui travaille seul) : Force et Zèle des Abeilles (jusqu’à 30 % d’agir deux fois), Source profonde (arrosage ×3), Mémoire longue (30 niveaux d’Établi de plus), Ambre pur. **Palier 5** : parcelles dorées.

### Boutique de Rosée (permanente, en Perles)
Dégâts, arrosage, prix de vente (dès le Marché), Réserve de Rosée et Chance de trèfle (dès le Renard, 8 niveaux). **Dix niveaux au plus** : un coup de pouce à côté, pas une source de force continue. Tout s’obtient en jouant.

**Ce que les Perles ouvrent** (une fois pour toutes, les niveaux se paient ensuite comme d’habitude) : les sept améliorations du Moulin à partir du Banquet, les six de la Ruche à partir de la vague 45, et les plans en briques puis en pierre de chaque bâtiment du Village (niveaux 4 et 7). De 40 Perles au début à 8 000 pour la Récolte dorée.

### Arbre de talents (permanent, en Trèfles de talent)
Ouvert par le Renard. Proche des shards d’Obelisk Miner : transversal et continu sur toute la partie. L’arbre s’étoffe au fil de l’eau, dans `config/talents.ts` ; son coût total n’est pas fixé.

- **Trois branches**, à la façon de World of Warcraft Classic : **Moisson** (Faux, critiques, Combo), **Nature** (arrosage, pousse, Abeilles), **Fortune** (Perles, Papillons, ventes). Chacune est une grille de 4 colonnes sur 7 rangées ; une flèche s’allume quand le talent du dessus a un niveau. **Chaque rangée demande un minimum de Trèfles déjà dépensés dans sa branche** : 0, 5, 15, 30, 60, 100 et 150.
- **Récolte abondante** : 5 niveaux à +5 % de récolte, pour 2, 5, 15, 40 et 120 Trèfles. Sous Lame affûtée, rangée 2.
- **Cadence** : 5 niveaux à +0,4 % de récolte par combo, pour 2, 5, 15, 40 et 120 Trèfles. Sous Lame affûtée, rangée 2.
- **Cinq morceaux de trèfle forment un Trèfle de talent**, qui vaut 1 point. L’assemblage est automatique ; les morceaux en trop attendent le suivant.
- **Un tirage par récolte de la fiole**. Une réussite donne autant de morceaux que la fiole contenait de Perles : agrandir la réserve grossit le butin, et attendre ne fait rien perdre en moyenne. Rien avec les Papillons ni les Perles offertes. Aucun point offert, aucune compensation de la malchance, réserve sans limite.
- **Chance** : 4 % au départ, puis +0,25 % par niveau de la Boutique, jusqu’à 6 %. La Tisane de trèfle du Moulin (V.29, ×1,6) et le Jardin à Papillons (×1,25) la multiplient, jusqu’à 12 % au plus.
- **Lame affûtée** : 5 niveaux à +10 % des dégâts de base de la Faux, pour 1, 3, 10, 30 et 100 Trèfles.

### Papillons et Besace
- Chaque culture fauchée, par le joueur ou l’Abeille, peut libérer un Papillon : 0,3 % au départ, autour de 5 % à la fin, surtout grâce au Prestige.
- Étapes : objets et Perles (Boss 4), jusqu’à 3 Perles (Boss 11), essaims de quatre (Boss 15), Papillons Dorés au butin ×5 (Boss 19).
- **Papillon à Perles** : un tirage à part, 0,1 % par culture fauchée au départ. Chaque lieu y ajoute sa part : Nectar sucré au Moulin (V.33, +0,2 %), Ailes de nacre au Prestige (Palier 3, +0,15 %), Attire-Papillons à la Ruche (V.65, +0,15 %, récoltes des Abeilles). Il porte 1 Perle, puis 1 à 3, et jusqu’à deux fois plus avec le Jardin à Papillons du Village.
- Hors ligne, ils attendent sur le champ : 1 au départ, 5 avec le Moulin.

| Objet | Durée | Effet |
|---|---|---|
| Lame Élargie | 15 s | Portée ×2,2, dégâts +50 % (Boss compris) |
| Sablier Solaire | 20 s | Pousse et arrosage ×3 |
| Rosée d’Abondance | 25 s | +25 % de chance de Géante |
| Nectar Royal | 30 s | Abeille ×2, fenêtre de Combo ×2,5 ; arrosage +50 % si l’Abeille est inactive |

### Ruche (permanente, en Pommes dès le Boss 8, puis en Or dès le Marché)
- **Faucheuse** (Boss 1) : fauche seule, un coup par seconde à 50 % des dégâts de la Faux au départ.
- **Vigueur des Abeilles** (Boss 8, en Pommes) : renforce toutes les Abeilles jusqu’à ×2, pour toujours.
- **Arroseuse** (Boss 5) : arrose la case la plus sèche.
- **Glaneuse** (Boss 12) : chaque récolte rapporte aussi une part de toutes les cultures précédentes.
- **Reine** (Boss 16) : rend toutes les Abeilles plus fortes.
- **De la vague 45 à la 70**, une amélioration de plus toutes les cinq vagues : Grosse goutte, Double glanage, Dard critique, Rosée fertile, Attire-Papillons, Essaim royal. Chacune s’ouvre d’abord avec des Perles.

### Moulin
Dix postes : Farine, Pain, Compote, Tarte, Chausson, puis Confiture (Baie), Soupe (Citrouille), Sirop (Raisin), **Poêlée** (Champi et Pain) et **Thé** (Lotus et Confiture). Les produits et les postes survivent au Prestige. Une fournée dure de 10 min (Farine, Compote) à 4 h (Sirop, Poêlée, Thé) et peut être grosse : la **Grande Cuve** y ajoute une part à chaque niveau (jusqu’à 21), sans jamais prendre plus d’un quart d’une récolte. Le Moulin avance en fil continu sous les cycles.

**Chaque poste s’ouvre une fois pour toutes avec des Perles**, de 50 (Farine, Compote) à 700 (Thé). Le Boss 6 offre les 50 premières.

**Chaque culture ouvre ses améliorations** (D-132), 25 en tout, une ou deux à la fois (D-134). Chacune coûte **trois produits au plus**, dont d’anciens ; les derniers arrivent sur les derniers niveaux.

| Culture | Améliorations |
|---|---|
| Blé | Coup Critique, Puissance Critique, Grande Cuve, Meule économe |
| Pomme | Pierre à aiguiser, Vitesse de Meule, Terre humide, Terreau riche |
| Baie | Taille large, Géantes généreuses, Conserves, Provisions, Tisane de trèfle (chance de morceau de trèfle) |
| Citrouille | Paniers tressés, Nectar sucré, Long dard, Abri à Papillons, Double fournée |
| Raisin | Banquet, Panier-repas (Vivres du convoi), Cire dorée (dégâts de la Faucheuse) |
| Champi | Coup de Foudre (un critique compte double), Festin (Frénésie plus longue) |
| Lotus | Infusion d’Ambre (Ambre mûr plus vite), Récolte dorée (cultures dorées) |

### Village (permanent, avec ses propres matériaux)
Ouvert par le Boss 11. Le joueur le **bâtit** lui-même ; rien n’est pris aux champs (D-128, D-129).

- **Terrain** : 20 terrains, 4 dégagés au départ. Il défriche les autres un par un, en partant de ceux qui sont ouverts.
- **Bâtiments** : il choisit quoi bâtir et où, puis agrandit jusqu’au niveau 10. L’allure change deux fois : bois, briques, pierre. Un seul chantier à la fois ; toucher le chantier l’accélère.
- **Voisins** : chaque bâtiment gagne 10 % de son propre bonus par voisin qu’il aime, collé à lui. Déplacer est gratuit.
- **Route** : un convoi brise des obstacles et rapporte Bois, Argile (Étape 5) et Fer (Étape 11). Sans Vivres, il rentre et repart de l’Étape 1 ; son chargement attend qu’on le décharge. Un **éclat** brille de temps en temps : le toucher frappe fort sans coûter de Vivres.
- La meilleure Étape atteinte ouvre les bâtiments suivants.

**Deux familles, jamais mélangées** (D-131). Les bois du départ paient une Maison **ou** une Forge, et un seul chantier avance à la fois : le joueur choisit sans cesse entre les deux. L’écran donne le pourcentage bâti de chacune.

| Pour le Village | Ce qu’il fait grandir | Au niveau 10 | Aime à côté |
|---|---|---|---|
| Maison (6) | Force du convoi | +250 % chacune | Halle, Atelier |
| Relais | Vivres | +150 % | Dépôt |
| Atelier | Vitesse des chantiers | +200 % | Dépôt, Forge |
| Dépôt (2) | Matériaux rapportés | +100 % chacun | Relais, Atelier |
| Tour de guet | Force des éclats | +200 % | Forge, Relais |

| Pour la ferme | Ce qu’il fait grandir | Au niveau 10 | Aime à côté |
|---|---|---|---|
| Forge | Dégâts de Faux, ×1,5 par niveau | ×57 | Atelier, Tour de guet |
| Puits | Effet de l’arrosage, et une Perle de plus dans la fiole par niveau | +300 %, +10 Perles | Maison, Miellerie |
| Halle | Quantité récoltée, ajoutée aux autres bonus | +200 % | Maison, Dépôt |
| Jardin à Papillons | Perles par Papillon, et chance de morceau de trèfle | +100 %, +25 % | Puits, Miellerie |
| Miellerie | Force des Abeilles | +300 % | Puits, Halle |
| Chapelle | Ambre des Prestiges | +200 % | Tour de guet, Halle |

### Hors ligne
Toute absence compte, jusqu’à 4 h (8 h avec les Provisions), avec les mêmes règles qu’en direct. Combo et Frénésie demandent le joueur.

### Marché
Vente des récoltes contre de l’Or, dès le Boss 9. Trois améliorations permanentes en Or : **Récolte du Verger** (récolte), **Lame Dorée** (Faux) et **Sens du commerce** (prix de vente).

## 4. Principes à respecter

1. **Le choix du joueur prime** : rien ne dépense ses ressources sans qu’il l’ait lancé (D-01).
2. **Actif et passif se complètent** : l’Abeille travaille seule, mais le Combo, les Papillons et la Rosée récompensent la présence.
3. **Un Boss, un système** : chaque victoire ouvre quelque chose de nouveau.
4. **Hors ligne = en direct** : mêmes règles et mêmes fonctions, jamais d’extrapolation.
5. **Interface minimaliste** : couleur et icône avant le texte, et on cache ce que le joueur ne possède pas.
6. **Obelisk Miner** est la référence d’inspiration (statistiques détaillées, Boutique permanente, objets).

---

## 5. Registre des décisions

Tout ce qui suit est tranché par le concepteur. **À éprouver** : à revoir après des parties réelles. **À coder** : décidé, mais pas encore dans le jeu.

### En place

| N° | Date | Décision | Pourquoi | Conséquence pour la suite |
|---|---|---|---|---|
| D-01 | 2026-12-28 | La Meule et le Four s’arrêtent au Prestige et sont à l’arrêt au déblocage | L’Établi et le choix du joueur priment sur le Blé | Tout nouveau consommateur automatique démarre à l’arrêt |
| D-02 | 2026-12-28 | Changer de vague à la main replante de jeunes pousses. **À éprouver** | L’ancien champ poussé de 20 à 75 % contournait la replantation d’un bloc | Si le rythme en souffre : `REPLANT_GROWTH_FRACTION`. L’avance automatique garde sa pousse d’avance |
| D-03 | 2026-12-28 | La chance de Papillon se compte par **culture fauchée**, jamais par vague | Plus lisible ; 45 % par vague était trop élevé | Toute stat ou tout bonus de Papillon s’exprime par culture |
| D-04 | 2026-12-28 | Les Papillons sont un **fil conducteur** : 0,5 % au départ, très forts en fin de jeu | Une mécanique qui grandit avec la partie | Chaque chapitre peut les renforcer ; ne pas gonfler le début |
| D-05 | 2026-12-28 | Papillons gardés hors ligne : 1, puis 5, **uniquement par le Moulin** | Donner une valeur à l’absence et un usage au Pain | Ne pas ajouter de stock au Prestige |
| D-06 | 2026-12-28 | Les Papillons gardés apparaissent **tous en même temps** | Pas de file d’attente au retour | L’écran doit rester lisible si le stock dépasse 5 |
| D-07 | 2026-12-28 | Le Palier 2 du Prestige augmente la **chance** de Papillon, pas le stock | Séparer les rôles : Moulin = stock, Prestige = chance | Le total de 7 % dépend de l’ouverture du Palier 2 (D-19) |
| D-08 | 2026-12-28 | Le menu reste un **hub**, qui doit pouvoir grandir | Beaucoup d’autres menus viendront | Un nouveau lieu = une tuile, une couleur, une scène |
| D-09 | 2026-12-28 | Chances de battre un Boss en code couleur, sans texte | Style minimaliste | Vert : pouce maintenu ; orange : gestes rapides ; rouge : trop fort |
| D-10 | 2026-12-28 | Ce qui n’est pas possédé est caché (objets à ×0) | Écran mobile limité | Les écrans verrouillés du hub gardent leur nom et la tête du Boss |
| D-11 | 2026-12-28 | Statistiques aussi détaillées que dans Obelisk Miner | Le joueur doit comprendre ses chances | Tout nouveau bonus a sa ligne dans `src/ui/stats/` |

Choix déjà présents dans le code, confirmés le 2026-12-28 :

| N° | Décision | Pourquoi | Impact si on change |
|---|---|---|---|
| D-12 | Replantation d’un bloc, quand toutes les cases sont fauchées | Empêche de camper sur une seule case | Combo, Abeille, valeur des cases |
| D-13 | Objets consommables, sans recharge, conservés au Prestige | Inspiré d’Obelisk Miner | Rythme des Papillons |
| D-14 | Abeille à XP permanente, non améliorable en Perles. **Remplacée par D-47** | Inspiré d’Obelisk Miner | Hors ligne, équilibrage des cycles |
| D-15 | Améliorations du Moulin permanentes ; produits perdus au Prestige | Non consigné | Prix des améliorations du Moulin |
| D-16 | Le Marché attend la Zone 2 ; la Ruche a pris sa place au Boss 4 | Introduire les abeilles plus tôt | Usage de l’Or |
| D-17 | Chaque culture repart à 1 par récolte à son palier, puis augmente à chaque vague. Les **bonus généraux de récolte s’appliquent à toutes** (Géantes, plus tard parcelles dorées) | Chaque culture a sa propre échelle | Valeur de toute future culture |
| D-18 | Les Perles sont une monnaie **« pay to fast »** : vendues un jour, mais tout reste gagnable en jouant. Tout est gratuit au départ | L’argent fait gagner du temps, jamais du contenu exclusif | Tout gain de Perles pèse sur le modèle économique |
| D-24 | Les objets actifs **se consomment et agissent hors ligne**, sans pause | Le joueur choisit de les activer ou non avant de partir | Plus tard, durées presque infinies : le plafond de 10 min sautera |
| D-25 | Une **absence de moins de 60 s compte**, sans bilan | Aucun temps perdu | Changement d’onglet, Rosée |
| D-29 | **Rosée et Perle sont une seule monnaie**, et le resteront | Garder une monnaie unique | Le butin des Papillons (D-26) se calibre en conséquence |
| D-33 | Établi en Pommes : XP du cycle, chance de Papillon, critiques, Acharnement, Taille large, Élan. Coûts **à éprouver** | Donner un usage aux Pommes et aider à franchir le mur de fin de cycle | Papillons à 7 % au plus avec le Palier 2 |
| D-36 | Les nouvelles améliorations d’Établi s’ouvrent aux **multiples de 5 suivants**. La prochaine est au niveau 50 | Schéma à suivre pour toutes les futures ; il garde son utilité à l’XP | Courbe d’XP des niveaux 50 et plus |
| D-37 | L’Acharnement compte les coups **par culture**, même entrecoupés | Une Faux large touche plusieurs cases à la fois : un compteur unique retomberait sans cesse | Remis à zéro à la replantation |
| D-20 | Les **Pommes** servent aussi au Moulin : **Pomme → Compote → Tarte** | Même chaîne que Farine → Pain | Recettes à l’arrêt par défaut (D-01) |
| D-31 | Des améliorations du Moulin **mélangent les produits** dans leur prix. Coûts **à éprouver** | Garder Farine et Pain utiles après l’arrivée des Pommes | Un futur produit peut entrer dans ces prix |
| D-32 | Moulin : vitesse de pousse et récolte des Géantes | Usage direct de la Compote et de la Tarte. Les maximums (+50 %, ×7,5) sont un calibrage, **à éprouver** | S’ajoutent à l’Abri à Papillons (D-05) |
| D-39 | Moulin : Meule économe, de 36 à 20 Blé par Farine | Compense la rareté du Blé en Zone 2 | |
| D-40 | Moulin : Conserves, objets jusqu’à 25 % plus longs | Premier pas, volontairement petit | Va vers D-24 |
| D-41 | Moulin : Double fournée, jusqu’à 20 % | Vaut pour toutes les recettes | |
| D-42 | Moulin : Provisions, hors ligne de 8 à 12 h | Récompenser les longues absences | Le plafond hors ligne est une stat, plus une constante |
| D-44 | Moulin : l’Abeille touche parfois une case voisine, **25 %** au plus | Agrandir sa portée plutôt que ses dégâts | Plafond volontairement bas au début, à relever plus tard |
| D-45 | Moulin : Banquet, jusqu’à +20 % d’Ambre | L’effet le plus fort pour le prix le plus cher | S’applique au total, vague et récoltes |
| D-47 | L’Abeille progresse par des **améliorations permanentes en Or**, après le Marché. Son XP est bloquée. Prix **à recaler** après des parties réelles | Par XP, elle finissait en une seule absence de 2 à 4 h et le hors ligne donnait jusqu’à 85 % des Pommes. L’Or crée un choix : garder ou vendre ses récoltes | Moulin, hors ligne, usage de l’Or |
| D-48 | Sauvegardes d’avant la version 217 **remises à zéro** | Jeu en développement, accord de l’utilisateur | Une copie de secours reste téléchargeable |
| D-49 | Les **Boss 1 à 5 sont des tutoriels** : ils peuvent tomber en 1 ou 2 jours | Le joueur apprend qu’un Boss battu ouvre des mécaniques | Le premier vrai mur est la Zone 2 (D-30) |
| D-50 | À terme, le **hors ligne fera environ 80 % du jeu**. La bascule commence avec les vagues 11 à 20 | Choix assumé : une part hors ligne élevée n’est pas un défaut d’équilibrage | Nuance le principe « actif et passif se complètent » (§4) |
| D-51 | **Remplacée par D-65.** La Pomme se vend **4 Or** au lieu de 8, et l’Abeille coûte 40 % de moins | L’Or débordait une fois l’Abeille finie : l’Établi absorbe environ 37 000 Pommes par cycle, tout le surplus se vend. À 4, l’Abeille finit entre J15 et J22 selon le rythme de jeu (J14 à J19 avant) | Sous 4, revendre le Blé de la V.10 resterait plus rentable que les Pommes après la V.12 |
| D-21 | **Zone 2 = vagues 11 à 20**. Uniquement des **Pommes** de 11 à 17, puis mélange avec la **Baie** en 18, 19 et 20. PV et valeurs de la Baie **à éprouver** | Le premier mur du jeu (D-30) | Le Blé ne vient plus que des vagues inférieures, jusqu’à l’abeille de D-34 |
| D-19 | Le **Palier 2** du Prestige s’ouvre avec le **Boss 6** (Hérisson des Ronces) | Un Boss, un système | Le Palier 3 attendra aussi un Boss |
| D-38 | Le **Palier 2** agrandit la **zone de frappe de la Faux**, de 5 % par niveau. Prix **à éprouver** | Rendre le jeu actif plus fort en Zone 2 | S’ajoute à la portée des niveaux 5 et 10 de la Faux |
| D-54 | Le **Palier 2 donne 4 cases**, de 5 à 9 (D-23). Nombre et prix **à éprouver** | Former un carré 3×3 net | 16 cases restent pour les paliers suivants |
| D-22 | L’**Abeille Arroseuse** (Boss 7) arrose seule, **toujours moins bien que le joueur** : 80 % au plus. Elle progresse en Or comme la Faucheuse. Valeurs et prix **à éprouver** | L’arrosage au pouce doit rester meilleur ; ses améliorations absorbent l’Or en trop (D-51) | D’autres améliorations d’abeille viendront |
| D-46 | **Terre humide**, Établi niveau **55** : le sol reste mouillé jusqu’à 2× plus longtemps | Sort avec l’Abeille Arroseuse | Le niveau 50 est réservé à l’Or (D-52) |
| D-35 | **Lame Dorée** et **Récolte du Verger** s’ouvrent avec le Marché et gardent leur coût en Or | L’Or n’entre en jeu qu’avec le Marché (Boss 8) | Fortes dépenses d’Or à chaque cycle |
| D-52 | **Sens du commerce**, Établi niveau **50**, payé en Pommes : jusqu’à +50 % d’Or à la vente. Valeurs **à éprouver** | Investir avant de mieux vendre, et absorber les Pommes en trop | Fait remonter l’Or : à suivre avec D-51 |
| D-53 | Le haut du champ n’affiche que les **cultures de la vague en cours**. Les menus montrent tout | Six ressources ne tiennent pas sur un petit écran (D-10) | Jamais plus de deux cultures par vague |
| D-55 | Le **Marché ne fait que vendre** : Contrats supprimés | Sans attente, ils donnaient environ 20 objets d’un coup par cycle, ce qui court-circuitait les Papillons (D-43) | Les Contrats reviendront avec le Village (D-56) |
| D-57 | Le hub sépare **Ce cycle** (Établi) et **Permanent** (Prestige, Boutique, Ruche, Moulin, Marché) | Voir d’un coup d’œil ce que le Prestige remet à zéro | Tout nouveau lieu se range dans l’une des deux sections |
| D-58 | Barre du bas sur **une seule rangée** : Établi et Menu en petits boutons fixes, objets au centre, fiole à droite. Dans un menu ou face à un Boss, le centre devient **Champ** | Les grands boutons prenaient trop de place, et « Menu » changeait de rôle une fois ouvert | Un bouton du bas ne change jamais de place ni de sens |
| D-59 | Pas de pastille verte sur le **Marché** | Il y a presque toujours quelque chose à vendre : elle ne s’éteignait jamais | Une pastille signale une action rare, pas un état permanent |
| D-60 | **Nombre de niveaux remplacé par D-67.** Améliorations d’Établi en Blé ramenées à **10 niveaux**, avec les mêmes maximums sauf la Faux (49 → 23). Premiers niveaux presque offerts, puis prix de plus en plus raides. Prix **à éprouver** | Sur 25 à 50 niveaux, un achat ne se sentait pas et rien n’atteignait son maximum. Obelisk Miner fait de même, sauf pour sa pioche | L’outil fabriqué prendra le relais du plafond de la Faux (D-63) |
| D-61 | **Boss 2 à 5 allégés par D-68.** PV et régénération des **Boss 1 à 8 relevés**, surtout les 2 à 5 (×2,6 à ×3,5). **À éprouver** | Les systèmes s’ouvraient trop vite pour être découverts un par un | Le Boss 2 ouvre le Prestige : il doit tomber quand le premier cycle s’essouffle, pas après. Les Boss 1 à 5 restent des tutoriels (D-49) |
| D-62 | Le **Moulin en Blé ne se finit pas en avançant** : 36 Blé par Farine au lieu de 20, et derniers niveaux plus chers. Prix **à éprouver** | Sinon le Blé perd tout intérêt une fois aux Pommes | Même principe pour chaque culture : ses améliorations permanentes ne doivent pas être finies quand la suivante arrive |
| D-64 | Le **Moulin est un fil conducteur**, comme le Workshop d’Obelisk Miner : ses prix **croisent les cultures**. Le **Chausson** (1 Pain + 1 Compote) paie les derniers niveaux de Coup Critique, Puissance Critique, Vitesse, Meule économe et Abri à Papillons ; la Compote paie ceux d’avant. Quantités **à éprouver** | Une seule nuit d’Abeille au Blé finissait presque ces améliorations. En simulation, elle s’arrête maintenant vers la moitié, quel que soit le nombre de nuits | Chaque culture apporte son produit et un produit croisé avec les précédentes (Baie : Q-21) ; chaque nouveauté redemande des anciens produits, minage compris (D-63). Rester au Blé ne suffit plus pour finir. Quantités de Chaussons ×4 avec D-65 |
| D-65 | L’**Abeille part faible et finit forte** : 20 → 200 % de dégâts et 4 → 0,5 s (Faucheuse), 20 → 80 % et 5 → 1 s (Arroseuse), en **10 niveaux**. La **Pomme se vend 100 Or** (Baie 400, Blé 1) ; Ruche recalée, Or de Lame Dorée et Récolte du Verger ×5. Valeurs **à éprouver** | Avant les Pommes, le joueur porte la partie ; ensuite l’Abeille prend le relais. À 4 Or, une nuit au Blé de la V.7 rapportait environ 17 fois plus qu’une nuit aux Pommes de la V.11 | Aucune vague ne lui est interdite : rester en V.8 finit le Moulin aussi vite, mais coûte environ une semaine sur la V.12 (simulation). À surveiller : Moulin lent entre J4 et J10, mur vers la V.13 |
| D-66 | Le **Boss 1 tombe dès la Faux niveau 4** (niveau 6 depuis D-67, pour le même prix total), pouce maintenu (650 PV, régénération 8) | Partie réelle : creux au début de la V.4. La Faux 4 manquait le Boss de peu (36 dégâts/s pour 40), et la 5 demandait plusieurs minutes d’attente | Une récompense ou un achat fort toutes les 2 à 3 minutes au début. À surveiller : l’écart entre Boss 1 et Boss 2 |
| D-67 | Faux, Arrosage, Récolte, Géante et Éclaboussure passent à **15 niveaux** : mêmes maximums ou presque, pas plus petits, premiers niveaux peu chers. Prix **à éprouver** | Partie réelle : ennui après le Boss 1. À 10 niveaux, environ deux fois moins d’achats entre 5 et 20 minutes que dans l’ancienne version | Un seul réglage à la fois : les Boss 2 à 5 sont allégés à part (D-68) |
| D-68 | **Boss 2 à 5 allégés** : 1 250, 2 600, 4 600 et 7 500 PV (régénération 14, 27, 46, 75). **À éprouver** | Partie réelle : dégâts bloqués 5 min 30 avant la Faux 9, Boss 2 hors de portée. Une seule case plafonne vers 100 Blé par minute : il faut le Prestige, donc le Boss 2 | Le Boss 2 doit tomber quand le revenu d’une case plafonne, vers 9 minutes. Les Boss 6 à 8 ne changent pas |
| D-69 | Le contenu actuel (**jusqu’à la vague 20**) doit durer **environ 1 mois**. Joueur casual : 1 h par jour au plus ; moyen : 2 à 3 h ; optimisé : 5 h et plus | Un jeu qui dure, aussi profond qu’Obelisk Miner | Cibles et profils dans `src/dev/balance/targets.ts`. Le mois vise le joueur moyen ; ×1,5 pour le casual et ×0,7 pour l’optimisé sont des propositions, **à éprouver** |
| D-70 | **Progression linéaire** : chaque mécanique met du temps à atteindre 100 %, et la précédente sert de levier pour faire avancer les suivantes | Les systèmes se relaient et se chevauchent, au lieu de se finir l’un après l’autre | Se mesure avec la maîtrise des mécaniques et `npm run balance -- --levers` |
| D-71 | La **Boutique est à part** : elle accueillera le contenu payant | Elle ne fait pas partie du relais entre mécaniques (voir D-18) | La progression doit se juger aussi sans elle (`--without shop`) |

### Refonte « six mois » (2026-12-30, carte blanche du concepteur)

Choix faits par l’assistant dans ce cadre, tous **à éprouver** en jouant. En cas de contradiction avec une décision plus ancienne, ces lignes priment.

| N° | Décision | Raison | Conséquence |
|---|---|---|---|
| D-90 | **100 vagues, 7 cultures, 20 Boss**, six mois pour le joueur moyen | Demande du concepteur | Remplace D-69 (un mois pour 20 vagues), D-30, D-34 et D-84 |
| D-91 | Un Boss **barre la route** à sa vague | Chaque système se découvre à un moment choisi, et le Boss redevient un événement | Remplace l’enchaînement sans condition de vague |
| D-92 | **Prestige au Boss 6**, avec une **Aura** qui multiplie dégâts et récolte, et un **sprint** jusqu’au record | Le Prestige précoce remettait à zéro pour très peu ; les parties réelles montraient le même temps à chaque cycle | Les cases 2 à 5 viennent des Boss 2 et 4 |
| D-93 | L’Ambre ne dépend que de la **vague** | Une seule règle, facile à lire | Le volume récolté ne compte plus |
| D-94 | **Or, produits et postes du Moulin conservés** au Prestige | Un Prestige ne doit pas freiner les fils de fond | Leurs prix visent la durée |
| D-95 | **Frénésie** remplie par le Combo | Une raison de jouer activement sans interruption | Jamais contre un Boss |
| D-96 | Combats à **points faibles, zones, garde et Rupture**, notés en étoiles | Demande du concepteur | Frotter vite n’aide plus : viser compte |
| D-98 | **L’Ambre mûrit en 24 h** pour les vagues déjà payées | En simulation, enchaîner des Prestiges à +5 % toutes les 90 min était la meilleure tactique : l’inverse d’un Prestige marquant | Un bon Prestige par jour vaut plusieurs petits ; une nouvelle vague paie aussitôt. Aucun interdit, le délai ne fait que doser |
| D-97 | Combo ouvert par le Boss 2, plus par le Prestige | Il doit accompagner les premières cases | Le Prestige l’améliore |

### Économie globale (à partir du 2026-12-30, avec le concepteur)

Le Bélier devient le Boss 2 : dans les décisions d’avant ce tableau, les numéros de Boss à partir de 2 sont à lire avec un de plus.

| N° | Décision | Raison | Conséquence |
|---|---|---|---|
| D-99 | Les **cases s’achètent à la Grange**, ouverte par un **Boss intermédiaire à la vague 4** | Demande du concepteur : elles apparaissaient après un Boss sans prévenir | Ni les Boss ni le Prestige n’en donnent plus (remplace la conséquence de D-92). Les anciennes sauvegardes gardent leurs cases |
| D-100 | Cases payées en **grandes quantités de récolte, puis en Or en plus** | Les récoltes s’accumulaient sans emploi | Le Blé est demandé jusqu’à la case 25 |
| D-101 | **Un prix se pense en temps de récolte** à la vague de l’achat, jamais selon les bonus du joueur | Les gains se multiplient, les prix doivent suivre | Séries en Blé et en Pommes de l’Établi plus raides ; la suite dans `ECONOMY.md` |
| D-102 | Combats d’**1 min (Boss 1 à 6), puis 1 min 30**, avec une **leçon au ralenti** par mécanique nouvelle | Demande du concepteur : trop courts pour comprendre les zones et les cœurs | PV et soins suivent la durée |
| D-103 | **Boss 1 à 4 et 6 plus résistants** : on y arrive en devant viser, et le combat prend 40 à 55 s | Partie réelle du 2026-12-30 : Boss 1 à 3 battus en 6 à 9 s, avec deux fois les dégâts nécessaires pouce immobile | Le Boss 5 et les suivants étaient déjà au bon niveau : seule leur durée change |
| D-104 | **L’outil agit au-dessus du pouce** sur écran tactile (environ une case plus haut). Appuyer sur la culture elle-même marche encore si aucune case n’est à portée au-dessus. La culture penche à chaque coup, puis sa tête s’envole ; vibrations et sons plus francs | Retour de jeu sur téléphone : le pouce cachait toute la culture et la coupe ne se sentait pas | Champ seulement. Hauteur et force des vibrations **à éprouver** ; l’arène des Boss garde le pouce sur la cible |
| D-105 | **Un Boss s’affronte dès que le précédent est vaincu**, quelle que soit la vague. Seule sa force fait barrière : Boss 1 à 6 de 1,4 à 2,2 fois plus résistants. Il garde toujours la sortie de sa vague | Partie réelle : Renard déjà faisable à la vague 7, mais interdit avant la 8. Établi et Grange n’avaient rien à résoudre | En simulation, le Sanglier tombe avec 3 cases et le Renard avec 5. PV **à éprouver**, surtout l’attente devant le Renard |
| D-106 | **Dans l’arène aussi, la Faux frappe au-dessus du pouce**, avec un cercle blanc au point exact de frappe. C’est lui, et non le pouce, qui doit quitter les zones de danger. Boss un peu plus haut, coups simples plus discrets | Retour de jeu sur téléphone : combats trop fouillis, pouce gênant | Remplace la dernière phrase de D-104 |
| D-107 | **Plus de Récolte à la Boutique.** Perles déjà dépensées rendues | Demande du concepteur : bien assez de ressources sans elle | Les Perles vont aux dégâts, à l’arrosage, aux ventes et à la réserve |
| D-108 | **Abeille Faucheuse forte dès son arrivée** : 1 coup par seconde à 50 % des dégâts (au lieu de 4 s et 20 %), puis 250 % et 0,5 s avec l’Or. **Vigueur des Abeilles** à l’Établi, en Pommes, +10 % par niveau. Ses récoltes profitent du Combo en cours et chargent alors la Frénésie | Partie réelle : elle ne servait presque à rien, et ses améliorations attendaient le Boss 9 | Remplace les valeurs de départ de D-65 et le refus des dégâts d’Abeille à l’Établi (§6). Mesuré : seule, 4 fois plus de récoltes à la vague 14 ; à côté du joueur, presque aucun gain, car c’est la **pousse** qui limite le champ (Q-27) |
| D-109 | **Papillons environ trois fois plus rares** dans une partie en Pommes : 0,3 % de base, +0,05 % et +0,03 % par niveau d’Établi. Prestige inchangé | Partie réelle du 2026-12-31 : 23 Papillons en 26 min, 19 objets en réserve, les 15 niveaux de Faux en Pommes finis en 12 min | Précise D-04. Force des objets inchangée |
| D-110 | **Hors ligne : 4 h au départ, 8 h avec les Provisions** (au lieu de 8 et 12 h) | Demande du concepteur : l’Abeille servira surtout à l’automatisation et à l’absence, il faut borner ce gain | Remplace les durées de D-42. Mesuré : rythme presque inchangé, seule la nuit dépasse 4 h |
| D-111 | Chaque amélioration de l’Établi et du Moulin **dit ce qu’elle augmente**, en quelques mots après ses chiffres | Demande du concepteur : « 0 % > 2 % » seul ne dit rien | Texte `effect` dans `config/` ; laissé vide seulement quand le nom suffit |
| D-112 | **Les vagues 11 à 20 sont le premier vrai mur** : 3 jours au moins, à 2 h par jour. PV toujours ×2,4 par vague de la 11 à la 22 ; Boss 7 allégé, car c’est la vague qui doit tenir | Demande du concepteur : vague 20 atteinte le premier jour | Simulé sur trois hasards : 3,7 à 4,3 jours. Après la vague 22, rien n’est encore réglé |
| D-113 | **Établi en Pommes : beaucoup de petits niveaux, prix ×1,3 à chaque fois** (Faux 40, Arrosage 25, Récolte 27). Force totale inchangée | Obelisk Miner, référence du concepteur : ×1,3 par niveau, jamais de saut | Règle à reprendre pour les cultures suivantes |
| D-114 | **Le million est un cap** : quantités de fruits réduites (prix de vente relevés d’autant), 9ᵉ case et derniers niveaux en Pommes à 1 million | Demande du concepteur : 1,5 million la première semaine ne voulait rien dire | Provisoire : à terme, 1 million doit devenir le **sommet de la vague 100**. À lisser quand toutes les mécaniques seront en place |
| D-115 | **Moulin lent et gourmand** : Farine 200 Blés en 10 min, prix plus raides, **Grande Cuve** (×2 par niveau). Une fournée prend au plus un quart d’une récolte | Demande du concepteur : il était fini trop vite et n’absorbait rien | Remplace les 36 Blés de D-62 et les valeurs de D-39 (200 → 120). Simulé : la moitié du Moulin vers le jour 7 |
| D-116 | **Frénésie : moitié des bonus sur une vague déjà battue** | Demande du concepteur : avancer doit rapporter plus que revenir | La raccourcir à 5 s ne changeait presque rien |
| D-117 | **Blé : 1, puis 1,5, puis 2…** par vague, au lieu de 1, 2, 3 | Demande du concepteur : trop de Blé trop tôt | Fruits : +10 % par vague |
| D-118 | **Aucun nouveau bonus ne multiplie les récoltes sans limite** | Les gains qui se multiplient sont la cause des nombres démesurés | Vaut pour toute mécanique à venir |
| D-119 | **Un nouveau système n’a pas à être fini tout de suite** : ses premiers niveaux aident à passer le mur du moment, les suivants attendent des vagues bien plus lointaines | Demande du concepteur | À vérifier par simulation pour chaque mécanique ajoutée : quelle part est achetée quand la suivante s’ouvre |
| D-120 | **Leçons de Boss en cartes de tutoriel** : image de l’objet, titre coloré selon la réponse attendue (frapper, fuir, se méfier), geste, puis « Bien joué ! ». **Ralenti et zoom réservés à ce qui est vraiment nouveau** : Bélier, Crapaud et Salamandre n’affichent plus qu’un mot pour leur point mobile | Retour de jeu : texte trop neutre, et points faibles expliqués une seconde fois au Boss suivant | Complète D-102 |
| D-121 | **Les Abeilles arrivent plus tôt** : Faucheuse et Ruche au **Boss 1**, Arroseuse au **Boss 5**, améliorations au **Boss 8**. La **Vigueur des Abeilles** quitte l’Établi pour la Ruche : payée en Pommes, 20 niveaux de +5 %, gardée au Prestige | Retour du concepteur : la première automatisation arrivait trop tard et le jeu semblait ne rien automatiser. Obelisk Miner donne son premier drone dès le tutoriel | Force de départ inchangée (D-108) : simulé, le Boss 5 tombe en 61 min au lieu de 77, puis le rythme se rejoint. Remplace les dates de D-22 et l’Établi de D-108 |
| D-122 | **Une mécanique est transversale, pas instantanée** : elle s’ouvre avec peu, son contenu grandit, et elle n’est jamais finie quand la suivante arrive. L’Établi passe de 17 à **9 améliorations** ; les autres vont au Moulin (Taille large, Terre humide, Faux) et au Marché (Lame Dorée, Récolte du Verger, Sens du commerce), où elles deviennent permanentes | Demande du concepteur : trop d’améliorations de Faux et d’arrosage à l’Établi | Simulé : à l’ouverture du Marché, Moulin à 45 % environ et Établi à 60 %. Le même bonus peut revenir ailleurs si l’ordre est cohérent. Remplace D-113 (prix ×1,3), et le lieu de D-33, D-35, D-46 et D-52. Les niveaux déplacés sont remboursés |
| D-123 | **Boutique : 10 niveaux au plus**, Perles en trop rendues. Les **postes du Moulin s’ouvrent avec des Perles** (50 à 500), le Boss 6 offre les 50 premières | Demande du concepteur : la Boutique est un coup de pouce parallèle, et les Perles ont besoin d’un usage | Sans ce cadeau, un joueur qui a vidé ses Perles attendrait plus d’une heure et demie devant le Moulin. Les postes déjà utilisés restent ouverts |
| D-124 | **Papillons à Perles dès le Boss 4** : 0,1 % par culture, +0,01 % par Boss, tirage séparé des autres Papillons | Demande du concepteur, sur le modèle des bombes à gemmes d’Obelisk Miner | Remplace la date de D-84 et D-90. Le Boss 11 porte le butin à 3 Perles |
| D-125 | **Les vagues avancent presque chaque jour après la 26** : cultures 5 fois plus résistantes (jusqu’à 75 fois à la vague 100), Boss d’autant plus faibles par rapport à leur vague. Boss 6 un tiers moins résistant | Le joueur attendait des jours devant un Boss, puis passait dix vagues d’un coup ; c’est aussi ce qui rendait brutale l’arrivée de l’Or et de l’Ambre | Simulé, joueur moyen : une vague tous les 1 à 4 jours en général, 10 jours d’attente au pire, Dragon au jour 165 |
| D-126 | **Environ un million de chaque culture au plus, jusqu’à la vague 100.** Les bonus de récolte **s’additionnent** au lieu de se multiplier, la récolte par vague monte d’un pas fixe, la Grande Cuve ajoute au lieu de doubler, et la part de la Glaneuse ne dépend plus de la force des Abeilles. Tous les prix de l’Établi, du Moulin, de la Grange, du Marché et de la Ruche sont refaits à cette échelle | Demande du concepteur (2026-12-31) : le million doit garder un sens pendant les six mois | Termine D-114, applique D-118, remplace D-86 pour les récoltes, l’Or et les produits. Dégâts, PV et Ambre gardent leurs grands nombres. Anciennes sauvegardes : stocks ramenés à 1 million (2000 par produit), améliorations gardées |
| D-127 | **Le début est resserré** : Boss 6 un tiers moins résistant, derniers niveaux en Pommes et cases 7 à 9 moins chers, vagues 15 à 18 plus douces | Demande du concepteur : les parties denses du début doivent être équilibrées. Simulé : jusqu’à 27 min sans rien acheter entre les vagues 15 et 18 | Le mur des vagues 11 à 20 reste (D-112) ; il se franchit avec plus d’achats |
| D-128 | **Le Village se bâtit** (2026-12-31) : le joueur défriche, choisit quoi construire et où, et voit les chantiers monter. Ouverture au **Boss 11**. Le convoi ne sert qu’à le nourrir. Ce qui est bâti **ne s’efface jamais**, ni au Prestige ni, plus tard, aux changements d’âge | Demande du concepteur : « que le village soit quelque chose que l’on construit » | Règle Q-30. Les vagues 36 à 100 sont durcies d’autant que la Forge aide (jusqu’à ×4) : vague 100 au jour 161, Dragon au jour 172. Suites prévues : habitants et ateliers, Commandes, Savoirs, monuments, âges |
| D-129 | **Chaque système évolue pour son propre compte** (2027-01-01) : ses améliorations le renforcent d’abord lui-même, payées avec ses ressources. La durée du jeu se mesure au **100 % de chaque système** ; les vagues sont des étapes qui ouvrent du contenu | Philosophie du concepteur. Simulé avant le Village : 59 % des améliorations achetées au jour 30 et 95 % au Dragon, les derniers mois n’étaient que des murs de PV | Le Village ne coûte pas d’Or ; ses bâtiments sont partagés en deux familles depuis D-131. Simulé, joueur moyen : 31 % en 6 jours, 55 % en un mois, 98 % après 7 mois. Les autres systèmes restent à étaler (Q-31) |
| D-130 | **L’Établi vend une ligne par culture** (2027-01-01) : 15 niveaux en Blé, puis 10 au plus par culture, ouverts par le niveau de cycle (Faux en Pommes au niveau 40) | Demande du concepteur : plus de 60 améliorations de Faux dans la même case | Chaque niveau de Faux après le Blé vaut ×1,3 au lieu de ×1,25, mais il y en a moins : la Faux en Pommes est deux fois moins forte qu’avant. La Mémoire des outils compte les lignes d’une même amélioration ensemble. Précise D-122 |
| D-131 | **Le Village a deux familles à parts égales** (2027-01-01) : cinq bâtiments pour lui seul, cinq pour la ferme, avec de **gros** bonus. Le début du jeu est affaibli pour leur laisser la place | Demande du concepteur, sur le modèle de la pêche et de l’archéologie d’Obelisk Miner : toute une partie du système doit améliorer le jeu de base | Précise D-129. Forge ×1,5 par niveau au lieu de ×1,15 ; Puits, Miellerie et Chapelle sont nouveaux. Simulé, joueur moyen : vague 20 au jour 5 à 6 (3 avant), vague 100 au jour 150, Dragon au jour 157. **Sans le Village, il est encore à la vague 60 au jour 190.** Réserve : après la vague 90, les stocks de Pommes et de Raisins montent à 10 ou 20 millions (D-126) ; l’Ours de Givre (Boss 20) est allégé, car l’occasionnel y restait 76 jours |
| D-132 | **Le Moulin s’ouvre culture après culture, jusqu’à la vague 100** (2027-01-01) : 23 améliorations et 10 postes, au lieu de 17 et 8. Nouveaux : Poêlée, Thé et six améliorations pour les trois dernières cultures | Demande du concepteur : il n’avait plus rien de neuf après la Pomme. Dans le Workshop d’Obelisk Miner, 37 améliorations s’ouvrent une à une, payées en trois lingots | À l’essai. Simulé, joueur moyen : 50 % à la vague 50, 82 % à la vague 80, 93 % à la vague 100 ; avant, tout était fini à la vague 72. Une amélioration déjà achetée reste visible. PV des vagues 55 à 80 allégés pour garder le rythme. Dans le sens de Q-31 |
| D-133 | **Rester longtemps sur le million, sans atteindre le milliard** avant la toute fin (2027-01-01). Dépasser le million en fin de partie n’est pas un défaut ; la Boutique finie tôt non plus | Précision du concepteur | Assouplit D-126. Simulé jusqu’au Dragon : 12 millions de Pommes, 88 millions de Champis et 85 millions de Raisins au plus |
| D-134 | **Les listes s’allongent peu à peu** (2027-01-01) : au Moulin, une ou deux améliorations apparaissent à la fois, de la vague 14 à la 83, selon la plus haute vague jamais atteinte ; un poste apparaît quand celui qui le nourrit est ouvert. À l’Établi, seule la prochaine ligne fermée est montrée | Demande du concepteur : pas de liste trop longue dès le début | `minWave` dans `config/mill.ts`. L’écran annonce la prochaine vague. Simulé : rythme inchangé |
| D-135 | **Le Combo ne dépasse jamais le nombre de cases** (2027-01-01) : +4 % par case, +8 % avec le Palier 1. Plus de plafond en % à part | Demande du concepteur : affaiblir le Combo au début, et lui laisser de quoi grandir avec la Grange | À 25 cases, rien ne change (+100 %, puis +200 %). Simulé, joueur moyen : vague 20 au jour 6 au lieu de 3, vague 100 au jour 158 au lieu de 149 |
| D-136 | **Les Paliers 3 et 4 du Prestige sont remplis** (2027-01-01) : huit améliorations de plus. Le Palier 3 sert le jeu à la main, le Palier 4 ce qui travaille pour le joueur | Demande du concepteur : ils n’en avaient que deux chacun, et le Combo affaibli au début devait avoir de quoi grandir | Simulé, joueur moyen : le Palier 3 se remplit entre les vagues 51 et 87, le Palier 4 entre les vagues 70 et 100. L’arrosage et les Papillons à Perles durent ainsi jusqu’au bout |
| D-137 | **Six nouvelles améliorations pour les Abeilles, une toutes les cinq vagues** (2027-01-01), de la 45 à la 70, en Or : Grosse goutte (deuxième case arrosée, 60 %), Double glanage (50 %), Dard critique (+30 %), Rosée fertile (+10 % de Géantes là où elle arrose), Attire-Papillons (Papillons à Perles sur les récoltes des Abeilles), Essaim royal (cadence +40 %) | Demande du concepteur : la Ruche doit tenir jusqu’aux vagues 70 à 80, juste avant l’XP des Abeilles | Simulé, joueur moyen : dernier niveau entre les vagues 72 et 90. L’Or trouve ainsi de quoi se dépenser. L’**XP des Abeilles**, vers la vague 80, reste à définir |
| D-138 | **Les Perles ouvrent les mécaniques annexes** (2027-01-01) : 7 améliorations du Moulin, 6 de la Ruche, les plans en briques et en pierre du Village. La chance de Papillon à Perles ne monte plus toute seule à chaque Boss : elle se gagne au Moulin, au Prestige, à la Ruche et au Village (Jardin à Papillons) | Demande du concepteur : les Perles s’entassaient sans usage | Remplace la hausse par Boss de D-124. Ce qui était déjà acheté reste ouvert. Simulé : le joueur moyen garde environ 4 000 Perles à la vague 100, l’occasionnel 1 000 à 2 000 ; l’**investi en garde encore environ 39 000**, à absorber plus tard. Vagues 14 à 20 un peu adoucies, pour compenser le Combo plafonné (D-135) |
| D-139 | **Dragon presque deux fois moins résistant** (2027-01-01), et un quatrième joueur simulé, **Journaux** : 2 h par jour en 12 sessions, 4 coups par seconde, réglé sur les parties réelles du 28 au 31 décembre | Le Combo plafonné (D-135) faisait attendre le Dragon 20 jours à la vague 100, contre 8 avant | Simulé, du moins au plus assidu : vague 100 aux jours 259, 167 (moyen), 157 (Journaux) et 140 ; Dragon aux jours 300, 175, 167 et 149. Les vraies parties s’arrêtent à la vague 15 : la suite du profil Journaux est une projection |
| D-140 | **Arbre de talents ouvert par le Renard** (2027-01-01), payé en **Trèfles de talent** : chaque Perle peut cacher un morceau, et 5 morceaux font 1 Trèfle, soit 1 point. Chance de 0,1 % par Perle au départ, 10 % au plus. Aucun point offert, pas d’anti-malchance, réserve sans limite, 1 000 points au plus pour un talent. Les talents s’ajoutent au fil de l’eau, sans total prévu | Demande du concepteur, sur le modèle des shards d’Obelisk Miner. Le tirage suit la Perle et non la culture fauchée, qui donnerait des centaines de milliers de morceaux | Le Renard ouvre donc deux systèmes, choix du concepteur. Prix de la Boutique et du Moulin, parts du Moulin et du Village **à éprouver**. Simulé, joueur moyen : premier Trèfle vers la deuxième semaine, 6 en un mois, 140 au jour 100, 660 à la vague 100. Rythme des vagues presque inchangé |
| D-142 | **L’arbre de talents a trois branches** (2027-01-01), Moisson, Nature et Fortune, chacune avec son décor, ses cases et ses flèches | Demande du concepteur : le style des arbres de World of Warcraft Classic | Nature et Fortune sont vides tant que leurs talents ne sont pas choisis. Noms et thèmes des branches **à confirmer** |
| D-143 | **Une rangée de talents s’ouvre après un minimum de Trèfles dépensés dans sa branche** (2027-01-01) : 5, 15, 30, 60, 100, 150 | Demande du concepteur, comme dans World of Warcraft Classic : pousser à choisir une branche | Seuils **à éprouver**. Les talents des rangées du dessus doivent pouvoir absorber ces Trèfles, un test le vérifie |
| D-144 | **Le trèfle se tire au clic sur la fiole** (2027-01-02), à 1 % au départ et 5 % à la Boutique ; le butin suit le nombre de Perles de la fiole. Remplace le tirage par Perle et le départ à 0,1 % de D-140 | Demande du concepteur : ce n’est pas la Perle qui donne la chance, et le butin doit grandir avec la réserve | Un morceau par Perle est une première valeur, **à éprouver**. Simulé, joueur moyen : 2 Trèfles au jour 7, 20 au jour 30, 170 au jour 100, 340 au jour 169. Presque rien avant la vague 20 |
| D-145 | **Dégâts de Faux II s’ouvre au niveau 30** (2027-01-02), au lieu de 40, et son premier niveau coûte 150 Pommes au lieu de 40. Le dernier reste à 20 000 | Validé par le concepteur : ses journaux montrent un creux entre le Renard et le Corbeau, la première Faux à 15/15 et plus rien à acheter pour elle. Il a déjà près de 300 Pommes avant le niveau 30 | Dégâts de la Faux et PV des Boss inchangés |
| D-146 | **Quantité récoltée II quitte l’Établi et devient le talent Récolte abondante** (2027-01-02) : 5 niveaux à +5 %, pour 2, 5, 15, 40 et 120 Trèfles, sous Lame affûtée. Les Pommes dépensées sont rendues | Validé par le concepteur : +2 % par niveau pour des Pommes que la Faux II réclame en même temps ; la simulation va aussi vite sans elle | Les lignes Citrouille, Champi et Lotus gardent leurs +2 % et deviennent II, III et IV. Précise D-130 |
| D-147 | **Élan prend la place de l’Éclaboussure à l’Établi** (2027-01-02) : dès le niveau 15, en Blé, 15 niveaux à +10 % (Combo de 2,4 à 6 s) au lieu de 10 à +5 %. L’Éclaboussure passe au niveau 30, en Pommes | Demande du concepteur : le Combo ne tenait pas d’une pousse à l’autre. Simulé à son rythme, vers les vagues 7 à 11 : 2,8 s entre deux pousses le plus souvent, 4 s au plus neuf fois sur dix | Le rythme des vagues ne bouge presque pas. Allonger la Frénésie reste une piste |
| D-148 | **Le Combo n’est plus limité au nombre de cases** (2027-01-02) : +2 % de récolte par combo au lieu de 4 %, jusqu’à +20 %. Le talent **Cadence** ajoute jusqu’à 2 % par combo | Demande du concepteur : D-135 avait mal compris. Au déblocage, le Combo retombe avant la repousse ; ce sont les améliorations, Élan à l’Établi en premier, qui permettent de le garder au maximum | Remplace D-135. Cadence et le Prestige dépassent les 20 % : 10 combos à 8 %, puis 25 avec Grand Combo (+200 %) |
| D-149 | **Les coups critiques s’ouvrent à l’Établi, avant le Moulin** (2027-01-02) : chance, 10 niveaux à +2 %, en Blé dès le niveau 22 ; puissance, 10 niveaux à +0,15, en Pommes puis en Baies dès le niveau 28. Au Moulin, la chance passe de 2,5 à 1,5 % par niveau et la puissance de 0,15 à 0,1 | Demande du concepteur : devant le Rat-Roi, la Faux II était le seul achat utile, alors que plusieurs systèmes étaient ouverts. Dans Obelisk Miner, critiques et dégâts en % s’ouvrent tôt à côté de la pioche | Première étape de D-141. Simulé, joueur moyen : Rat-Roi après 2 h 41 au lieu de 2 h 54, vague 100 au jour 159, Dragon au jour 168. **Éprouvé le 2027-01-02** par le concepteur : Rat-Roi battu en 58 s sur 60, Coup Critique au niveau 9, 33 min de jeu actif après le Corbeau. Son bond de résistance (×8 par rapport au Corbeau) reste donc en place |
| D-150 | **Chance de trèfle de 4 % au départ** (2027-01-02), au lieu de 1 % ; 6 % avec la Boutique au lieu de 5 %, 12 % au plus au lieu de 10 % | Validé par le concepteur : les Talents s’ouvrent au Renard mais restaient vides des jours entiers. Le premier Trèfle demande en moyenne 125 Perles au lieu de 500 | Précise D-144. Toujours aucun point offert ni anti-malchance. Simulé, joueur moyen : 3 Trèfles au jour 7, 38 au jour 30, 201 au jour 100, 389 à la vague 100 |

### À coder

| N° | Décision | Conséquence pour la suite |
|---|---|---|
| D-141 | **Dégâts à la Obelisk Miner** (2027-01-01) : `(base × (1 + somme des %) × multiplicateurs − armure) × critiques`, critiques en trois étages (crit, super, ultra), chacun exigeant le précédent, multiplicateurs cumulés. Montée de la Faux lissée entre les systèmes | PV des cultures et des Boss à refaire sur la même échelle. L’abandon des nombres gigantesques pour la Faux (D-86) reste à confirmer |

Décidées le 2026-12-28.

| N° | Décision | Conséquence pour la suite |
|---|---|---|
| D-23 | Les **cases 10 à 25** viennent des prochains paliers de Prestige | Chaque palier prévoit des cases |
| D-30 | La Zone 2 est le **premier mur** : **7 Boss**, du 6 au 12. Les Boss 6, 7 et 8 sont en place ; **Boss 12 = abeille du passé** (D-34) | Boss 9 = Papillons à Perles (D-84), Boss 10 et 11 à définir (Q-10) |
| D-34 | **Boss 12**, dernier de la Zone 2 : une **abeille qui récolte dans le passé**. Elle travaille sur le champ actuel, mais rapporte les ressources des paliers inférieurs | Trois cultures (Blé, Pomme, Baie) justifient alors le mécanisme ; le Blé reste à aller chercher en Zone 1 jusque-là |
| D-84 | Les **Papillons donnent des Perles dès le Boss 9** (décidé le 2026-12-29, remplace la date de D-26). La **Mine** prend leur place, **entre les vagues 41 et 60**. L’**effet principal** des Papillons n’arrive pas avant la **V.40 à 50** (10 à 15 %, D-26) | Trop loin pour ce que c’est ; ils donnent quelque chose à ramasser à chaque retour. Peu de Perles au départ : c’est aussi la monnaie vendue (D-18). Voir `GAME_MAP.md` |
| D-85 | **Cultures dorées vers la V.30** : récolte **×10** au départ, puis davantage. **Parcelles dorées** vers la V.61 à 80 : le joueur **choisit les cases**, pour préparer ses combos (décidé le 2026-12-29, précise D-28) | Relance les anciennes cultures et fait du champ un vrai choix | Lien avec l’XP de la Faucheuse (Q-20). À confirmer : une Géante dorée cumule-t-elle les deux (×5 et ×10, soit ×50) ? |
| D-86 | **Remplacée par D-126 pour les récoltes, l’Or et les produits.** Les **nombres deviennent gigantesques** en fin de jeu (tridécillions et au-delà), c’est un but assumé (2026-12-29) | L’explosion des chiffres fait partie du plaisir d’un incrémental | Gains et prix doivent croître par multiplication d’une vague à l’autre ; prévoir l’affichage au-delà des suffixes actuels |
| D-87 | **Aucun saut d’échelle** : une amélioration, une vague ou une mécanique ne fait jamais franchir d’un coup un palier de grandeur (100, 1000, 100 000, 1 million…). Le joueur les traverse un par un (2026-12-29) | Chaque palier doit être vécu : c’est toute la subtilité de l’équilibrage | Une Géante dorée à ×50 reste un coup de chance sur un plant ; c’est le **revenu moyen** qui se surveille |
| D-88 | **Affichage** repris d’Obelisk Miner : en entier jusqu’aux millions (1000, 100 000, 1 000 000), puis 1,23b (10⁹), t, q, qi, sx, sp, oc, no, dc, udc, ddc, tdc… jusqu’à nvdc (10⁶⁰). Toujours arrondi vers le bas (2026-12-29) | Familier aux joueurs du genre ; voir les millions défiler fait partie du plaisir | Au-delà de 10⁶³ : 1,50e63 |
| D-63 | **Ouverture déplacée par D-84.** Le **minage** s’ouvre au **Boss 9** et sert à **fabriquer des outils** permanents : de meilleures Faux et de meilleurs Arrosoirs, puis de nouveaux automatismes. L’outil fixe la **base** des dégâts, l’Établi la multiplie. Piste : chaque Faux double la base | En simulation, une Faux ×2 fait gagner environ une vague en Zone 2. Ne pas doubler les améliorations d’Abeille en Or (D-47) |
| D-43 | Les **objets restent précieux et limités**, jusqu’au moment où ils deviendront un levier pour franchir un mur | Ne pas multiplier leurs sources avant ce moment |

### Cap à long terme

| N° | Quand | Décision | À surveiller |
|---|---|---|---|
| D-26 | Vers la V.50 | **Perles avancées au Boss 9 par D-84.** Papillons à **10 à 15 %** par culture ; ils donnent des **Perles de Rosée**, des objets et des buffs | Butin à calibrer le moment venu : c’est aussi la monnaie vendue (D-18, D-29) |
| D-27 | V.80 et plus | **Papillons Dorés** (butin ×5) et **essaims** | Lisibilité de l’écran, butin cumulé |
| D-56 | V.70 à 80 | **Ouverture avancée au Boss 11 par D-128.** Un **Village** à part, avec une réputation. Des Contrats la feraient monter | Contenu à concevoir. Pistes : réputation permanente, récompenses qu’aucune monnaie n’achète |
| D-28 | V.61 à 80 | **Précisée par D-85.** **Parcelles dorées**, comme bonus général de récolte | Effet et source non définis |

## 6. Idées refusées

| Date | Idée | Raison |
|---|---|---|
| 2026-12-28 | Onglets de lieux en bas de l’écran à la place du hub | Ne supporte pas l’ajout de nombreux menus |
| 2026-12-28 | Grandes tuiles de 96 px dans le hub | « Beaucoup trop gros » : rester à 56 px, 4 par ligne |
| 2026-12-28 | Agrandir boutons et textes par principe | Tailles jugées correctes ; à revoir seulement après essai sur téléphone |
| 2026-12-29 | Dégâts réservés aux Boss (Établi en Pommes) | Effet trop unique |
| 2026-12-29 | Dégâts de l’Abeille à l’Établi | Préférer sa portée (D-44) |
| 2026-12-29 | Un Papillon donne parfois 2 objets (Moulin) | Les objets sont précieux (D-43) |
| 2026-12-28 | Séparer Rosée et Perle en deux monnaies | Une seule monnaie (D-29) |
| 2026-12-28 | Mettre les objets actifs en pause pendant l’absence | Le joueur choisit quand les activer (D-24) |
| 2026-12-28 | Garder du Blé en minorité en Zone 2 | Que des Pommes ; l’abeille du passé viendra compenser (D-34) |
| 2026-12-28 | Partager le stock de Papillons entre Moulin et Prestige | Le stock va jusqu’à 5 au Moulin seul (D-05) |
| 2026-12-29 | Défis proposés le 29/12 : Combo de 25 sous Sablier, 40 Géantes, vague 10 sans Abeille, Boss avec une Faux bridée, 500 Pommes sans vendre | N’ont pas plu. Un Défi devrait être efficace, demander du **jeu actif** et faire progresser **plusieurs systèmes à la fois** |
| 2026-12-29 | Contrats à 150 % d’Or, renouvelés toutes les 4 h | Trop d’attente pour trop peu |
| 2026-12-29 | Abeille qui ne rapporte que le Blé sur les vagues mélangées (8 et 9) | On ne bride pas une mécanique qui a du sens pour le joueur : on règle sa force (D-65) |
| 2026-12-30 | **Tonneau de Rosée** sur le champ, 8 Perles en 4 h (D-89, essayé puis retiré) | Jamais présenté au joueur, et ne servait pas à grand-chose |

## 7. Questions ouvertes

| N° | Question | Pourquoi elle compte |
|---|---|---|
| Q-10 | *Réglée par D-90.* Qu’ouvrent les **Boss 10 et 11** ? | Chaque Boss ouvre un système (§4) |
| Q-21 | À quoi sert la **Baie**, en plus de la vente ? À traiter avec les **vagues 21 à 30** | Blé et Pomme ont chacun leurs améliorations d’Établi et leurs recettes du Moulin |
| Q-20 | **XP des abeilles** : quel carburant, et quel bonus **nouveau** ? Piste : chance de **plants dorés** pour la Faucheuse (voir D-28). Trop tôt pour le carburant | L’Or donne déjà dégâts et cadence : l’XP ne doit pas faire doublon |
| Q-25 | Que faire des **objets en trop** en fin de partie ? | Le joueur simulé en garde plus de mille de chaque au Dragon : ils ne sont plus un choix |
| Q-24 | Comment jouer avec les **saisons**, le **choix des cultures** et leur **position** sur le champ ? | Donne une vraie stratégie aux 25 cases (D-23), et une suite aux parcelles dorées (D-85) |
| Q-22 | Recaler la **Lame Dorée** (25 → 10 niveaux ?) et les **améliorations en Pommes** | L’Établi à 10 niveaux donne environ 2 fois plus de Pommes par cycle. La Ruche est recalée par D-65 |
| Q-26 | Peut-on **déposer sa récolte à la Grange** au fur et à mesure, à l’abri du Prestige ? | Aujourd’hui, un Prestige efface ce qu’on épargne pour une case : 58 à 90 % du Blé des jours 1 à 8 se perd ainsi en simulation |
| Q-27 | ~~Rendre l’Abeille utile pendant qu’on joue~~ **Tranché** : son rôle est l’automatisation et l’absence | Un faible gain en jeu actif est accepté ; pas de pollen |
| Q-28 | Une **collection** façon cartes d’Obelisk Miner, sous quelle forme ? Trois pistes : **l’Herbier** (recommandé), une page par culture et six spécimens par page, chacun lié à une **façon de faucher** (à la main, par l’Abeille, Géante, en Combo, en Frénésie, sous une Rosée d’Abondance) ; **les Graines anciennes**, trouvées en fauchant puis plantées sur une case ; **l’Almanach**, des vignettes de Boss et de saisons gagnées par exploits. Ouverture proposée au **Boss 8**, début des Baies | Simulé, cinq jours séparent le Boss 8 du Marché sans grande nouveauté. Les bonus devront être bornés (D-118) et les doublons utiles tout le jeu. **À valider avant de coder** |
| Q-29 | De **petits gardiens** toutes les 2 ou 3 vagues entre deux Boss ? | Gardés pour la fin, après la mesure du nouveau rythme |
| Q-31 | Comment **étaler les anciens systèmes** pour que chacun ait sa propre durée (D-129) ? Simulé, joueur moyen : Boutique finie au jour 21 (accepté, D-133), Moulin étalé depuis (D-132), tout le reste sauf le Prestige et le Village au jour 153. Repère proposé : 25 % du jeu à 1 mois, 55 % à 3 mois, 80 % au Dragon, 100 % vers 8 à 9 mois, avec un pourcentage affiché par lieu | Sans cela, la fin du jeu n’a plus rien à vendre. Durée exacte du 100 % à confirmer |

`ROADMAP.md` date de la V1 : réserve d’idées, pas un plan.

---

## 8. Tenir ce document à jour

- **Mécanique modifiée** : corriger §1 à §3 dans le même commit que le code.
- **Décision prise** : ajouter une ligne en §5 (numéro suivant, date, raison) et retirer la question de §7.
- **Décision renversée** : ne pas l’effacer. Noter « Remplacée par D-xx » et ajouter la nouvelle.
- **Idée refusée** : une ligne en §6, avec la raison.
- **Raison inconnue** : écrire « non consigné », ne pas l’inventer.
