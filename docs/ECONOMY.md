# L’économie sur une page

**En place** : la Grange, les prix de l’Établi en Blé et en Pommes, et les Boss plus longs avec leurs leçons. Aussi : le premier mur (vagues 11 à 20) et le Moulin lent. Le Prestige doré reste à coder. Base : retour de jeu du 2026-12-30. Le champ, les Boss, les points faibles et la Frénésie restent.
Les **temps** sont la vraie décision ; les quantités de récolte en seront déduites par simulation.

## Les règles

1. **Un prix se pense en temps**, au revenu de la vague où l’achat doit se faire.
2. **Tout se multiplie** : les prix grimpent aussi vite que les gains, et les améliorations multiplient.
3. **Chaque récolte sert à trois endroits** : Établi (minutes), Moulin (heures), Grange (gros objectif).
4. **Une ancienne récolte sert toujours** : chaque case et chaque fournée avancée en redemande.

## Ce qu’on gagne aujourd’hui

**Mesures d’avant D-114** : les quantités de fruits ont été divisées depuis, à refaire quand toutes les mécaniques seront en place.

Récolte principale par minute de jeu actif, mesurée sur un joueur simulé moyen (2 h 30 par jour).

| Vagues | Jours | Récolte principale | Au début → à la fin |
|---|---|---|---|
| 1 à 10 | 1 | Blé | 40 → 400 |
| 10 à 20 | 1 | Pomme | 6 000 → 19 000 |
| 20 à 32 | 1 à 15 | Baie | 1,5 million → 130 millions |
| 32 à 46 | 15 à 39 | Citrouille | 1,2 → 62 milliards |
| 46 à 62 | 39 à 73 | Raisin | 5 000 → 70 000 milliards |
| 62 à 80 | 73 à 113 | Champi | 2,5 → 35 × 10¹⁵ |
| 80 à 100 | 113 à 169 | Lotus | 2,3 × 10¹⁹ → 3,1 × 10²² |

Un prix fixe est donc vite dérisoire. C’est la cause des récoltes en trop.

## Le Blé, du début à la fin

Un seul retour en arrière pour récolter 40 000 Blés suffit aujourd’hui à ne plus en manquer. Il doit rester utile pendant tout le jeu.

- **Établi** : 15 premiers niveaux de Faux, d’Arrosage et de Récolte, puis Géantes, Éclaboussure et Papillons. Derniers niveaux : 20 min de récolte.
- **Moulin** : Farine, donc aussi Pain et Chausson. Une fournée demande 200 Blés, et jusqu’à 200 000 au niveau 10 de la Grande Cuve.
- **Grange** : seul pour les cases 2 à 5, puis une part de toutes les suivantes.
- **Source ensuite** : premières vagues retraversées après un Prestige, puis Abeille Glaneuse (Boss 12). Revenir en arrière reste un choix utile.

## Où va chaque récolte

| Lieu | Rôle | Rythme d’un achat | Part visée des récoltes | Au Prestige |
|---|---|---|---|---|
| **Établi** | Actif, puissance du cycle | 30 s au début d’une série, 20 min à la fin | 50 % | Perdu |
| **Moulin** | Passif, en arrière-plan | 1 h à plusieurs jours | 25 % | Gardé |
| **Grange** | Grand objectif visible | 3 min, puis plusieurs heures | 25 % | Gardé |

**But mesurable** : moins de 20 % des récoltes perdues à un Prestige. Mesure après l’étape 1, sur quatre parties simulées :

| Perdu au Prestige | Avant | Maintenant |
|---|---|---|
| Pomme, jour 1 | 10 à 91 % | 1 à 6 % |
| Pomme, jours 1 à 8 | 95 à 99 % | 25 à 41 % |
| Blé, jours 1 à 8 | 84 à 99 % | 58 à 90 % |

Le but n’est donc pas atteint entre les jours 1 et 8 : le joueur fait plusieurs Prestiges par jour, et chacun efface ce qu’il épargnait pour une case. Après le jour 8, le Marché absorbe le surplus, avant comme après.

## La Grange

Ouverte par le **Bélier du Portail**, Boss de la vague 4, avant le Sanglier (le Combo demande deux cases). Prix dans `src/engine/config/barn.ts`.

| Cases | Payées en | Achat mesuré (joueur simulé moyen) |
|---|---|---|
| 2 et 3 | Blé | 4 et 8 min |
| 4 et 5 | Blé | 22 et 32 min |
| 6 à 9 | Pomme + Blé | 1 h de jeu, puis jours 1 à 3 |
| 10 à 13 | Baie + Pomme + Blé, **Or** dès la case 12 | Jours 3 à 18 |
| 14 à 17 | Citrouille, puis Raisin + Blé + Or | Jours 24 à 57 |
| 18 à 21 | Champi + Raisin + Blé + Or | Jours 78 à 112 |
| 22 à 25 | Lotus + Champi + Blé + Or | Jours 122 à 146 |

Plus tard, dans la Grange : le choix des **parcelles dorées**.

## Le Moulin

- **Fournées longues** : Farine et Compote 10 min, Pain 20 min, Tarte 30 min, Chausson et Confiture 1 h, Soupe 2 h, Sirop 4 h (fait).
- **Grande Cuve** (fait) : chaque niveau double les ingrédients **et** les produits d’une fournée. Une fournée prend au plus un quart d’une récolte : l’Établi et la Grange gardent leur part.
- **Séries reprises avec chaque nouveau produit** (fait) : le Moulin n’est jamais fini quand la suite s’ouvre.
- **Postes ouverts avec des Perles** (fait), de 50 à 500.

## Le Prestige

- Garde l’Aura, les dégâts, la récolte, l’arrosage, l’XP, les Géantes et le Combo.
- **Nouveau au Palier 1, Culture dorée** : 10 niveaux, de 0,1 % à 1 % de chance par culture ; récolte × 10.
  À 38 récoltes par minute, cela fait une dorée toutes les 26 min au début, toutes les 3 min au niveau 10. Récolte moyenne : +1 % à +9 %.
- **Palier 3** : la même amélioration continue, de 1 % à 7 %.

## Les Boss

- **Durée** (fait) : 1 min pour les Boss 1 à 6, puis 1 min 30. Les Boss 1 à 4 et 6 sont aussi plus résistants.
- **Première rencontre d’une mécanique** (fait) : au ralenti, avec son effet montré (pouce bloqué, Boss soigné).
- **Boss 13** ouvrait les cultures dorées : il ouvrirait les **parcelles dorées** dans la Grange (au lieu du Boss 18).

## À décider

1. Que débloque alors le **Boss 18** ?
2. Faut-il **déposer sa récolte à la Grange** au fur et à mesure, à l’abri du Prestige (Q-26) ?

## Ordre de construction

1. ~~Grange et prix en temps~~ (fait). 2. ~~Moulin et premier mur~~ (fait). 3. Prestige doré. 4. ~~Boss plus longs et leçons~~ (fait). Une partie jouable après chaque étape.
