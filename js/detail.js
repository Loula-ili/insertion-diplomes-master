// detail.js - Yasmina
// vue A : la courbe du master (ou du parcours) choisi, en grand
// - seuil de 70 % (emploi stable) et le premier delai ou il est atteint
// - courbe de comparaison : un autre master choisi dans un menu
// - moyenne des masters du domaine en pointilles
// - infobulle au survol : les valeurs des courbes au delai le plus proche
// - salaire : une seule valeur (18 mois) donc des barres au lieu des courbes
// - tableau des chiffres (pour lire les valeurs exactes)
// - fiche Hceres sous la vue A, si le master a ete evalue (data/hceres.json)

let masterCompare = null; // id du master de comparaison (null = aucun)

const SEUIL = 70;
const A_LARGEUR = 400;
const A_HAUTEUR = 260;
const A_MARGE = { haut: 15, droite: 45, bas: 30, gauche: 35 };

function initDetail() {
  document.addEventListener("niveau:select", () => dessinerDetail());
  document.addEventListener("indicateur:change", () => dessinerDetail());

  dessinerDetail();
}

// le domaine d'un master (pour la moyenne)
function domaineDuMaster(masterId) {
  return APP.data.domaines.find(d => d.masters.some(m => m.id === masterId));
}

// ex 88.9 -> "88,9 %", null -> "nd"
function pourcent(v) {
  if (v === null || v === undefined) return "nd";
  return v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %";
}

function aDesValeurs(valeurs) {
  return valeurs.some(v => v !== null);
}

// premier delai ou la valeur atteint le seuil, -1 si jamais
function indiceSeuil(valeurs) {
  for (let i = 0; i < valeurs.length; i++) {
    if (valeurs[i] !== null && valeurs[i] >= SEUIL) return i;
  }
  return -1;
}

// ex "atteint à 12 mois" ou "pas atteint en 30 mois (66 % à 30 mois)"
function texteSeuil(valeurs) {
  const delais = APP.data.delais;
  const i = indiceSeuil(valeurs);
  if (i === 0) return "atteint dès 6 mois";
  if (i > 0) return "atteint à " + delais[i] + " mois";

  // pas atteint : on donne la derniere valeur connue
  for (let j = valeurs.length - 1; j >= 0; j--) {
    if (valeurs[j] !== null) {
      return "pas atteint en 30 mois (" + pourcent(valeurs[j]) + " à " + delais[j] + " mois)";
    }
  }
  return "non diffusé";
}

function dessinerDetail() {
  const zone = d3.select("#detail");
  zone.html("");
  const etat = APP.etat;

  if (etat.niveau !== "master" && etat.niveau !== "parcours") {
    zone.append("p").attr("class", "a-consigne")
      .text("Choisissez un domaine, puis cliquez sur un master pour voir sa courbe en détail ici.");
    return;
  }

  // l'element affiche : le master, ou un parcours du master
  const master = APP.trouverMaster(etat.master);
  let element = master;
  if (etat.niveau === "parcours") {
    element = APP.trouverParcours(etat.master, etat.parcours);
  }
  const domaine = domaineDuMaster(master.id);

  // on ne compare pas un master avec lui-meme
  if (masterCompare === master.id) masterCompare = null;
  const compare = masterCompare !== null ? APP.trouverMaster(masterCompare) : null;

  // titre
  zone.append("div").attr("class", "a-domaine").text(domaine.nom);
  zone.append("h2").attr("class", "a-titre").text(element.nom);
  if (element.source === "fictif") {
    zone.append("p").attr("class", "exemple").text("données d'exemple");
  }
  if (element.sortants !== null && element.sortants !== undefined) {
    let texte = element.sortants.toLocaleString("fr-FR") + " diplômés sortants, promotion 2022";
    if (element.promos) texte += " (petit effectif : promotions " + element.promos.join(" et ") + " regroupées)";
    zone.append("p").attr("class", "a-effectif").text(texte);
    if (element.sortants < 50) {
      zone.append("p").attr("class", "avertissement").text("⚠ Moins de 50 diplômés : chiffres fragiles");
    }
  }

  dessinerMenuComparaison(zone, master);

  // les courbes, dans l'ordre : element choisi, comparaison, moyenne du domaine
  const indicateur = etat.indicateur;
  const series = [{ nom: element.nom, classe: "a-choisi", element: element }];
  if (compare) series.push({ nom: compare.nom, classe: "a-compare", element: compare });
  series.push({ nom: "Moyenne des masters " + domaine.id.toUpperCase(), classe: "a-moyenne", element: domaine });

  zone.append("p").attr("class", "titre-indicateur").text(titreIndicateur(indicateur));

  if (indicateur === "salaire") {
    dessinerSalaires(zone, series);
  } else if (!aDesValeurs(element[indicateur])) {
    zone.append("p").attr("class", "non-diffuse a-nd")
      .text("Données non diffusées (moins de 20 diplômés).");
  } else {
    // reponse a la tache 1 : en combien de temps on atteint 70 %
    if (indicateur === "stable") {
      zone.append("p").attr("class", "a-reponse")
        .text("70 % d'emplois stables : " + texteSeuil(element.stable));
    }

    dessinerLegende(zone, series, indicateur);
    dessinerCourbes(zone, series, indicateur);

    zone.append("p").attr("class", "a-note")
      .text("Mesures à 6, 12, 18, 24 et 30 mois après le diplôme. Source : InserSup (MESR-SIES).");

    dessinerTableau(zone, series, indicateur);
  }

  // fiche Hceres, quel que soit l'indicateur (seulement si le master en a une)
  dessinerFicheHceres(zone, master);
}

