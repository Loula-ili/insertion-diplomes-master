# prepare_data.py - Ilicia
# fabrique data/insersup.json a partir de l'api InserSup
# lancer depuis la racine : python scripts/prepare_data.py
# PAS FINI

import json
import urllib.parse
import urllib.request

URL = "https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-insersup/exports/json"

DELAIS = [6, 12, 18, 24, 30]
SORTIE = "data/insersup.json"

# dom_lib -> (id, nom sur le site)
# TODO verifier les libelles exacts dans les donnees
DOMAINES = {
    "Sciences, technologies et santé": ("sts", "Sciences, technologies, santé"),
    "Droit, économie et gestion": ("deg", "Droit, économie, gestion"),
    "Lettres, langues, arts": ("lla", "Lettres, langues, arts"),
    "Sciences humaines et sociales": ("shs", "Sciences humaines et sociales"),
}

MASTERS_AVEC_PARCOURS = ["informatique"]


def telecharger():
    # masters LMD, promo 2022, tout en "ensemble"
    filtre = ('type_diplome="Master LMD" and promo="2022" and genre="ensemble" '
              'and nationalite="ensemble" and obtention_diplome="ensemble" '
              'and regime_inscription="ensemble"')
    url = URL + "?" + urllib.parse.urlencode({"where": filtre})
    # TODO urlopen + json.load
    return []


def valeur(ligne, champ):
    # "nd" = non diffuse (moins de 20 sortants) -> None
    v = ligne.get(champ)
    if v is None or v == "" or v == "nd":
        return None
    return float(v)


def filtrer(lignes, national):
    # national = True : lignes uo_lib == "National" (pour les masters)
    # national = False : lignes par etablissement (pour les moyennes des domaines)
    # TODO
    return []


def moyenne_ponderee(lignes, champ_taux, champ_poids):
    # ex : moyenne_ponderee(lignes_sts, "tx_sortants_en_emploi_stable_6", "nb_sortants_6")
    # TODO somme(taux * poids) / somme(poids), sans les None, arrondi a 1 chiffre
    return None


def construire_master(ligne):
    # TODO id a partir de libelle_diplome (minuscules, tirets, sans accents)
    # TODO stable = tx_sortants_en_emploi_stable_6 ... _30
    # TODO salarie = tx_sortants_en_emploi_sal_fr_6 ... _30
    # TODO salaire_median_18 = salaire_q2_18
    return {}


def construire_json(lignes):
    nationales = filtrer(lignes, True)
    etablissements = filtrer(lignes, False)

    # TODO pour chaque domaine :
    #  stable et salarie = moyennes ponderees par nb_sortants des lignes etablissement
    #  masters = lignes nationales du domaine
    # TODO verifier qu'on retombe sur les valeurs actuelles (STS : 68 75 80 82 84)
    return {
        "source": "InserSup (MESR-SIES), édition 2026_S1, masters LMD, promotion 2022, niveau national",
        "delais": DELAIS,
        "domaines": [],
    }


if __name__ == "__main__":
    lignes = telecharger()
    resultat = construire_json(lignes)
    # TODO ecrire le fichier quand ca marche
    # with open(SORTIE, "w", encoding="utf-8") as f:
    #     json.dump(resultat, f, ensure_ascii=False, indent=2)
    print("pas fini")
