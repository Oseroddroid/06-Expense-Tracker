# Projet 06 — Expense Tracker (React + Express + JSON)

Suivi de dépenses construit **de zéro** : ajout, modification, suppression, filtres par catégorie / date / mois, tri par montant ou date, et statistiques avec graphique en barres CSS.

## Démarrage

⚠️ **Il faut garder DEUX terminaux ouverts en même temps.** Si tu fermes un terminal, le serveur s'arrête et le navigateur affiche `ERR_CONNECTION_REFUSED`.

Les ports sont **5003 pour l'API** et **5175 pour Vite** (5000 et 5173 sont déjà utilisés par d'autres projets de cette machine).

**Astuce réseau** : le registre npm par défaut est très lent ici. Utilise le miroir (une seule fois) :
```powershell
npm config set registry https://registry.npmmirror.com
```

### Terminal 1 — Backend
```powershell
cd backend
npm install
npm run dev
```
→ API sur `http://localhost:5003` (laisser ce terminal ouvert)

> Aucun MongoDB à installer : les dépenses sont stockées dans **`backend/data/expenses.json`**. Ce fichier est créé automatiquement au premier lancement avec **8 dépenses de démo datées du mois courant**, et **les modifications sont conservées** au redémarrage.
> Pour vider la base : supprime `backend/data/expenses.json`, puis relance le backend.

### Terminal 2 — Frontend
```powershell
cd frontend
npm install
npm run dev
```
→ Interface sur `http://localhost:5175` (laisser ce terminal ouvert)

Ouvre ensuite **http://localhost:5175** dans le navigateur.

## Scripts pratiques (Windows)

```powershell
.\status.ps1   # état des dépendances, des ports et des processus
.\start.ps1    # lance les deux serveurs dans deux fenêtres séparées
```

## Vérification rapide

```powershell
Invoke-RestMethod http://localhost:5003/api/health
Invoke-RestMethod http://localhost:5003/api/expenses
Invoke-RestMethod "http://localhost:5003/api/expenses?categorie=Transport&tri=montantDesc"
Invoke-RestMethod "http://localhost:5003/api/expenses/stats?mois=2026-11"
```

## Structure des docs

| Fichier | Contenu |
|---|---|
| `docs/GUIDE.md` | Explication **ligne par ligne** de tous les fichiers |
| `docs/FICHES.md` | Schémas Mermaid, tables, vocabulaire, méthode de réécriture |
| `docs/RECONSTRUCTION.md` | Exercices à trous à recopier de mémoire |
| `docs/EXAMEN.md` | Examen de fin de projet (à faire **sans** regarder le code), barème /40 |
| `docs/CORRIGE.md` | Corrigé — à n'ouvrir **qu'après** l'examen |
| `docs/ORAL.md` | Script d'explication orale de 5 à 7 minutes |

## Parcours recommandé

1. Lire `docs/FICHES.md` (10 min).
2. Lire `docs/GUIDE.md` en suivant l'ordre des fichiers.
3. Lancer l'app et jouer avec l'interface.
4. Recopier les fichiers dans `reconstruction/` sans regarder.
5. Passer `docs/EXAMEN.md`, puis comparer avec `docs/CORRIGE.md`.
6. Passer au projet suivant.
