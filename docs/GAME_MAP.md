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
| 3 à 14 | Jours 1 et 2 | Jour 1 | Jour 1 | Boutique, Combo et Frénésie, Papillons, Ruche, Moulin |
| 18 | 1,5 | 0,5 | 0,3 | **Prestige** |
| 22 | 4 | 2 | 1 | Abeille Arroseuse |
| 26 | 10 | 5 | 3 | Marché et Or |
| 30 | 15 | 9 | 6 | Palier 2 |
| 35 | 29 | 20 | 13 | Papillons à Perles |
| 40 | 43 | 28 | 18 | Abeille Glaneuse |
| 45 | 59 | 38 | 24 | Cultures dorées |
| 50 | 78 | 52 | 33 | Palier 3 |
| 55 | 96 | 59 | 37 | Essaims de Papillons |
| 60 | 115 | 73 | 46 | Reine des Abeilles |
| 66 | 145 | 94 | 62 | Palier 4 |
| 72 | 162 | 105 | 67 | Plan du champ, parcelles dorées |
| 80 | 189 | 126 | 81 | Papillons Dorés |
| 90 | 208 | 141 | 93 | Palier 5, les 25 cases |
| 100 | 231 | 155 | 105 | |
| **Dragon vaincu** | **251** | **167** | **114** | Couronne d’Ambre |

Ces chiffres viennent de robots, pas de vraies personnes. Deux robots écrits séparément, avec des façons différentes de faire des Prestiges, battent le Dragon entre les jours 165 et 169 en jeu moyen. Les premières vraies parties serviront à recaler `HP_CURVE` (`src/engine/config/field.ts`), le réglage qui fixe la vitesse d’avance.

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
