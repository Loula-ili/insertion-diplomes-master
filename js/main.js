// main.js
// charge les donnees et lance toutes les vues
// on ne touche plus a ce fichier, chacune code dans ses fichiers

// les vues ne s'appellent pas entre elles, elles passent par 3 evenements :
//  "niveau:select"     { niveau: "domaines" | "domaine" | "master" | "parcours", id: "sts" }
//  "indicateur:change" { indicateur: "stable" | "salarie" | "salaire" }
//  "vue:change"        { vue: "petits-multiples" | "b" | "c" }   (vue du niveau 2)
// pour envoyer : emettre("niveau:select", { niveau: "domaine", id: "sts" })
// pour ecouter : document.addEventListener("niveau:select", e => { ... e.detail ... })

function emettre(nom, detail) {
  document.dispatchEvent(new CustomEvent(nom, { detail: detail }));
}

// tout ce qui est partage entre les vues
window.APP = {
  data: null,      // insersup.json
  parcours: null,  // parcours.json (fictif pour l'instant)
  hceres: null,    // hceres.json
  etat: {
    niveau: "domaines",
    domaine: null,      // ex "sts"
    master: null,       // ex "informatique"
    parcours: null,     // ex "ia"
    indicateur: "stable",
    vue: "petits-multiples"
  }
};

APP.trouverDomaine = function (id) {
  return APP.data.domaines.find(d => d.id === id);
};

APP.trouverMaster = function (id) {
  for (const domaine of APP.data.domaines) {
    const master = domaine.masters.find(m => m.id === id);
    if (master) return master;
  }
};

APP.listeParcours = function (masterId) {
  return APP.parcours[masterId] || [];
};

APP.trouverParcours = function (masterId, id) {
  return APP.listeParcours(masterId).find(p => p.id === id);
};

// quelle vue doit dessiner dans #vue-principale
// "domaines", "parcours" (niveau 3), sinon la vue choisie au niveau 2
APP.vueActive = function () {
  if (APP.etat.niveau === "domaines") return "domaines";
  const master = APP.trouverMaster(APP.etat.master);
  if (master && master.parcours_disponibles) return "parcours";
  return APP.etat.vue;
};

// on met a jour l'etat ici en premier, comme ca il est deja a jour dans les vues
document.addEventListener("niveau:select", e => {
  const niveau = e.detail.niveau;
  const id = e.detail.id;
  APP.etat.niveau = niveau;

  if (niveau === "domaines") {
    APP.etat.domaine = null;
    APP.etat.master = null;
    APP.etat.parcours = null;
  } else if (niveau === "domaine") {
    APP.etat.domaine = id;
    APP.etat.master = null;
    APP.etat.parcours = null;
  } else if (niveau === "master") {
    APP.etat.master = id;
    APP.etat.parcours = null;
  } else if (niveau === "parcours") {
    APP.etat.parcours = id;
  }
});

document.addEventListener("indicateur:change", e => {
  APP.etat.indicateur = e.detail.indicateur;
});

document.addEventListener("vue:change", e => {
  APP.etat.vue = e.detail.vue;
});

Promise.all([
  d3.json("data/insersup.json"),
  d3.json("data/parcours.json"),
  d3.json("data/hceres.json")
]).then(([data, parcours, hceres]) => {
  APP.data = data;
  APP.parcours = parcours;
  APP.hceres = hceres;

  initNavigation();
  initDomaines();
  initPetitsMultiples();
  initVueB();
  initVueC();
  initDetail();
}).catch(err => {
  console.error(err);
  d3.select("#vue-principale").text("Erreur de chargement des données (lancer avec python -m http.server)");
});
