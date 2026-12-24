// vue-c.js - Ilicia
// vue C (niveau 2) : carte de chaleur, une ligne par master, une colonne par delai
// clic sur une ligne -> emettre("niveau:select", { niveau: "master", id })

let nombreLignesC = 20; // combien de masters on affiche (bouton voir plus)
let domaineVueC = null; // pour revenir a 20 quand on change de domaine

function initVueC() {
  document.addEventListener("niveau:select", () => dessinerVueC());
  document.addEventListener("indicateur:change", () => dessinerVueC());
  document.addEventListener("vue:change", () => dessinerVueC());

  dessinerVueC();
}

function dessinerVueC() {
  if (APP.vueActive() !== "c") return;

  const domaine = APP.trouverDomaine(APP.etat.domaine);
  const indicateur = APP.etat.indicateur;

  if (domaine.id !== domaineVueC) {
    nombreLignesC = 20;
    domaineVueC = domaine.id;
  }

  // les masters sont deja tries du plus grand au plus petit dans prepare_data.py
  const masters = domaine.masters;

  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("h2").text(domaine.nom + " : " + masters.length + " masters");
  zone.append("p").attr("class", "titre-indicateur").text(titreIndicateur(indicateur));

  // colonnes : les 5 delais, ou seulement 18 mois pour le salaire
  let colonnes = APP.data.delais;
  if (indicateur === "salaire") colonnes = [18];

  // couleur : du clair au fonce, meme echelle pour toutes les cases
  let maximum = 100;
  if (indicateur === "salaire") {
    // pour le salaire on prend le plus haut salaire de tous les masters
    maximum = 0;
    APP.data.domaines.forEach(d => {
      d.masters.forEach(m => {
        if (m.salaire_median_18 > maximum) maximum = m.salaire_median_18;
      });
    });
  }
  const couleur = d3.scaleSequential(d3.interpolateBlues).domain([0, maximum]);

  // tailles
  const largeurNom = 260; // colonne avec le nom du master
  const largeurAvert = 90; // colonne avertissement
  const largeurCase = 70;
  const hauteurCase = 24;
  const hautEntete = 25; // place pour "6 mois", "12 mois"...

  // les masters a afficher (20 premiers, puis 20 de plus a chaque clic)
  const lignes = [];
  for (let i = 0; i < nombreLignesC && i < masters.length; i++) {
    lignes.push(masters[i]);
  }

  const largeur = largeurNom + largeurAvert + colonnes.length * largeurCase;
  const hauteur = hautEntete + lignes.length * hauteurCase;
  const svg = zone.append("svg").attr("width", largeur).attr("height", hauteur);

  // entete des colonnes
  colonnes.forEach((delai, j) => {
    svg.append("text")
      .attr("class", "entete-c")
      .attr("x", largeurNom + largeurAvert + j * largeurCase + largeurCase / 2)
      .attr("y", 15)
      .attr("text-anchor", "middle")
      .text(delai + " mois");
  });

  const infobulle = d3.select("#infobulle"); // creee dans petits-multiples.js

  lignes.forEach((master, i) => {
    const y = hautEntete + i * hauteurCase;

    // un groupe par ligne, cliquable
    const ligne = svg.append("g")
      .attr("class", "ligne-c")
      .on("click", () => emettre("niveau:select", { niveau: "master", id: master.id }));

    // master choisi : petite barre orange a gauche et nom en gras
    let classeNom = "nom-c";
    if (master.id === APP.etat.master) {
      classeNom = "nom-c choisi";
      ligne.append("rect")
        .attr("class", "marque-choisi")
        .attr("x", 0)
        .attr("y", y)
        .attr("width", 4)
        .attr("height", hauteurCase - 2);
    }

    // nom du master (coupe s'il est trop long, le nom complet est dans l'infobulle)
    let nom = master.nom;
    if (nom.length > 36) nom = nom.substring(0, 36) + "...";
    ligne.append("text")
      .attr("class", classeNom)
      .attr("x", 10)
      .attr("y", y + 16)
      .text(nom);

    if (master.sortants < 50) {
      ligne.append("text")
        .attr("class", "avert-c")
        .attr("x", largeurNom)
        .attr("y", y + 16)
        .text("⚠ < 50 dipl.");
    }

    // une case par colonne
    colonnes.forEach((delai, j) => {
      let valeur;
      if (indicateur === "salaire") {
        valeur = master.salaire_median_18;
      } else {
        // j = numero de la colonne (0 pour 6 mois, 1 pour 12 mois...)
        valeur = master[indicateur][j];
      }

      const x = largeurNom + largeurAvert + j * largeurCase;

      const rect = ligne.append("rect")
        .attr("x", x)
        .attr("y", y)
        .attr("width", largeurCase - 2)
        .attr("height", hauteurCase - 2);

      let texte;
      if (valeur === null) {
        rect.attr("class", "case-nd");
        texte = "nd";
      } else {
        rect.attr("fill", couleur(valeur));
        // contour noir a partir de 70 % (pas pour le salaire)
        if (indicateur !== "salaire" && valeur >= 70) rect.attr("class", "case-70");
        if (indicateur === "salaire") {
          texte = valeur + " €";
        } else {
          texte = Math.round(valeur) + " %";
        }
      }

      // chiffre dans la case, en blanc si la case est foncee
      let couleurTexte = "black";
      if (valeur !== null && valeur > maximum * 0.6) couleurTexte = "white";
      ligne.append("text")
        .attr("class", "texte-case")
        .attr("x", x + largeurCase / 2 - 1)
        .attr("y", y + 16)
        .attr("text-anchor", "middle")
        .attr("fill", couleurTexte)
        .text(texte);

      // infobulle
      rect
        .on("mouseover", () => {
          infobulle
            .style("display", "block")
            .html("<strong>" + master.nom + "</strong><br>" + delai + " mois : " + texte
              + "<br>" + master.sortants + " diplômés");
        })
        .on("mousemove", event => {
          infobulle
            .style("left", (event.pageX + 12) + "px")
            .style("top", (event.pageY - 10) + "px");
        })
        .on("mouseout", () => {
          infobulle.style("display", "none");
        });
    });
  });

  if (nombreLignesC < masters.length) {
    zone.append("button")
      .attr("class", "voir-plus")
      .text("Voir plus (" + (masters.length - nombreLignesC) + " autres masters)")
      .on("click", () => {
        nombreLignesC = nombreLignesC + 20;
        dessinerVueC();
      });
  }

  dessinerLegendeC(zone, couleur, maximum, indicateur);
}

