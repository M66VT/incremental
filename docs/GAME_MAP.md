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
| 3 à 14 | Jours 1 à 5 | Jour 1 | Jour 1 | **Abeille Faucheuse**, Boutique, **Grange**, Combo et Frénésie, Papillons, **Talents**, Abeille Arroseuse, Moulin |
| 18 | 8 | 2 | 1 | **Prestige** |
| 22 | 14 | 6 | 3 | Améliorations des Abeilles |
| 26 | 16 | 8 | 4 | Marché et Or, trois améliorations permanentes |
| 30 | 22 | 11 | 5 | Palier 2 |
| 35 | 31 | 19 | 10 | **Village** ; Papillons : jusqu’à 3 Perles |
| 40 | 41 | 24 | 14 | Débloque l’Abeille Glaneuse |
| 45 | 67 | 38 | 28 | Débloque les cultures dorées |
| 50 | 95 | 56 | 39 | Palier 3 |
| 55 | 111 | 76 | 55 | Essaims de Papillons |
| 60 | 143 | 91 | 67 | Reine des Abeilles |
| 66 | 168 | 106 | 83 | Palier 4 |
| 72 | 186 | 124 | 97 | Plan du champ, parcelles dorées |
| 80 | 198 | 136 | 108 | Papillons Dorés |
| 90 | 228 | 154 | 120 | Palier 5 |
| 100 | 230 | 159 | 129 |  |
| **Dragon vaincu** | 261 | **168** | 135 | Couronne d’Ambre |

Ces chiffres viennent de robots, pas de vraies personnes : une partie simulée par profil, mesurée le 2027-01-02 avec l’arbre de talents (D-140) et les critiques à l’Établi (D-149). Le joueur moyen atteint la vague 100 et bat le Dragon dans la fenêtre visée (jours 145 à 190). L’occasionnel ne vise pas pendant les Boss : il attend 2 à 5 semaines entre deux Boss à partir du Boss 13, puis un mois avant le Dragon. Les vraies parties serviront à recaler `HP_CURVE` (`src/engine/config/field.ts`), le réglage qui fixe la vitesse d’avance.

## Règles d’entrée d’une nouvelle mécanique

Elle doit répondre oui aux quatre questions, sinon elle n’entre pas.
1. A-t-elle quelque chose à **ramasser ou relancer** pendant le tour ?
2. Fait-elle avancer la **vague**, directement ou par une ancienne mécanique ?
3. Crée-t-elle une **décision nouvelle**, et pas seulement un pourcentage ?
4. A-t-elle une **étape nouvelle** jusqu’à la vague 100 ?

**Échelle** : les récoltes restent autour du million (D-126), seuls les dégâts et l’Ambre deviennent gigantesques, et **jamais de saut d’échelle** (D-87).

## Pistes pour la suite

- **Objets** : en fin de partie, le stock dépasse largement ce qu’on peut utiliser. Leur trouver un second usage.
- **Défis, Cartes, Familiers, Mine** : idées de l’ancienne carte, non retenues dans la refonte pour garder un jeu lisible.
- **Saisons et choix des cultures** (Q-24) : le Plan du champ en est la première brique.