// fiche Hceres sous la vue A : avis, points forts et faibles, lien vers le rapport
// (data/hceres.json, une entree par master evalue, cherchee par master_id)
function dessinerFicheHceres(zone, master) {
  if (!APP.hceres) return;
  const fiche = APP.hceres.find(h => h.master_id === master.id);
  if (!fiche) return;

  const bloc = zone.append("section").attr("class", "a-hceres");
  bloc.append("h3").text("Évaluation du Hcéres : master " + master.nom);
  bloc.append("p").attr("class", "a-note").text(fiche.etablissement + " · " + fiche.campagne);
  // les chiffres InserSup sont nationaux, la fiche ne concerne qu'un etablissement
  bloc.append("p").attr("class", "a-hceres-precision")
    .text("Cette évaluation porte seulement sur le master de " + fiche.etablissement +
      ". Les chiffres InserSup au-dessus sont nationaux.");

  bloc.append("blockquote").attr("class", "a-hceres-avis").text("« " + fiche.avis + " »");

  const listes = [
    { titre: "Points forts", items: fiche.points_forts },
    { titre: "Points faibles", items: fiche.points_faibles }
  ];
  listes.forEach(liste => {
    bloc.append("h4").text(liste.titre);
    const ul = bloc.append("ul");
    liste.items.forEach(item => ul.append("li").text(item));
  });

  bloc.append("h4").text("Parcours proposés (" + fiche.etablissement + ")");
  bloc.append("p").text(fiche.parcours.join(" · "));
  bloc.append("p").attr("class", "a-note").text(fiche.co_accreditation);
  bloc.append("p").attr("class", "a-note").text(fiche.insertion);

  bloc.append("a")
    .attr("href", fiche.lien_rapport)
    .attr("target", "_blank")
    .attr("rel", "noopener")
    .text("Lire le rapport du Hcéres (" + fiche.pages + ")");
}

// menu "Comparer avec" : tous les masters qui ont des chiffres, ranges par domaine
function dessinerMenuComparaison(zone, master) {
  const bloc = zone.append("div").attr("class", "a-comparaison");
  bloc.append("label").attr("for", "a-menu").text("Comparer avec : ");

  const menu = bloc.append("select")
    .attr("id", "a-menu")
    .on("change", event => {
      masterCompare = event.target.value === "" ? null : event.target.value;
      dessinerDetail();
    });

  menu.append("option").attr("value", "").text("aucun master");

  APP.data.domaines.forEach(domaine => {
    const groupe = menu.append("optgroup").attr("label", domaine.nom);
    const masters = domaine.masters
      .filter(m => m.id !== master.id && (aDesValeurs(m.stable) || aDesValeurs(m.salarie)))
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    masters.forEach(m => {
      groupe.append("option")
        .attr("value", m.id)
        .property("selected", m.id === masterCompare)
        .text(m.nom);
    });
  });
}