// legende : 11 petits carres de 0 a maximum
function dessinerLegendeC(zone, couleur, maximum, indicateur) {
  const legende = zone.append("svg").attr("class", "legende-c").attr("width", 500).attr("height", 45);

  for (let i = 0; i <= 10; i++) {
    const valeur = maximum * i / 10;
    legende.append("rect")
      .attr("x", i * 30)
      .attr("y", 5)
      .attr("width", 28)
      .attr("height", 15)
      .attr("fill", couleur(valeur));
  }

  let unite = " %";
  if (indicateur === "salaire") unite = " €";
  legende.append("text").attr("x", 0).attr("y", 35).text("0" + unite);
  legende.append("text").attr("x", 300).attr("y", 35).attr("text-anchor", "middle").text(Math.round(maximum) + unite);

  // case grise = non diffuse
  legende.append("rect").attr("x", 345).attr("y", 5).attr("width", 28).attr("height", 15).attr("class", "case-nd");
  legende.append("text").attr("x", 345).attr("y", 35).text("nd");

  // contour noir = 70 % ou plus
  if (indicateur !== "salaire") {
    legende.append("rect").attr("x", 395).attr("y", 5).attr("width", 28).attr("height", 15)
      .attr("fill", "white").attr("class", "case-70");
    legende.append("text").attr("x", 395).attr("y", 35).text("70 % ou plus");
  }
}
