// navigation.js - Yasmina
// fil d'ariane + bouton indicateur + choix de la vue au niveau 2
// TODO :
// - le vrai design du fil d'ariane et des boutons
// - salaire median : on l'a seulement a 18 mois (salaire_median_18)
// - avertissement si moins de 50 diplomes (sortants < 50 ou null)

const INDICATEURS = [
  { id: "stable", nom: "Emploi stable" },
  { id: "salarie", nom: "Emploi salarié" },
  { id: "salaire", nom: "Salaire médian" }
];

const VUES_NIVEAU_2 = [
  { id: "petits-multiples", nom: "Petits multiples" },
  { id: "b", nom: "Départ / arrivée (vue B)" },
  { id: "c", nom: "Carte de chaleur (vue C)" }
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
    etapes.push({ nom: etat.domaine.toUpperCase(), niveau: "domaine", id: etat.domaine });
  }
  if (etat.master) {
    etapes.push({ nom: APP.trouverMaster(etat.master).nom, niveau: "master", id: etat.master });
  }
  if (etat.parcours) {
    const p = APP.trouverParcours(etat.master, etat.parcours);
    etapes.push({ nom: p.nom, niveau: "parcours", id: etat.parcours });
  }

  const ariane = zone.append("div").attr("class", "fil-ariane");
  etapes.forEach((etape, i) => {
    if (i > 0) ariane.append("span").text(" > ");
    const dernier = i === etapes.length - 1;
    ariane.append("span")
      .attr("class", dernier ? "etape-courante" : "etape-lien")
      .text(etape.nom)
      .on("click", () => {
        // on ne clique pas sur l'etape ou on est deja
        if (!dernier) emettre("niveau:select", { niveau: etape.niveau, id: etape.id });
      });
  });

  // boutons indicateur
  const boutons = zone.append("div").attr("class", "choix-indicateur");
  boutons.append("span").text("Indicateur : ");
  INDICATEURS.forEach(ind => {
    boutons.append("button")
      .attr("class", ind.id === etat.indicateur ? "actif" : null)
      .text(ind.nom)
      .on("click", () => emettre("indicateur:change", { indicateur: ind.id }));
  });

  // choix de la vue, seulement au niveau 2
  const active = APP.vueActive();
  if (active === "petits-multiples" || active === "b" || active === "c") {
    const vues = zone.append("div").attr("class", "choix-vue");
    vues.append("span").text("Vue : ");
    VUES_NIVEAU_2.forEach(v => {
      vues.append("button")
        .attr("class", v.id === etat.vue ? "actif" : null)
        .text(v.nom)
        .on("click", () => emettre("vue:change", { vue: v.id }));
    });
  }

  // TODO avertissement petits effectifs
}
