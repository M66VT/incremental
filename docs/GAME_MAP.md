# Carte du jeu — vagues 1 à 100

Le parcours du jeu tel qu’il est depuis la refonte du 2026-12-30, avec son rythme **mesuré par des joueurs simulés**. Les règles et les décisions sont dans `GAME_DESIGN.md`.

## Le cœur

> J’ouvre le jeu, je ramasse ce qui est prêt, je fauche jusqu’à la Frénésie, j’améliore, je bats le Boss, ma vague avance.

| Je reviens après | Ce qui m’attend |
|---|---|
| 10 min | Fiole de Rosée pleine |
| 1 à 4 h | Récoltes des Abeilles, Moulin, Papillons gardés, Ambre un peu plus mûr |
| Une nuit | La même chose en plus grand |
| 1 jour | **Ambre mûr** : le bon moment pour un Prestige |

## Le parcours

Jour où chaque vague est atteinte. Occasionnel : 1 h par jour ; moyen : 2 h 30 ; assidu : 5 h.

| Vague | Occasionnel | Moyen | Assidu | Ce que le Boss de cette vague ouvre |
|---|---|---|---|---|
| 3 à 14 | Jours 1 et 2 | Jour 1 | Jour 1 | **Abeille Faucheuse**, Boutique, **Grange**, Combo et Frénésie, Papillons, Abeille Arroseuse, Moulin |
| 18 | 1,3 | 0,3 | 0,1 | **Prestige** |
| 22 | 5 | 1,5 | 0,4 | Améliorations des Abeilles |
| 26 | 13 | 6 | 2,5 | Marché et Or, trois améliorations permanentes |
| 30 | 25 | 11 | 6 | Palier 2 |
| 35 | 37 | 19 | 11 | Papillons : jusqu’à 3 Perles |
| 40 | 49 | 25 | 15 | Abeille Glaneuse |
| 45 | 70 | 33 | 22 | Cultures dorées |
| 50 | 84 | 43 | 29 | Palier 3 |
| 55 | 99 | 50 | 33 | Essaims de Papillons |
| 60 | 143 | 60 | 42 | Reine des Abeilles |
| 66 | 166 | 72 | 50 | Palier 4 |
| 72 | 188 | 82 | 56 | Plan du champ, parcelles dorées |
| 80 | 256 | 102 | 68 | Papillons Dorés |
| 90 | 284 | 118 | 77 | Palier 5 |
| 100 | plus de 330 | 137 | 87 | |
| **Dragon vaincu** | **plus de 330** | **154** | **95** | Couronne d’Ambre |

Ces chiffres viennent de robots, pas de vraies personnes : deux à quatre parties simulées par profil, mesurées avec la Grange. Le joueur moyen atteint la vague 100 un peu avant la fenêtre visée (jours 145 à 190), et l’occasionnel est bien trop lent après la vague 55. Le rythme sera recalé après le Moulin et les cultures dorées. Les premières vraies parties serviront à recaler `HP_CURVE` (`src/engine/config/field.ts`), le réglage qui fixe la vitesse d’avance.

## Règles d’entrée d’une nouvelle mécanique

Elle doit répondre oui aux quatre questions, sinon elle n’entre pas.
1. A-t-elle quelque chose à **ramasser ou relancer** pendant le tour ?
2. Fait-elle avancer la **vague**, directement ou par une ancienne mécanique ?
3. Crée-t-elle une **décision nouvelle**, et pas seulement un pourcentage ?
4. A-t-elle une **étape nouvelle** jusqu’à la vague 100 ?

**Échelle** : on finit avec des nombres gigantesques (D-86), mais **jamais de saut d’échelle** (D-87).

## Pistes pour la suite

- **Objets** : en fin de partie, le stock dépasse largement ce qu’on peut utiliser. Leur trouver un second usage.
- **Défis, Cartes, Familiers, Mine, Village** : idées de l’ancienne carte, non retenues dans la refonte pour garder un jeu lisible.
- **Saisons et choix des cultures** (Q-24) : le Plan du champ en est la première brique.
