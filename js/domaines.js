// domaines.js - Ilicia
// niveau 1 : un petit graphique par domaine (STS, DEG, LLA, SHS), tous a la meme echelle
// clic sur un domaine -> emettre("niveau:select", { niveau: "domaine", id })

function initDomaines() {
  document.addEventListener("niveau:select", () => dessinerDomaines());
  document.addEventListener("indicateur:change", () => dessinerDomaines());

  dessinerDomaines();
}

// texte au dessus des graphiques selon l'indicateur
// (aussi utilise dans petits-multiples.js)
function titreIndicateur(indicateur) {
  if (indicateur === "stable") return "Part d'emploi stable (CDI ou fonction publique) parmi les diplômés salariés, en %";
  if (indicateur === "salarie") return "Part des diplômés en emploi salarié en France, en %";
  return "Salaire médian 18 mois après le diplôme, en euros par mois";
}

function dessinerDomaines() {
  if (APP.vueActive() !== "domaines") return;

  const zone = d3.select("#vue-principale");
  zone.html("");

  const indicateur = APP.etat.indicateur;
  zone.append("p").attr("class", "titre-indicateur").text(titreIndicateur(indicateur));

  const largeur = 300;
  const hauteur = 180;
  const marge = { haut: 10, droite: 40, bas: 25, gauche: 35 };

  // meme echelle pour les 4 graphiques
  const x = d3.scaleLinear().domain([6, 30]).range([marge.gauche, largeur - marge.droite]);
  const y = d3.scaleLinear().domain([0, 100]).range([hauteur - marge.bas, marge.haut]);

  // pour le salaire : une barre par domaine, meme echelle pour les 4
  const salaireMax = d3.max(APP.data.domaines, d => d.salaire_median_18);
  const xSalaire = d3.scaleLinear().domain([0, salaireMax]).range([0, largeur - 20]);

  const grille = zone.append("div").attr("class", "grille-domaines");

  APP.data.domaines.forEach(domaine => {
    const carte = grille.append("div")
      .attr("class", "carte-domaine")
      .on("click", () => emettre("niveau:select", { niveau: "domaine", id: domaine.id }));

    carte.append("h3").text(domaine.id.toUpperCase() + " - " + domaine.nom);

    // salaire : on n'a que la valeur a 18 mois, donc pas de courbe
    if (indicateur === "salaire") {
      carte.append("p").attr("class", "chiffre-salaire").text(domaine.salaire_median_18 + " €");
      const svg = carte.append("svg").attr("width", largeur).attr("height", 30);
      svg.append("rect")
        .attr("class", "barre-salaire")
        .attr("x", 0)
        .attr("y", 5)
        .attr("height", 20)
        .attr("width", xSalaire(domaine.salaire_median_18));
      return;
    }

    // les 5 valeurs du domaine, ex { delai: 6, valeur: 68 }
    const valeurs = domaine[indicateur];
    const points = []; // pour la courbe
    const pointsConnus = []; // pour les ronds (sans les null)
    for (let i = 0; i < APP.data.delais.length; i++) {
      const point = { delai: APP.data.delais[i], valeur: valeurs[i] };
      points.push(point);
      if (valeurs[i] !== null) pointsConnus.push(point);
    }

    const svg = carte.append("svg").attr("width", largeur).attr("height", hauteur);

    // axes
    svg.append("g")
      .attr("transform", "translate(0," + (hauteur - marge.bas) + ")")
      .call(d3.axisBottom(x).tickValues(APP.data.delais).tickFormat(d => d + " mois"));
    svg.append("g")
      .attr("transform", "translate(" + marge.gauche + ",0)")
      .call(d3.axisLeft(y).ticks(5));

    // seuil de 70 %
    svg.append("line")
      .attr("class", "seuil")
      .attr("x1", marge.gauche)
      .attr("x2", largeur - marge.droite)
      .attr("y1", y(70))
      .attr("y2", y(70));
    svg.append("text")
      .attr("class", "texte-seuil")
      .attr("x", largeur - marge.droite)
      .attr("y", y(70) - 4)
      .attr("text-anchor", "end")
      .text("seuil 70 %");

    // la courbe (on saute les valeurs null)
    const ligne = d3.line()
      .defined(p => p.valeur !== null)
      .x(p => x(p.delai))
      .y(p => y(p.valeur));

    svg.append("path")
      .datum(points)
      .attr("class", "courbe")
      .attr("d", ligne);

    svg.selectAll("circle")
      .data(pointsConnus)
      .join("circle")
      .attr("class", "point")
      .attr("cx", p => x(p.delai))
      .attr("cy", p => y(p.valeur))
      .attr("r", 3);

    // valeur a 6 mois (sous le point) et a 30 mois (a droite du point)
    if (valeurs[0] !== null) {
      svg.append("text")
        .attr("class", "texte-valeur")
        .attr("x", x(6) + 4)
        .attr("y", y(valeurs[0]) + 15)
        .text(Math.round(valeurs[0]) + " %");
    }
    if (valeurs[4] !== null) {
      svg.append("text")
        .attr("class", "texte-valeur")
        .attr("x", x(30) + 6)
        .attr("y", y(valeurs[4]) + 4)
        .text(Math.round(valeurs[4]) + " %");
    }
  });
}
