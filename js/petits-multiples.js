// petits-multiples.js - Ilicia
// niveau 2 : un mini graphique par master du domaine choisi
// niveau 3 (clic sur Informatique) : fiche OVE Lyon 1 + un mini graphique par etablissement
// tous a la meme echelle (0 a 100 %) avec le seuil de 70 %

let nombreAffiches = 12; // combien de masters on affiche (bouton voir plus)
let domaineAffiche = null; // pour revenir a 12 quand on change de domaine

// donnees du niveau 3, chargees ici (pas dans main.js)
let informatiqueUniversites = null; // data/informatique-universites.json
let ficheOve = null; // data/lyon1-ove.json

function initPetitsMultiples() {
  // une seule infobulle pour tous les mini graphiques
  d3.select("body").append("div").attr("id", "infobulle");

  document.addEventListener("niveau:select", () => dessinerPetitsMultiples());
  document.addEventListener("indicateur:change", () => dessinerPetitsMultiples());
  document.addEventListener("vue:change", () => dessinerPetitsMultiples());

  Promise.all([
    d3.json("data/informatique-universites.json"),
    d3.json("data/lyon1-ove.json")
  ]).then(([universites, ove]) => {
    informatiqueUniversites = universites;
    ficheOve = ove;
    dessinerPetitsMultiples(); // on redessine si on etait deja au niveau 3
  });

  dessinerPetitsMultiples();
}

function dessinerPetitsMultiples() {
  const active = APP.vueActive();
  if (active === "petits-multiples") dessinerMasters();
  if (active === "parcours") dessinerParcours();
}

// niveau 2
function dessinerMasters() {
  const domaine = APP.trouverDomaine(APP.etat.domaine);

  if (domaine.id !== domaineAffiche) {
    nombreAffiches = 12;
    domaineAffiche = domaine.id;
  }

  // les masters sont deja tries du plus grand au plus petit dans prepare_data.py
  const masters = domaine.masters;

  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("h2").text(domaine.nom + " : " + masters.length + " masters");
  zone.append("p").attr("class", "titre-indicateur").text(titreIndicateur(APP.etat.indicateur));

  const grille = zone.append("div").attr("class", "grille-mini");
  for (let i = 0; i < nombreAffiches && i < masters.length; i++) {
    dessinerMiniGraphique(grille, masters[i], "master");
  }

  if (nombreAffiches < masters.length) {
    zone.append("button")
      .attr("class", "voir-plus")
      .text("Voir plus (" + (masters.length - nombreAffiches) + " autres masters)")
      .on("click", () => {
        nombreAffiches = nombreAffiches + 12;
        dessinerMasters();
      });
  }
}

// niveau 3 : master Informatique
function dessinerParcours() {
  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("h2").text("Master Informatique");

  // les fichiers ne sont pas encore charges
  if (informatiqueUniversites === null || ficheOve === null) {
    zone.append("p").text("Chargement...");
    return;
  }

  dessinerFicheOve(zone);

  zone.append("h3").text("Master Informatique par établissement (InserSup, promotion 2022)");
  zone.append("p").attr("class", "titre-indicateur").text(titreIndicateur(APP.etat.indicateur));

  // Lyon 1 en premier, puis les autres (deja tries par effectif dans prepare_data.py)
  const grille = zone.append("div").attr("class", "grille-mini");
  informatiqueUniversites.etablissements.forEach(etab => {
    if (etab.lyon1) dessinerMiniGraphique(grille, etab, "etablissement");
  });
  informatiqueUniversites.etablissements.forEach(etab => {
    if (!etab.lyon1) dessinerMiniGraphique(grille, etab, "etablissement");
  });

  zone.append("p").attr("class", "source").text("Source : " + informatiqueUniversites.source
    + ". Établissements avec au moins 30 diplômés.");
}

// fiche Lyon 1 avec les chiffres de l'OVE
function dessinerFicheOve(zone) {
  const fiche = zone.append("div").attr("class", "fiche-ove");
  fiche.append("h3").text("Lyon 1 : parcours du master Informatique");
  fiche.append("p").text("Promotion " + ficheOve.promo + ", " + ficheOve.delai);

  // tableau des parcours
  const tableau = fiche.append("table");
  const entete = tableau.append("tr");
  entete.append("th").text("Parcours");
  entete.append("th").text("Diplômés");
  entete.append("th").text("Répondants");

  ficheOve.parcours.forEach(p => {
    const ligne = tableau.append("tr");
    ligne.append("td").text(p.nom);
    ligne.append("td").text(p.diplomes);
    ligne.append("td").text(p.repondants);
  });

  const total = tableau.append("tr").attr("class", "total");
  total.append("td").text("Total");
  total.append("td").text(ficheOve.total.diplomes);
  total.append("td").text(ficheOve.total.repondants);

  // chiffres de toute la mention (pas par parcours)
  fiche.append("p").attr("class", "titre-indicateur").text("Résultats de la mention (tous parcours)");
  const liste = fiche.append("ul");
  liste.append("li").text(ficheOve.mention.emploi_hors_poursuite + " % en emploi : "
    + ficheOve.precisions.emploi_hors_poursuite);
  liste.append("li").text(ficheOve.mention.cdi + " % en CDI : " + ficheOve.precisions.cdi);
  liste.append("li").text(ficheOve.mention.salaire_net_median + " € de salaire médian : "
    + ficheOve.precisions.salaire_net_median);
  liste.append("li").text(ficheOve.mention.auvergne_rhone_alpes + " % en Auvergne-Rhône-Alpes : "
    + ficheOve.precisions.auvergne_rhone_alpes);

  const source = fiche.append("p").attr("class", "source");
  source.append("span").text("Source : ");
  source.append("a").attr("href", ficheOve.lien).attr("target", "_blank").text(ficheOve.source);
}