// legende : un trait par courbe + quand le seuil est atteint (emploi stable)
function dessinerLegende(zone, series, indicateur) {
  const legende = zone.append("div").attr("class", "a-legende");
  series.forEach(s => {
    const item = legende.append("div").attr("class", "a-legende-item");
    const svg = item.append("svg").attr("width", 26).attr("height", 10);
    svg.append("line")
      .attr("class", "a-courbe " + s.classe)
      .attr("x1", 2).attr("x2", 24)
      .attr("y1", 5).attr("y2", 5);

    const texte = item.append("span");
    texte.append("span").text(s.nom);
    if (indicateur === "stable") {
      texte.append("span").attr("class", "a-legende-seuil").text(" · 70 % " + texteSeuil(s.element.stable));
    }
  });
}

function dessinerCourbes(zone, series, indicateur) {
  const delais = APP.data.delais;
  const marge = A_MARGE;

  // meme echelle que les autres vues (0 a 100 %)
  const x = d3.scaleLinear().domain([6, 30]).range([marge.gauche, A_LARGEUR - marge.droite]);
  const y = d3.scaleLinear().domain([0, 100]).range([A_HAUTEUR - marge.bas, marge.haut]);

  const svg = zone.append("svg")
    .attr("class", "a-graphique")
    .attr("viewBox", "0 0 " + A_LARGEUR + " " + A_HAUTEUR);

  // grille horizontale tres claire
  svg.append("g")
    .attr("class", "a-grille")
    .selectAll("line")
    .data([20, 40, 60, 80, 100])
    .join("line")
    .attr("x1", marge.gauche)
    .attr("x2", A_LARGEUR - marge.droite)
    .attr("y1", v => y(v))
    .attr("y2", v => y(v));

  // axes
  svg.append("g")
    .attr("transform", "translate(0," + (A_HAUTEUR - marge.bas) + ")")
    .call(d3.axisBottom(x).tickValues(delais).tickFormat(d => d + " mois"));
  svg.append("g")
    .attr("transform", "translate(" + marge.gauche + ",0)")
    .call(d3.axisLeft(y).ticks(5));

  // seuil de 70 % : seulement pour l'emploi stable (c'est la que le seuil a un sens)
  if (indicateur === "stable") {
    svg.append("line")
      .attr("class", "seuil")
      .attr("x1", marge.gauche)
      .attr("x2", A_LARGEUR - marge.droite)
      .attr("y1", y(SEUIL))
      .attr("y2", y(SEUIL));
    // etiquette a droite (comme dans les vues d'Ilicia) : a gauche, les courbes partent souvent pres de 70 %
    svg.append("text")
      .attr("class", "texte-seuil")
      .attr("x", A_LARGEUR - marge.droite - 2)
      .attr("y", y(SEUIL) - 4)
      .attr("text-anchor", "end")
      .text("seuil 70 %");
  }

  const ligne = d3.line()
    .defined(p => p.valeur !== null)
    .x(p => x(p.delai))
    .y(p => y(p.valeur));

  // on dessine la moyenne en premier (dessous) et le master choisi en dernier (dessus)
  const ordre = series.slice().reverse();
  ordre.forEach(s => {
    const valeurs = s.element[indicateur];
    const points = delais.map((d, i) => ({ delai: d, valeur: valeurs[i] }));

    svg.append("path")
      .datum(points)
      .attr("class", "a-courbe " + s.classe)
      .attr("d", ligne);

    // pas de points sur la moyenne, elle reste discrete
    if (s.classe === "a-moyenne") return;
    svg.append("g")
      .selectAll("circle")
      .data(points.filter(p => p.valeur !== null))
      .join("circle")
      .attr("class", "a-point " + s.classe)
      .attr("cx", p => x(p.delai))
      .attr("cy", p => y(p.valeur))
      .attr("r", 4);
  });

  // master choisi : valeurs a 6 et 30 mois + un anneau la ou il atteint 70 %
  const valeurs = series[0].element[indicateur];
  if (valeurs[0] !== null) {
    svg.append("text")
      .attr("class", "texte-valeur")
      .attr("x", x(6) + 6)
      .attr("y", y(valeurs[0]) + 16)
      .text(Math.round(valeurs[0]) + " %");
  }
  if (valeurs[4] !== null) {
    svg.append("text")
      .attr("class", "texte-valeur")
      .attr("x", x(30) + 8)
      .attr("y", y(valeurs[4]) + 4)
      .text(Math.round(valeurs[4]) + " %");
  }
  if (indicateur === "stable") {
    const i = indiceSeuil(valeurs);
    if (i >= 0) {
      svg.append("circle")
        .attr("class", "a-anneau")
        .attr("cx", x(delais[i]))
        .attr("cy", y(valeurs[i]))
        .attr("r", 8);
    }
  }

  // survol : trait vertical au delai le plus proche + infobulle avec les valeurs
  // (l'infobulle #infobulle est creee par petits-multiples.js)
  const infobulle = d3.select("#infobulle");
  const repere = svg.append("line")
    .attr("class", "a-repere")
    .attr("y1", marge.haut)
    .attr("y2", A_HAUTEUR - marge.bas)
    .style("display", "none");

  svg.append("rect")
    .attr("class", "a-zone-survol")
    .attr("x", marge.gauche)
    .attr("y", marge.haut)
    .attr("width", A_LARGEUR - marge.gauche - marge.droite)
    .attr("height", A_HAUTEUR - marge.haut - marge.bas)
    .on("mousemove", event => {
      const [mx] = d3.pointer(event);
      const i = d3.leastIndex(delais, d => Math.abs(x(d) - mx));
      repere.attr("x1", x(delais[i])).attr("x2", x(delais[i])).style("display", null);

      infobulle.html("").style("display", "block").style("max-width", "260px");
      infobulle.append("strong").text(delais[i] + " mois après le diplôme");
      series.forEach(s => {
        const ligneTexte = infobulle.append("div");
        ligneTexte.append("span").attr("class", "a-pastille " + s.classe);
        ligneTexte.append("span").text(s.nom + " : " + pourcent(s.element[indicateur][i]));
      });

      // a gauche de la souris, car la vue A est sur la droite de l'ecran
      const largeurBulle = infobulle.node().offsetWidth;
      infobulle
        .style("left", (event.pageX - largeurBulle - 14) + "px")
        .style("top", (event.pageY - 10) + "px");
    })
    .on("mouseleave", () => {
      repere.style("display", "none");
      infobulle.style("display", "none").style("max-width", null);
    });
}

