// vue-b.js - Yasmina
// vue B (niveau 2) : pour chaque master, valeur a 6 mois et a 30 mois reliees par un trait
// TODO : trier par progression (stable[4] - stable[0])
// donnees : APP.trouverDomaine(APP.etat.domaine).masters
// salaire : une seule valeur (18 mois) donc mettre un message
// clic sur un master -> emettre("niveau:select", { niveau: "master", id })

function initVueB() {
  document.addEventListener("niveau:select", e => {
    console.log("vue B niveau:select", e.detail);
    dessinerVueB();
  });
  document.addEventListener("indicateur:change", e => {
    console.log("vue B indicateur:change", e.detail);
    dessinerVueB();
  });
  document.addEventListener("vue:change", e => {
    console.log("vue B vue:change", e.detail);
    dessinerVueB();
  });

  dessinerVueB();
}

function dessinerVueB() {
  if (APP.vueActive() !== "b") return;

  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("p").attr("class", "provisoire").text("Vue B - à coder par Yasmina");
}
