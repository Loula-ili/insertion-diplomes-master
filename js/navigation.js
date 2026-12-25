// navigation.js - Yasmina
// fil d'ariane + bouton indicateur + choix de la vue au niveau 2
// + avertissement a cote du master choisi s'il a moins de 50 diplomes

const INDICATEURS = [
  { id: "stable", nom: "Emploi stable" },
  { id: "salarie", nom: "Emploi salarié" },
  { id: "salaire", nom: "Salaire médian" }
];

// noms sans "vue B / vue C" : l'etudiant ne connait pas nos lettres
const VUES_NIVEAU_2 = [
  { id: "petits-multiples", nom: "Petits multiples" },
  { id: "b", nom: "Départ / arrivée" },
  { id: "c", nom: "Carte de chaleur" }
];

function initNavigation() {
  document.addEventListener("niveau:select", e => {
    console.log("navigation niveau:select", e.detail);
    dessinerNavigation();
  });
  document.addEventListener("indicateur:change", e => {
    console.log("navigation indicateur:change", e.detail);
    dessinerNavigation();
  });
  document.addEventListener("vue:change", e => {
    console.log("navigation vue:change", e.detail);
    dessinerNavigation();
  });

  dessinerNavigation();
}

function dessinerNavigation() {
  const zone = d3.select("#navigation");
  zone.html("");
  const etat = APP.etat;

  // fil d'ariane
  const etapes = [{ nom: "Domaines", niveau: "domaines", id: null }];
  if (etat.domaine) {
    // le nom complet ("Droit, économie, gestion") plutot que le sigle
    etapes.push({ nom: APP.trouverDomaine(etat.domaine).nom, niveau: "domaine", id: etat.domaine });
  }
  if (etat.master) {
    etapes.push({ nom: APP.trouverMaster(etat.master).nom, niveau: "master", id: etat.master });
  }
  if (etat.parcours) {
    const p = APP.trouverParcours(etat.master, etat.parcours);
    etapes.push({ nom: p.nom, niveau: "parcours", id: etat.parcours });
  }

  // les etapes deja passees sont des boutons (cliquables au clavier aussi)
  const ariane = zone.append("nav").attr("class", "fil-ariane");
  etapes.forEach((etape, i) => {
    if (i > 0) ariane.append("span").attr("class", "separateur").text("›");
    const dernier = i === etapes.length - 1;
    if (dernier) {
      ariane.append("span").attr("class", "etape-courante").text(etape.nom);
    } else {
      ariane.append("button")
        .attr("class", "etape-lien")
        .text(etape.nom)
        .on("click", () => emettre("niveau:select", { niveau: etape.niveau, id: etape.id }));
    }
  });

  // une seule barre pour les choix : indicateur + vue (au niveau 2)
  const barre = zone.append("div").attr("class", "barre-choix");
  dessinerGroupeBoutons(barre, "Indicateur", INDICATEURS, etat.indicateur,
    id => emettre("indicateur:change", { indicateur: id }));

  const active = APP.vueActive();
  if (active === "petits-multiples" || active === "b" || active === "c") {
    dessinerGroupeBoutons(barre, "Vue", VUES_NIVEAU_2, etat.vue,
      id => emettre("vue:change", { vue: id }));
  }

  // avertissement petits effectifs : a cote du nom du master choisi
  if (etat.master) {
    const master = APP.trouverMaster(etat.master);
    if (master.sortants !== null && master.sortants < 50) {
      ariane.append("span")
        .attr("class", "alerte-effectif")
        .attr("title", "Avec moins de 50 diplômés, quelques personnes suffisent à faire varier les pourcentages.")
        .text("⚠ " + master.sortants + " diplômés seulement : chiffres fragiles");
    }
  }
}

// un groupe de boutons colles (un seul actif), ex Indicateur : [stable | salarie | salaire]
function dessinerGroupeBoutons(barre, etiquette, options, idActif, quandClic) {
  const groupe = barre.append("div").attr("class", "groupe-choix");
  groupe.append("span").attr("class", "etiquette-choix").text(etiquette);
  const segments = groupe.append("div").attr("class", "segments");
  options.forEach(option => {
    segments.append("button")
      .attr("class", option.id === idActif ? "actif" : null)
      .attr("aria-pressed", option.id === idActif)
      .text(option.nom)
      .on("click", () => quandClic(option.id));
  });
}
