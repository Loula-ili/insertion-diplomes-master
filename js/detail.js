// detail.js - Yasmina
// vue A : la courbe du master ou du parcours choisi, en grand
// TODO :
// - ligne a 70% + a quel delai on la depasse
// - courbe de comparaison (autre master choisi dans un menu)
// - moyenne en pointilles (pour l'instant celle du domaine)
// - fiche hceres en dessous (APP.hceres, chercher master_id)
// - si parcours fictif -> "données d'exemple"

function initDetail() {
  document.addEventListener("niveau:select", e => {
    console.log("detail niveau:select", e.detail);
    dessinerDetail();
  });
  document.addEventListener("indicateur:change", e => {
    console.log("detail indicateur:change", e.detail);
    dessinerDetail();
  });

  dessinerDetail();
}

// provisoire : juste le nom et les valeurs
function dessinerDetail() {
  const zone = d3.select("#detail");
  zone.html("");
  const etat = APP.etat;

  if (etat.niveau !== "master" && etat.niveau !== "parcours") {
    zone.append("p").attr("class", "provisoire")
      .text("Vue A (détail) - à coder par Yasmina. Cliquer sur un master pour l'afficher ici.");
    return;
  }

  let element;
  if (etat.niveau === "parcours") {
    element = APP.trouverParcours(etat.master, etat.parcours);
  } else {
    element = APP.trouverMaster(etat.master);
  }

  zone.append("p").attr("class", "provisoire").text("Vue A (détail) - à coder par Yasmina");
  zone.append("h2").text(element.nom);
  if (element.source === "fictif") {
    zone.append("p").attr("class", "exemple").text("données d'exemple");
  }

  let texte = "Emploi stable : ";
  APP.data.delais.forEach((d, i) => {
    const v = element.stable[i] !== null ? element.stable[i] + " %" : "nd";
    texte += d + " mois : " + v + "  ";
  });
  zone.append("p").text(texte);

  zone.append("p").attr("class", "provisoire").text("Fiche Hcéres - à coder par Yasmina");
}
