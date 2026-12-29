# Carte du jeu — vagues 1 à 100

**Proposition du 2026-12-29, à valider.** Une page pour décider avant de coder. Les règles déjà en place et les décisions restent dans `GAME_DESIGN.md`. Les dates visent le joueur moyen (2 à 3 h par jour).

## Le cœur : le tour de la ferme

> J’ouvre le jeu, je ramasse ce qui est prêt, j’améliore, je relance tout, et ma vague avance.

Ce tour doit valoir le coup après 10 min, 1 h, 4 h ou une nuit, et tenir en 2 à 5 min. Rester plus longtemps est un choix, jamais une obligation.

| Je reviens après | Prêt aujourd’hui | Manque |
|---|---|---|
| 2 à 10 min | Rosée (pleine en 10 min au plus) | |
| 1 à 4 h | Récoltes de l’Abeille, Moulin, Papillons gardés | **Aucun rendez-vous propre** : 4 h ne donnent pas plus de Perles que 10 min |
| 8 à 12 h | Même chose, en plus grand | Une récompense de nuit |
| 1 jour | | Rien |

## Règles d’entrée d’une mécanique

Elle doit répondre oui aux quatre questions, sinon elle n’entre pas.
1. A-t-elle quelque chose à **ramasser ou relancer** pendant le tour ?
2. Fait-elle avancer la **vague**, directement ou par une ancienne mécanique ?
3. Crée-t-elle une **décision nouvelle**, et pas seulement un pourcentage ?
4. A-t-elle une **étape nouvelle dans chaque zone** jusqu’à la vague 100 ?

À la vague 20, une mécanique devrait en être à 10 ou 20 % de son contenu.

## Les cinq zones

| | Zone A, V.1–20 | Zone B, V.21–40 | Zone C, V.41–60 | Zone D, V.61–80 | Zone E, V.81–100 |
|---|---|---|---|---|---|
| **Durée** | Mois 1 | Jours 30 à 65 | Jours 65 à 100 | Jours 100 à 140 | Jours 140 à 180 |
| **Nouveauté forte** | Boss 1 à 12 | Familiers | Mine | Village (D-56) | Papillons Dorés, essaims (D-27) |
| **Prestige** | Paliers 1 et 2, 9 cases | Palier 3, 13 cases | Palier 4, 17 cases | Palier 5, 21 cases | Palier 6, 25 cases |
| **Champ** | Géantes (×5) | **Cultures dorées** vers la V.30 : récolte ×10 au départ (D-85) | Dorées plus fréquentes et plus fortes | **Parcelles dorées** : le joueur choisit les cases (D-85) | Plan de champ complet |
| **Moulin** | Blé, Pomme | Recettes de Baie | Nouvelle culture | Commandes du Village | Recettes finales |
| **Abeilles** | Faucheuse, Arroseuse, passé | Leur XP (Q-20) | Quatrième abeille | Rôles à choisir | Reine |
| **Papillons** | Boss 9 : quelques Perles, effet léger | Un peu plus fréquents, effet léger | **Vrai levier dès la V.40 à 50** : 10 à 15 % par culture, Perles et buffs (D-26) | Attirés par le Village | Papillons Dorés, essaims |
| **Mine** | | | Premiers outils | Automatismes, outils du Village | Outils finaux |
| **Défis (50)** | 10 | 10 | 10 | 10 | 10 |
| **Cartes (50)** | 10 | 10 | 10 | 10 | 10 |
| **Familiers (12)** | | 3 | 3 | 3 | 3 |

Le détail des zones C à E n’est qu’une direction : on le décide en y arrivant, d’après les parties réelles. Une zone 6 peut s’ajouter sans rien refaire.

**Saisons, choix des cultures et positions** (Q-24) : à concevoir, sans date. Les parcelles dorées en sont la première brique.

**Échelle** (D-86) : on finit avec des nombres gigantesques. Les gains par vague devront donc être multipliés, et non augmentés d’un cran comme aujourd’hui. Mais **jamais de saut d’échelle** (D-87) : 100, 1000, 100 000, 1 million se franchissent un par un.

**Boss restants de la Zone A**, un système chacun : 9 = Papillons à Perles (D-84), 10 = Défis, 11 = Cartes (réponses proposées à Q-10), 12 = abeille du passé (D-34).

## Ordre de travail

Un ajout à la fois, en version courte, joué 2 ou 3 jours avant le suivant. On garde, on refait ou on jette.
1. **Le rendez-vous de 4 h** : le Tonneau de Rosée, sur le champ, plein en 4 h (D-89, **à l’essai**). Butin modeste, car les Perles seront vendues (D-18).
2. **Le tour en un coup d’œil** : voir sur le champ ce qui est prêt, sans ouvrir de menu.
3. **Les Papillons à Perles** (Boss 9) : un petit plus à ramasser, pas un levier avant la V.40 à 50.
4. **Les 10 premiers Défis** (Boss 10), puis les 10 premières Cartes (Boss 11).

Le simulateur sert ensuite à repérer les murs et les abus. Il ne choisit pas le contenu.