// un mini graphique pour un master ou un etablissement
// type = "master" (cliquable) ou "etablissement" (pas cliquable)
function dessinerMiniGraphique(grille, element, type) {
  const indicateur = APP.etat.indicateur;

  const carte = grille.append("div").attr("class", "mini");

  // couleur de la courbe : "normale" (bleu) quand rien n'est choisi,
  // "choisie" (orange) pour le master choisi, "grisee" pour les autres
  let couleur = "normale";

  if (type === "master") {
    carte.attr("class", "mini cliquable");
    carte.on("click", () => emettre("niveau:select", { niveau: "master", id: element.id }));
    if (APP.etat.master !== null) {
      if (element.id === APP.etat.master) {
        couleur = "choisie";
        carte.attr("class", "mini cliquable choisi");
        carte.append("div").attr("class", "badge badge-choisi").text("Master choisi");
      } else {
        couleur = "grisee";
      }
    }
  } else {
    // etablissements du niveau 3 : pas cliquables
    if (element.lyon1) {
      carte.attr("class", "mini lyon1");
      carte.append("div").attr("class", "badge badge-lyon1").text("Lyon 1");
    }
  }

  carte.append("div").attr("class", "mini-titre").text(element.nom);
  if (element.sortants !== null) {
    carte.append("div").attr("class", "mini-effectif").text(element.sortants + " diplômés");
  }
  if (element.sortants !== null && element.sortants < 50) {
    carte.append("div").attr("class", "avertissement").text("⚠ Moins de 50 diplômés");
  }

  // salaire : une seule valeur, on l'ecrit
  if (indicateur === "salaire") {
    const salaire = element.salaire_median_18;
    if (!salaire) {
      carte.attr("class", carte.attr("class") + " non-diffuse");
      carte.append("p").text("salaire non diffusé");
    } else {
      carte.append("p").attr("class", "chiffre-salaire").text(salaire + " €");
    }
    return;
  }

  const valeurs = element[indicateur];

  // on compte les valeurs connues, si 0 -> case grisee
  let nbConnues = 0;
  for (let i = 0; i < valeurs.length; i++) {
    if (valeurs[i] !== null) nbConnues++;
  }
  if (nbConnues === 0) {
    carte.attr("class", carte.attr("class") + " non-diffuse");
    carte.append("p").text("données non diffusées (moins de 20 diplômés)");
    return;
  }

  const largeur = 200;
  const hauteur = 110;
  const marge = { haut: 8, droite: 16, bas: 20, gauche: 28 };

  // meme echelle pour tous les mini graphiques
  const x = d3.scaleLinear().domain([6, 30]).range([marge.gauche, largeur - marge.droite]);
  const y = d3.scaleLinear().domain([0, 100]).range([hauteur - marge.bas, marge.haut]);

  const points = []; // pour la courbe
  const pointsConnus = []; // pour les ronds (sans les null)
  for (let i = 0; i < APP.data.delais.length; i++) {
    const point = { delai: APP.data.delais[i], valeur: valeurs[i] };
    points.push(point);
    if (valeurs[i] !== null) pointsConnus.push(point);
  }

  const svg = carte.append("svg").attr("width", largeur).attr("height", hauteur);

  svg.append("g")
    .attr("transform", "translate(0," + (hauteur - marge.bas) + ")")
    .call(d3.axisBottom(x).tickValues(APP.data.delais).tickFormat(d => d + "m"));
  svg.append("g")
    .attr("transform", "translate(" + marge.gauche + ",0)")
    .call(d3.axisLeft(y).tickValues([0, 50, 100]));

  // seuil de 70 %
  svg.append("line")
    .attr("class", "seuil")
    .attr("x1", marge.gauche)
    .attr("x2", largeur - marge.droite)
    .attr("y1", y(70))
    .attr("y2", y(70));

  const ligne = d3.line()
    .defined(p => p.valeur !== null)
    .x(p => x(p.delai))
    .y(p => y(p.valeur));

  svg.append("path")
    .datum(points)
    .attr("class", "courbe " + couleur)
    .attr("d", ligne);

  // points + infobulle au survol
  const infobulle = d3.select("#infobulle");
  svg.selectAll("circle")
    .data(pointsConnus)
    .join("circle")
    .attr("class", "point " + couleur)
    .attr("cx", p => x(p.delai))
    .attr("cy", p => y(p.valeur))
    .attr("r", 4)
    .on("mouseover", (event, p) => {
      infobulle
        .style("display", "block")
        .html("<strong>" + element.nom + "</strong><br>" + p.delai + " mois : " + p.valeur + " %");
    })
    .on("mousemove", event => {
      infobulle
        .style("left", (event.pageX + 12) + "px")
        .style("top", (event.pageY - 10) + "px");
    })
    .on("mouseout", () => {
      infobulle.style("display", "none");
    });
}