// salaire median : une seule valeur (18 mois), donc une barre par master
function dessinerSalaires(zone, series) {
  zone.append("p").attr("class", "a-note")
    .text("Le salaire médian n'est publié qu'à 18 mois, on ne compare donc qu'une valeur. " +
      "Pour le domaine, on a fait la moyenne des salaires médians de ses masters, ce qui donne une valeur approchée.");

  const salaireMax = d3.max(series, s => s.element.salaire_median_18 || 0);
  const x = d3.scaleLinear().domain([0, salaireMax || 1]).range([0, 260]);

  series.forEach(s => {
    const salaire = s.element.salaire_median_18;
    const bloc = zone.append("div").attr("class", "a-salaire");
    bloc.append("div").text(s.nom);

    if (!salaire) {
      bloc.append("div").attr("class", "a-salaire-nd").text("salaire non diffusé");
      return;
    }
    const svg = bloc.append("svg").attr("width", 340).attr("height", 24);
    svg.append("rect")
      .attr("class", "a-barre " + s.classe)
      .attr("x", 0)
      .attr("y", 4)
      .attr("height", 16)
      .attr("width", x(salaire));
    svg.append("text")
      .attr("class", "a-salaire-valeur")
      .attr("x", x(salaire) + 6)
      .attr("y", 17)
      .text(salaire.toLocaleString("fr-FR") + " €");
  });
}

// tableau des valeurs exactes (une ligne par courbe, une colonne par delai)
function dessinerTableau(zone, series, indicateur) {
  const details = zone.append("details").attr("class", "a-chiffres");
  details.append("summary").text("Voir les chiffres");
  const table = details.append("table");

  const entete = table.append("tr");
  entete.append("th").text("");
  APP.data.delais.forEach(d => entete.append("th").text(d + " mois"));

  series.forEach(s => {
    const tr = table.append("tr");
    tr.append("td").text(s.nom);
    s.element[indicateur].forEach(v => tr.append("td").text(pourcent(v)));
  });
}
