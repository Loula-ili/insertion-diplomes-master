# prepare_data.py - Ilicia
# fabrique data/insersup.json et data/informatique-universites.json a partir de l'api InserSup
# lancer depuis la racine : python scripts/prepare_data.py

import json
import re
import unicodedata
import urllib.parse
import urllib.request

URL = "https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-insersup/exports/json"

DELAIS = [6, 12, 18, 24, 30]
SORTIE = "data/insersup.json"
SORTIE_INFORMATIQUE = "data/informatique-universites.json"

# code etablissement de Lyon 1 dans InserSup (pour la mettre en avant)
CODE_LYON1 = "0691774D"

# nom du domaine dans les donnees -> id et nom sur le site
DOMAINES = {
    "Sciences, technologies, santé": ("sts", "Sciences, technologies, santé"),
    "Droit, économie, gestion": ("deg", "Droit, économie, gestion"),
    "Lettres, langues et arts": ("lla", "Lettres, langues, arts"),
    "Sciences humaines et sociales": ("shs", "Sciences humaines et sociales"),
}

MASTERS_AVEC_PARCOURS = ["informatique"]

# sigles qu'on laisse en majuscules
SIGLES = ["MIAGE", "MIASHS", "STAPS", "MEEF", "AES", "TIC", "FLE", "RH", "ESS", "BTP"]


def telecharger():
    # masters LMD de la promo 2022, que les lignes "ensemble" (pas par sexe, nationalite...)
    filtre = ('type_diplome="Master LMD" and promo="2022" and genre="ensemble" '
              'and nationalite="ensemble" and obtention_diplome="ensemble" '
              'and regime_inscription="ensemble"')
    url = URL + "?" + urllib.parse.urlencode({"where": filtre})
    print("telechargement...")
    reponse = urllib.request.urlopen(url)
    lignes = json.load(reponse)
    print(len(lignes), "lignes")
    return lignes


def valeur(ligne, champ):
    # "nd" = pas diffuse (moins de 20 sortants), on met None -> null dans le json
    v = ligne.get(champ)
    if v is None or v == "" or v == "nd":
        return None
    return float(v)


def promo(ligne):
    # attention promo est parfois une liste, les petites formations sont regroupees sur 2 promos
    p = ligne["promo"]
    if type(p) == list:
        return tuple(p)
    return (p,)


def fabriquer_id(texte):
    # "DROIT DE L'ECONOMIE" -> "droit-de-l-economie"
    texte = unicodedata.normalize("NFD", texte).encode("ascii", "ignore").decode()
    texte = texte.lower()
    texte = re.sub("[^a-z0-9]+", "-", texte)
    return texte.strip("-")


def joli_nom(libelle):
    # les noms sont en majuscules dans les donnees
    nom = libelle.capitalize()
    for sigle in SIGLES:
        nom = re.sub(r"\b" + sigle + r"\b", sigle, nom, flags=re.IGNORECASE)
    return nom


def arrondi(v):
    if v is None:
        return None
    return round(v, 1)


def filtrer(lignes, national):
    # national = True -> lignes "National" (une par master)
    # national = False -> lignes par etablissement (pour les moyennes des domaines)
    # on enleve les totaux "Tout master LMD" et "Tous domaines"
    res = []
    for l in lignes:
        if l["libelle_diplome"] == "Tout master LMD":
            continue
        if l["uo_lib"] == "National":
            if national:
                res.append(l)
        else:
            if not national and l["dom_lib"] != "Tous domaines disciplinaires":
                res.append(l)
    return res


def garder_une_promo(lignes):
    # un meme master peut etre la 3 fois : 2022 seule, 2021+2022, 2022+2023
    # on prend 2022 seule, sinon 2021+2022
    par_diplome = {}
    for l in lignes:
        code = l["diplome"]
        if code not in par_diplome:
            par_diplome[code] = {}
        par_diplome[code][promo(l)] = l

    res = []
    for code in par_diplome:
        versions = par_diplome[code]
        if ("2022",) in versions:
            res.append(versions[("2022",)])
        elif ("2021", "2022") in versions:
            res.append(versions[("2021", "2022")])
    return res


def moyenne_ponderee(lignes, champ_taux, champ_poids):
    # moyenne ponderee par le nombre de sortants
    # (un etablissement avec 300 diplomes compte plus qu'un avec 30)
    somme = 0
    total = 0
    for l in lignes:
        taux = valeur(l, champ_taux)
        poids = valeur(l, champ_poids)
        if taux is None or poids is None or poids == 0:
            continue
        somme = somme + taux * poids
        total = total + poids
    if total == 0:
        return None
    return somme / total


