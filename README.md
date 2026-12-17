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

## Lancer en local

```sh
python -m http.server 8000
```

puis aller sur http://localhost:8000 (il faut un serveur à cause de `d3.json`)

## Fichiers

- `index.html`, `css/style.css`
- `js/main.js` : charge les données et lance les vues (on n'y touche plus)
- Ilicia : `js/domaines.js` (niveau 1), `js/petits-multiples.js` (niveaux 2 et 3), `js/vue-c.js`, `scripts/prepare_data.py`, `data/insersup.json`
- Yasmina : `js/navigation.js`, `js/vue-b.js`, `js/detail.js` (vue A + fiche Hcéres), `data/parcours.json`, `data/hceres.json`

Chacune travaille sur sa branche (`ilicia` / `yasmina`) et ne modifie que ses fichiers. Dans `style.css` il y a un bloc par vue.

## Navigation

- niveau 1 : les 4 domaines (STS, DEG, LLA, SHS)
- niveau 2 : clic sur un domaine -> petits multiples des masters (ou vue B / vue C)
- niveau 3 : clic sur Informatique -> petits multiples des parcours (ID3D, Data Science, IA...)
- vue A : clic sur un master ou un parcours -> courbe en grand avec le seuil de 70 %, une comparaison, la moyenne et la fiche Hcéres

## Événements entre les vues

Les vues ne s'appellent pas entre elles, elles passent par des événements sur `document` avec `emettre(nom, detail)` (dans `main.js`) :

- `niveau:select` : `{ niveau: "domaines" | "domaine" | "master" | "parcours", id: "sts" }`
- `indicateur:change` : `{ indicateur: "stable" | "salarie" | "salaire" }`
- `vue:change` : `{ vue: "petits-multiples" | "b" | "c" }`

`main.js` met à jour `APP.etat` (niveau, domaine, master, parcours, indicateur, vue) avant les vues.
Fonctions dispo : `APP.trouverDomaine`, `APP.trouverMaster`, `APP.listeParcours`, `APP.trouverParcours`, `APP.vueActive`.

```js
document.addEventListener("niveau:select", e => {
  console.log(e.detail); // { niveau: "domaine", id: "sts" }
});
```

## Données

Taux d'emploi stable = part des CDI et emplois de la fonction publique **parmi les diplômés salariés en France** (pas parmi tous les diplômés). Les « nd » (moins de 20 sortants) sont mis à `null`.

`data/insersup.json` :

```json
{
  "source": "InserSup (MESR-SIES), édition 2026_S1, masters LMD, promotion 2022, niveau national",
  "delais": [6, 12, 18, 24, 30],
  "domaines": [
    { "id": "sts", "nom": "Sciences, technologies, santé",
      "stable": [68, 75, 80, 82, 84], "salarie": [null, null, null, null, null],
      "salaire_median_18": 2414,
      "masters": [
        { "id": "informatique", "nom": "Informatique", "sortants": 3988,
          "stable": [88.9, 92.1, 93.3, 93.8, 94.3], "salarie": [62.1, null, null, null, 71.7],
          "salaire_median_18": 2550, "parcours_disponibles": true }
      ] }
  ]
}
```

- les valeurs des domaines sont de vrais chiffres InserSup : moyenne des lignes établissement x master (promo 2022, édition 2026_S1) pondérée par le nombre de sortants. `prepare_data.py` les recalculera pour vérifier.
- masters : lignes nationales (`uo_lib = "National"`). Pour l'instant il n'y a que 8 masters de STS, le script ajoutera les autres.

`data/parcours.json` : **fictif** pour l'instant (`"fictif": true`), en attendant les chiffres de la scolarité. Le site affiche « données d'exemple » à côté.

`data/hceres.json` : vide pour l'instant, une entrée ressemblera à :

```json
{ "master_id": "informatique", "etablissement": "Université Claude Bernard Lyon 1",
  "parcours": ["ID3D", "Data Science", "Intelligence artificielle"],
  "avis": "...", "annee": 2021, "lien_rapport": "https://www.hceres.fr/..." }
```
