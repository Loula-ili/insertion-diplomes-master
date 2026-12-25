// vue-b.js - Yasmina
// vue B (niveau 2) : d'ou part chaque master (6 mois) et jusqu'ou il monte (30 mois)
// - une ligne par master : rond vide = 6 mois, rond plein = 30 mois, relies par un trait
// - tri par progression (30 mois - 6 mois), de la plus forte a la plus faible
//   -> tache 3 : reperer les masters qui partent de bas mais progressent le plus
// - la moyenne du domaine en premiere ligne, pour se situer
// - masters de moins de 50 diplomes caches par defaut (case a cocher pour les voir)
// - salaire : une seule valeur (18 mois) donc un message
// - clic sur une ligne -> vue A du master
// (pourcent() et titreIndicateur() viennent de detail.js et domaines.js)

let vueBPetitsEffectifs = false; // afficher aussi les masters de moins de 50 diplomes ?

const B_LARGEUR = 780;
const B_HAUTEUR_LIGNE = 22;
const B_MARGE = { haut: 34, droite: 82, bas: 34, gauche: 280 };

function initVueB() {
  document.addEventListener("niveau:select", () => dessinerVueB());
  document.addEventListener("indicateur:change", () => dessinerVueB());
  document.addEventListener("vue:change", () => dessinerVueB());

  dessinerVueB();
}

// nom trop long -> coupe avec "…" (le nom complet est dans l'infobulle)
function couperNom(nom, max) {
  return nom.length > max ? nom.slice(0, max - 1) + "…" : nom;
}

// progression en points entre 6 et 30 mois, ex 12.3
function progression(valeurs) {
  return valeurs[4] - valeurs[0];
}

// ex 12.3 -> "+12 pts", -2 -> "−2 pts"
function textePoints(p) {
  const arrondi = Math.round(p);
  return (arrondi > 0 ? "+" : arrondi < 0 ? "−" : "") + Math.abs(arrondi) + " pts";
}

function dessinerVueB() {
  if (APP.vueActive() !== "b") return;

  const zone = d3.select("#vue-principale");
  zone.html("");

  const domaine = APP.trouverDomaine(APP.etat.domaine);
  const indicateur = APP.etat.indicateur;

  zone.append("h2").text(domaine.nom + " : d'où partent les masters et jusqu'où ils montent");
  zone.append("p").attr("class", "titre-indicateur").text(titreIndicateur(indicateur));

  if (indicateur === "salaire") {
    zone.append("p").attr("class", "b-message")
      .text("Le salaire médian n'est publié qu'à 18 mois : il n'y a pas de départ ni d'arrivée à comparer. " +
        "Choisissez « Emploi stable » ou « Emploi salarié ».");
    return;
  }

  // on garde les masters qui ont une valeur a 6 ET a 30 mois
  const avecValeurs = domaine.masters.filter(m => m[indicateur][0] !== null && m[indicateur][4] !== null);
  const nbPetits = avecValeurs.filter(m => m.sortants < 50).length;
  const nbSansValeurs = domaine.masters.length - avecValeurs.length;

  // petits effectifs caches sauf si la case est cochee (le master choisi reste toujours visible)
  const masters = avecValeurs
    .filter(m => vueBPetitsEffectifs || m.sortants >= 50 || m.id === APP.etat.master)
    .sort((a, b) => progression(b[indicateur]) - progression(a[indicateur]));

  dessinerOptionsVueB(zone, indicateur, nbPetits, nbSansValeurs);
  dessinerGraphiqueVueB(zone, domaine, masters, indicateur);
}

// legende + case a cocher "petits effectifs"
function dessinerOptionsVueB(zone, indicateur, nbPetits, nbSansValeurs) {
  const options = zone.append("div").attr("class", "b-options");

  const legende = options.append("div").attr("class", "b-legende");
  const item6 = legende.append("span").attr("class", "b-legende-item");
  item6.append("svg").attr("width", 14).attr("height", 14)
    .append("circle").attr("class", "b-rond-6").attr("cx", 7).attr("cy", 7).attr("r", 4.5);
  item6.append("span").text("à 6 mois");

  const item30 = legende.append("span").attr("class", "b-legende-item");
  item30.append("svg").attr("width", 14).attr("height", 14)
    .append("circle").attr("class", "b-rond-30").attr("cx", 7).attr("cy", 7).attr("r", 4.5);
  item30.append("span").text("à 30 mois");

  legende.append("span").attr("class", "b-legende-item b-legende-texte")
    .text("Triés par progression entre 6 et 30 mois (en points de pourcentage)");

  if (nbPetits > 0) {
    const label = options.append("label").attr("class", "b-case");
    label.append("input")
      .attr("type", "checkbox")
      .property("checked", vueBPetitsEffectifs)
      .on("change", event => {
        vueBPetitsEffectifs = event.target.checked;
        dessinerVueB();
      });
    label.append("span").text(" Afficher aussi les " + nbPetits + " masters de moins de 50 diplômés (chiffres fragiles)");
  }

  if (nbSansValeurs > 0) {
    options.append("p").attr("class", "a-note")
      .text(nbSansValeurs + " masters sans chiffre à 6 ou à 30 mois (moins de 20 diplômés) ne sont pas affichés.");
  }
}

