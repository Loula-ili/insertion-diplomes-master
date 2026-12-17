// vue-c.js - Ilicia
// vue C (niveau 2) : carte de chaleur, une ligne par master, une colonne par delai
// TODO : couleur avec d3.scaleSequential, cases null en gris avec "nd"
// donnees : APP.data.delais et APP.trouverDomaine(APP.etat.domaine).masters
// clic sur une ligne -> emettre("niveau:select", { niveau: "master", id })

function initVueC() {
  document.addEventListener("niveau:select", e => {
    console.log("vue C niveau:select", e.detail);
    dessinerVueC();
  });
  document.addEventListener("indicateur:change", e => {
    console.log("vue C indicateur:change", e.detail);
    dessinerVueC();
  });
  document.addEventListener("vue:change", e => {
    console.log("vue C vue:change", e.detail);
    dessinerVueC();
  });

  dessinerVueC();
}

function dessinerVueC() {
  if (APP.vueActive() !== "c") return;

  const zone = d3.select("#vue-principale");
  zone.html("");
  zone.append("p").attr("class", "provisoire").text("Vue C - à coder par Ilicia");
}
