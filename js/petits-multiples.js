// petits-multiples.js - Ilicia
// niveau 2 : un mini graphique par master du domaine choisi
// niveau 3 : un mini graphique par parcours (Informatique, donnees fictives pour l'instant)
// tous a la meme echelle (0 a 100 %) avec le seuil de 70 %

let nombreAffiches = 12; // combien de masters on affiche (bouton voir plus)
let domaineAffiche = null; // pour revenir a 12 quand on change de domaine

function initPetitsMultiples() {
  // une seule infobulle pour tous les mini graphiques
  d3.select("body").append("div").attr("id", "infobulle");

  document.addEventListener("niveau:select", () => dessinerPetitsMultiples());
  document.addEventListener("indicateur:change", () => dessinerPetitsMultiples());
  document.addEventListener("vue:change", () => dessinerPetitsMultiples());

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

// niveau 3
function dessinerParcours() {
  const master = APP.trouverMaster(APP.etat.master);

  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("h2").text("Parcours du master " + master.nom);
  if (APP.parcours.fictif) {
    zone.append("p").attr("class", "exemple").text(APP.parcours.avertissement);
  }
  zone.append("p").attr("class", "titre-indicateur").text(titreIndicateur(APP.etat.indicateur));

  const grille = zone.append("div").attr("class", "grille-mini");
  APP.listeParcours(master.id).forEach(parcours => {
    dessinerMiniGraphique(grille, parcours, "parcours");
  });
}

// un mini graphique pour un master ou un parcours
// type = "master" ou "parcours" (c'est aussi le niveau envoye au clic)
function dessinerMiniGraphique(grille, element, type) {
  const indicateur = APP.etat.indicateur;

  const carte = grille.append("div")
    .attr("class", "mini")
    .on("click", () => emettre("niveau:select", { niveau: type, id: element.id }));

  // celui qui est selectionne a un cadre plus epais
  if (type === "master" && element.id === APP.etat.master) {
    carte.attr("class", "mini choisi");
  }
  if (type === "parcours" && element.id === APP.etat.parcours) {
    carte.attr("class", "mini choisi");
  }

  carte.append("div").attr("class", "mini-titre").text(element.nom);
  if (element.sortants !== null) {
    carte.append("div").attr("class", "mini-effectif").text(element.sortants + " diplômés");
  }
  if (element.sortants !== null && element.sortants < 50) {
    carte.append("div").attr("class", "avertissement").text("Attention : moins de 50 diplômés");
  }
  if (element.source === "fictif") {
    carte.append("div").attr("class", "exemple").text("données d'exemple");
  }

  // salaire : une seule valeur, on l'ecrit
  if (indicateur === "salaire") {
    const salaire = element.salaire_median_18; // n'existe pas pour les parcours
    if (!salaire) {
      carte.attr("class", "mini non-diffuse");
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
    carte.attr("class", "mini non-diffuse");
    carte.append("p").text("données non diffusées (moins de 20 diplômés)");
    return;
  }

  const largeur = 200;
  const hauteur = 110;
  const marge = { haut: 8, droite: 10, bas: 20, gauche: 28 };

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
    .attr("class", "courbe")
    .attr("d", ligne);

  // points + infobulle au survol
  const infobulle = d3.select("#infobulle");
  svg.selectAll("circle")
    .data(pointsConnus)
    .join("circle")
    .attr("class", "point")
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
