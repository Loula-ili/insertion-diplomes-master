# Que deviennent les diplômés ?

**Insertion professionnelle après un master universitaire en France : quelles disciplines mènent le plus vite à un emploi stable ?**

Projet du cours *Visualisation interactive de données*, M2, Université Lyon 1, 2026-2027.
Groupe : Ilicia, Yasmina.

> Comment pourrait-on permettre à un étudiant de licence qui choisit son master de comparer la vitesse d'accès à un emploi stable selon les disciplines ?

## Le projet

La visualisation permet à un étudiant de licence de voir, discipline par discipline, comment la part de diplômés de master en emploi stable (CDI ou fonction publique, parmi les salariés) évolue de 6 à 30 mois après le diplôme. Elle comprend trois vues :

- **Vue d'ensemble** : une carte de chaleur de toutes les disciplines à tous les délais.
- **Départ et arrivée** : le niveau de chaque discipline à 6 mois et à 30 mois, avec sa progression.
- **Vue détail** : la courbe de sa discipline, comparée à une autre discipline et à la moyenne des masters, avec un seuil de 70 %.

Un clic sur une discipline dans les vues d'ensemble ouvre la vue détail.

## Liens

- **Site en ligne** : https://loula-ili.github.io/insertion-diplomes-master/ *(bientôt disponible)*
- **Document de cadrage et esquisses** : [Wiki](https://github.com/Loula-ili/insertion-diplomes-master/wiki/Document-de-cadrage)

## Données

- [InserSup (MESR-SIES)](https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-insersup) : insertion des diplômés à 6, 12, 18, 24 et 30 mois, par discipline et par établissement. Licence Ouverte Etalab 2.0.
- [Enquête Insertion professionnelle des diplômés de Master (MESR)](https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-insertion_professionnelle-master/) : source complémentaire.

## Technologies

D3.js, préparation des données en Python, site publié avec GitHub Pages.
