// petits-multiples.js - Ilicia
// niveau 2 : un mini graphique par master du domaine
// niveau 3 : un mini graphique par parcours (pour l'instant que Informatique)
// TODO :
// - meme echelle pour tous (x : 6 a 30 mois, y : 0 a 100%)
// - mettre en avant le master / parcours choisi
// - les null on ne les dessine pas (line.defined)
// - parcours fictifs -> ecrire "données d'exemple" sur chaque graphique
// donnees : APP.trouverDomaine(APP.etat.domaine).masters et APP.listeParcours(APP.etat.master)

function initPetitsMultiples() {
  document.addEventListener("niveau:select", e => {
    console.log("petits-multiples niveau:select", e.detail);
    dessinerPetitsMultiples();
  });
  document.addEventListener("indicateur:change", e => {
    console.log("petits-multiples indicateur:change", e.detail);
    dessinerPetitsMultiples();
  });
  document.addEventListener("vue:change", e => {
    console.log("petits-multiples vue:change", e.detail);
    dessinerPetitsMultiples();
  });

  dessinerPetitsMultiples();
}

function dessinerPetitsMultiples() {
  const active = APP.vueActive();
  if (active === "petits-multiples") dessinerMasters();
  if (active === "parcours") dessinerParcours();
}

// niveau 2 (provisoire)
function dessinerMasters() {
  const domaine = APP.trouverDomaine(APP.etat.domaine);
  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("p").attr("class", "provisoire")
    .text("Niveau 2 : petits multiples des masters (" + domaine.id.toUpperCase() + ") - à coder par Ilicia");

  if (domaine.masters.length === 0) {
    zone.append("p").text("Pas encore de masters pour ce domaine (à ajouter avec prepare_data.py)");
    return;
  }

  zone.append("div").attr("class", "grille")
    .selectAll("div")
    .data(domaine.masters)
    .join("div")
    .attr("class", d => d.id === APP.etat.master ? "case choisie" : "case")
    .html(d => `<strong>${d.nom}</strong><br>${d.sortants} diplômés<br>
                ${d.stable[0]} % -> ${d.stable[4]} %
                ${d.parcours_disponibles ? "<br><em>parcours disponibles</em>" : ""}`)
    .on("click", (event, d) => emettre("niveau:select", { niveau: "master", id: d.id }));
}

// niveau 3 (provisoire)
function dessinerParcours() {
  const master = APP.trouverMaster(APP.etat.master);
  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("p").attr("class", "provisoire")
    .text("Niveau 3 : petits multiples des parcours (" + master.nom + ") - à coder par Ilicia");
  if (APP.parcours.fictif) {
    zone.append("p").attr("class", "exemple").text(APP.parcours.avertissement);
  }

  zone.append("div").attr("class", "grille")
    .selectAll("div")
    .data(APP.listeParcours(master.id))
    .join("div")
    .attr("class", d => d.id === APP.etat.parcours ? "case choisie" : "case")
    .html(d => `<strong>${d.nom}</strong><br>${d.stable[0]} % -> ${d.stable[4]} %
                ${d.source === "fictif" ? '<br><span class="exemple">données d\'exemple</span>' : ""}`)
    .on("click", (event, d) => emettre("niveau:select", { niveau: "parcours", id: d.id }));
}