def construire_master(ligne):
    id_master = fabriquer_id(ligne["libelle_diplome"])

    sortants = valeur(ligne, "nb_sortants_6")
    if sortants is None:
        sortants = valeur(ligne, "nb_sortants_30")
    if sortants is None:
        sortants = 0

    stable = []
    salarie = []
    for d in DELAIS:
        stable.append(arrondi(valeur(ligne, "tx_sortants_en_emploi_stable_" + str(d))))
        salarie.append(arrondi(valeur(ligne, "tx_sortants_en_emploi_sal_fr_" + str(d))))

    salaire = valeur(ligne, "salaire_q2_18")
    if salaire is not None:
        salaire = int(salaire)

    master = {
        "id": id_master,
        "nom": joli_nom(ligne["libelle_diplome"]),
        "sortants": int(sortants),
        "stable": stable,
        "salarie": salarie,
        "salaire_median_18": salaire,
        "parcours_disponibles": id_master in MASTERS_AVEC_PARCOURS,
    }
    # si c'est 2 promos regroupees on le note
    if promo(ligne) != ("2022",):
        master["promos"] = list(promo(ligne))
    return master


def construire_json(lignes):
    nationales = garder_une_promo(filtrer(lignes, True))

    # pour les domaines on prend seulement la promo 2022 seule
    etablissements = []
    for l in filtrer(lignes, False):
        if promo(l) == ("2022",):
            etablissements.append(l)

    # les lignes "National" n'ont pas de domaine (c'est marque "Tous domaines")
    # donc on le recupere dans les lignes etablissement avec le meme code diplome
    domaine_du_diplome = {}
    for l in filtrer(lignes, False):
        domaine_du_diplome[l["diplome"]] = l["dom_lib"]

    domaines = []
    for dom_lib in DOMAINES:
        id_dom = DOMAINES[dom_lib][0]
        nom_dom = DOMAINES[dom_lib][1]

        lignes_dom = []
        for l in etablissements:
            if l["dom_lib"] == dom_lib:
                lignes_dom.append(l)

        stable = []
        salarie = []
        for d in DELAIS:
            stable.append(arrondi(moyenne_ponderee(lignes_dom, "tx_sortants_en_emploi_stable_" + str(d), "nb_sortants_" + str(d))))
            salarie.append(arrondi(moyenne_ponderee(lignes_dom, "tx_sortants_en_emploi_sal_fr_" + str(d), "nb_sortants_" + str(d))))

        salaire = moyenne_ponderee(lignes_dom, "salaire_q2_18", "nb_sortants_18")
        if salaire is not None:
            salaire = round(salaire)

        masters = []
        for l in nationales:
            if domaine_du_diplome.get(l["diplome"]) == dom_lib:
                masters.append(construire_master(l))
        # les plus gros masters en premier
        masters.sort(key=lambda m: m["sortants"], reverse=True)

        domaines.append({
            "id": id_dom,
            "nom": nom_dom,
            "stable": stable,
            "salarie": salarie,
            "salaire_median_18": salaire,
            "masters": masters,
        })
        print(id_dom, stable, len(masters), "masters")

    return {
        "source": "InserSup (MESR-SIES), édition " + lignes[0]["date_jeu"] + ", masters LMD, promotion 2022, niveau national",
        "delais": DELAIS,
        "domaines": domaines,
    }


def construire_informatique(lignes):
    # master Informatique dans chaque etablissement (pour le niveau 3)
    # on garde la promo 2022 seule et au moins 30 diplomes
    etablissements = []
    for l in lignes:
        if l["libelle_diplome"] != "INFORMATIQUE" or l["uo_lib"] == "National":
            continue
        if promo(l) != ("2022",):
            continue

        sortants = valeur(l, "nb_sortants_6")
        if sortants is None:
            sortants = valeur(l, "nb_sortants_30")
        if sortants is None or sortants < 30:
            continue

        stable = []
        salarie = []
        for d in DELAIS:
            stable.append(arrondi(valeur(l, "tx_sortants_en_emploi_stable_" + str(d))))
            salarie.append(arrondi(valeur(l, "tx_sortants_en_emploi_sal_fr_" + str(d))))

        salaire = valeur(l, "salaire_q2_18")
        if salaire is not None:
            salaire = int(salaire)

        etablissements.append({
            "nom": l["uo_lib"],
            "lyon1": l["etablissement"] == CODE_LYON1,
            "sortants": int(sortants),
            "stable": stable,
            "salarie": salarie,
            "salaire_median_18": salaire,
        })

    # du plus grand au plus petit
    etablissements.sort(key=lambda e: e["sortants"], reverse=True)
    print(len(etablissements), "etablissements pour le master informatique")

    return {
        "source": "InserSup (MESR-SIES), édition " + lignes[0]["date_jeu"] + ", master Informatique par établissement, promotion 2022",
        "delais": DELAIS,
        "etablissements": etablissements,
    }


lignes = telecharger()

resultat = construire_json(lignes)
f = open(SORTIE, "w", encoding="utf-8")
json.dump(resultat, f, ensure_ascii=False, indent=1)
f.close()
print("ok ->", SORTIE)

informatique = construire_informatique(lignes)
f = open(SORTIE_INFORMATIQUE, "w", encoding="utf-8")
json.dump(informatique, f, ensure_ascii=False, indent=1)
f.close()
print("ok ->", SORTIE_INFORMATIQUE)