function dessinerGraphiqueVueB(zone, domaine, masters, indicateur) {
  const marge = B_MARGE;
  const ecart = 12; // espace entre la ligne "moyenne" et les masters

  // la moyenne du domaine en premier, puis les masters tries
  const lignes = [{ moyenne: true, id: null, nom: "Moyenne des masters " + domaine.id.toUpperCase(), valeurs: domaine[indicateur], sortants: null }];
  masters.forEach(m => lignes.push({ moyenne: false, id: m.id, nom: m.nom, valeurs: m[indicateur], sortants: m.sortants }));

  const hauteur = marge.haut + lignes.length * B_HAUTEUR_LIGNE + ecart + marge.bas;
  const yLigne = i => marge.haut + i * B_HAUTEUR_LIGNE + (i > 0 ? ecart : 0);

  // meme echelle que les autres vues (0 a 100 %)
  const x = d3.scaleLinear().domain([0, 100]).range([marge.gauche, B_LARGEUR - marge.droite]);

  const svg = zone.append("svg")
    .attr("class", "b-graphique")
    .attr("viewBox", "0 0 " + B_LARGEUR + " " + hauteur);

  // grille verticale tres claire
  svg.append("g")
    .attr("class", "b-grille")
    .selectAll("line")
    .data([0, 20, 40, 60, 80, 100])
    .join("line")
    .attr("x1", v => x(v))
    .attr("x2", v => x(v))
    .attr("y1", marge.haut - 6)
    .attr("y2", hauteur - marge.bas + 6);

  // axes en haut et en bas (la liste peut etre longue)
  svg.append("g")
    .attr("transform", "translate(0," + (marge.haut - 6) + ")")
    .call(d3.axisTop(x).tickValues([0, 20, 40, 60, 80, 100]).tickFormat(d => d + " %"));
  svg.append("g")
    .attr("transform", "translate(0," + (hauteur - marge.bas + 6) + ")")
    .call(d3.axisBottom(x).tickValues([0, 20, 40, 60, 80, 100]).tickFormat(d => d + " %"));

  // seuil de 70 % : seulement pour l'emploi stable
  if (indicateur === "stable") {
    svg.append("line")
      .attr("class", "seuil")
      .attr("x1", x(70))
      .attr("x2", x(70))
      .attr("y1", marge.haut - 6)
      .attr("y2", hauteur - marge.bas + 6);
  }

  // titre de la colonne de droite
  svg.append("text")
    .attr("class", "b-entete")
    .attr("x", B_LARGEUR - marge.droite + 24)
    .attr("y", marge.haut - 14)
    .text("progression");

  const infobulle = d3.select("#infobulle");

  lignes.forEach((ligne, i) => {
    const v6 = ligne.valeurs[0];
    const v30 = ligne.valeurs[4];
    const choisi = ligne.id !== null && ligne.id === APP.etat.master;

    let classe = "b-ligne";
    if (ligne.moyenne) classe += " b-moyenne";
    if (choisi) classe += " b-choisi";

    const g = svg.append("g")
      .attr("class", classe)
      .attr("transform", "translate(0," + yLigne(i) + ")");

    // fond de la ligne : zone de survol et de clic (plus grande que les ronds)
    g.append("rect")
      .attr("class", "b-fond")
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", B_LARGEUR)
      .attr("height", B_HAUTEUR_LIGNE);

    const milieu = B_HAUTEUR_LIGNE / 2;

    // nom du master (coupe si trop long), avec ⚠ si petit effectif
    let nom = couperNom(ligne.nom, 42);
    if (ligne.sortants !== null && ligne.sortants < 50) nom = "⚠ " + nom;
    g.append("text")
      .attr("class", "b-nom")
      .attr("x", marge.gauche - 12)
      .attr("y", milieu + 4)
      .attr("text-anchor", "end")
      .text(nom);

    // trait de 6 a 30 mois, puis les deux ronds
    g.append("line")
      .attr("class", "b-trait")
      .attr("x1", x(v6))
      .attr("x2", x(v30))
      .attr("y1", milieu)
      .attr("y2", milieu);
    g.append("circle")
      .attr("class", "b-rond-6")
      .attr("cx", x(v6))
      .attr("cy", milieu)
      .attr("r", 4.5);
    g.append("circle")
      .attr("class", "b-rond-30")
      .attr("cx", x(v30))
      .attr("cy", milieu)
      .attr("r", 4.5);

    g.append("text")
      .attr("class", "b-points")
      .attr("x", B_LARGEUR - marge.droite + 24)
      .attr("y", milieu + 4)
      .text(textePoints(progression(ligne.valeurs)));

    // infobulle au survol (a droite de la souris, la vue B est a gauche de l'ecran)
    g.on("mousemove", event => {
      infobulle.html("").style("display", "block").style("max-width", "300px");
      infobulle.append("strong").text(ligne.nom);
      if (ligne.sortants !== null) {
        infobulle.append("div").text(ligne.sortants.toLocaleString("fr-FR") + " diplômés");
      }
      infobulle.append("div").text("6 mois : " + pourcent(v6) + " → 30 mois : " + pourcent(v30));
      infobulle.append("div").text("Progression : " + textePoints(progression(ligne.valeurs)));
      if (!ligne.moyenne) {
        infobulle.append("div").attr("class", "b-indice").text("Cliquer pour voir le détail");
      }
      infobulle
        .style("left", (event.pageX + 14) + "px")
        .style("top", (event.pageY - 10) + "px");
    });
    g.on("mouseleave", () => infobulle.style("display", "none").style("max-width", null));

    // clic -> vue A (pas sur la ligne moyenne)
    if (!ligne.moyenne) {
      g.on("click", () => {
        infobulle.style("display", "none");
        emettre("niveau:select", { niveau: "master", id: ligne.id });
      });
    }
  });
}
