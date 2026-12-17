// domaines.js - Ilicia
// niveau 1 : les 4 domaines (STS, DEG, LLA, SHS)
// TODO : 4 courbes de 6 a 30 mois, meme echelle, ligne a 70%
// donnees : APP.data.domaines -> { id, nom, stable: [5 valeurs], salarie, salaire_median_18, masters }
// clic sur un domaine -> emettre("niveau:select", { niveau: "domaine", id })

function initDomaines() {
  document.addEventListener("niveau:select", e => {
    console.log("domaines niveau:select", e.detail);
    dessinerDomaines();
  });
  document.addEventListener("indicateur:change", e => {
    console.log("domaines indicateur:change", e.detail);
    dessinerDomaines();
  });

  dessinerDomaines();
}

// pour l'instant juste des cases cliquables
function dessinerDomaines() {
  if (APP.vueActive() !== "domaines") return;

  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("p").attr("class", "provisoire").text("Niveau 1 : domaines - à coder par Ilicia");

  zone.append("div").attr("class", "grille")
    .selectAll("div")
    .data(APP.data.domaines)
    .join("div")
    .attr("class", "case")
    .html(d => `<strong>${d.id.toUpperCase()}</strong><br>${d.nom}<br>
                emploi stable : ${d.stable[0]} % à 6 mois, ${d.stable[4]} % à 30 mois`)
    .on("click", (event, d) => emettre("niveau:select", { niveau: "domaine", id: d.id }));
}
