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

Jour où le Boss de chaque vague est vaincu (ligne 100 : jour où la vague est atteinte). Occasionnel : 1 h par jour ; moyen : 2 h 30 ; assidu : 5 h.

| Vague | Occasionnel | Moyen | Assidu | Ce que le Boss de cette vague ouvre |
|---|---|---|---|---|
| 3 à 14 | Jours 1 à 5 | Jour 1 | Jour 1 | **Abeille Faucheuse**, Boutique, **Grange**, Combo et Frénésie, Papillons, Abeille Arroseuse, Moulin |
| 18 | 8,5 | 2,5 | 1,2 | **Prestige** |
| 22 | 12 | 4,5 | 2,5 | Améliorations des Abeilles |
| 26 | 19 | 9 | 6 | Marché et Or, trois améliorations permanentes |
| 30 | 26 | 13,5 | 9 | Palier 2 |
| 35 | 39 | 20 | 14 | Papillons : jusqu’à 3 Perles |
| 40 | 63 | 26 | 20 | Abeille Glaneuse |
| 45 | 90 | 35 | 29 | Cultures dorées |
| 50 | 118 | 53 | 42 | Palier 3 |
| 55 | 143 | 64 | 52 | Essaims de Papillons |
| 60 | 160 | 72 | 58 | Reine des Abeilles |
| 66 | 190 | 92 | 77 | Palier 4 |
| 72 | 222 | 105 | 90 | Plan du champ, parcelles dorées |
| 80 | plus de 250 | 131 | 117 | Papillons Dorés |
| 90 | plus de 250 | 152 | plus de 135 | Palier 5 |
| 100 | plus de 250 | 155 | plus de 135 |  |
| **Dragon vaincu** | plus de 250 | **165** | plus de 135 | Couronne d’Ambre |

Ces chiffres viennent de robots, pas de vraies personnes : une ou deux parties simulées par profil, mesurées le 2026-12-31 après le relais entre l’Établi, le Moulin et le Marché (D-122 à D-125). Le joueur moyen atteint la vague 100 et bat le Dragon dans la fenêtre visée (jours 145 à 190). L’occasionnel ne vise pas pendant les Boss : il attend 20 à 30 jours devant chacun à partir du Boss 12. Les vraies parties serviront à recaler `HP_CURVE` (`src/engine/config/field.ts`), le réglage qui fixe la vitesse d’avance.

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
