# Fiches de synthèse — Projet 06 : Expense Tracker React + Express + JSON

## 1. Vue d'architecture

```mermaid
flowchart LR
    U[Utilisateur] -->|clic / saisie| R[React<br/>port 5175]
    R -->|fetch JSON| A[Express<br/>port 5003]
    A --> Rt[expenseRoutes]
    Rt --> C[expenseController]
    C --> V[validateExpense<br/>Expense.js]
    V --> D[(expenses.json)]
    D -->|tableau d'objets| C
    C -->|JSON| R
    R -->|setState| UI[Nouveau rendu<br/>+ graphique CSS]
```

**Les couches et leur rôle :**

| Couche | Fichiers clés | Responsabilité | Ne fait PAS |
|---|---|---|---|
| Présentation | `components/`, `App.jsx` | Afficher, capturer les clics | Lire le fichier de données |
| État | `context/ExpenseContext.jsx` | Mémoriser dépenses, stats, filtres, erreurs | Parler HTTP directement |
| Client HTTP | `api/expenses.js` | Construire les requêtes `fetch` | Mettre à jour l'UI |
| API | `app.js`, `routes/`, `controllers/` | Valider, lire/écrire, calculer les stats | Générer du HTML |
| Données | `models/Expense.js`, `data/expenses.json` | Valider la structure et stocker | Connaître React |

## 2. Séquence d'une requête (liste + statistiques)

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant F as FilterBar.jsx
    participant C as ExpenseContext
    participant A as api/expenses.js
    participant E as Express
    participant Ctrl as expenseController
    participant DB as expenses.json

    U->>F: choisit une catégorie
    F->>C: onChange('categorie', 'Transport')
    C->>C: setFilters(...) puis setLoading(true)
    C->>A: fetchExpenses(params) ET fetchStats({mois})
    A->>E: GET /api/expenses?... + GET /api/expenses/stats?...
    E->>E: cors + express.json + routage (stats AVANT /:id)
    E->>Ctrl: asyncHandler(getExpenses / getStats)
    Ctrl->>DB: readExpenses() puis filter() + sort() / reduce()
    DB-->>Ctrl: tableau de dépenses
    Ctrl-->>E: réponses JSON
    E-->>A: réponses
    A-->>C: [liste, statistiques]
    C->>C: setExpenses + setStats + setLoading(false)
    C-->>U: grille actualisée + barres du graphique
```

## 3. Modèle de données

```mermaid
erDiagram
    EXPENSE {
        String _id PK "24 caractères hex"
        String description "required, trim, max 120"
        Number montant "required, > 0"
        String categorie "enum CATEGORIES, défaut Autre"
        String date "AAAA-MM-JJ réelle, pas future"
        String createdAt "ISO, ajouté à la création"
        String updatedAt "ISO, modifié à chaque PUT"
    }
```

Stockage : un tableau JSON dans **`backend/data/expenses.json`**. Créé au premier lancement avec 8 dépenses du mois courant, puis conservé entre les redémarrages.

## 4. Arbre des fichiers

```text
06-Expense-Tracker/
├── README.md
├── start.ps1
├── status.ps1
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── data/expenses.json          ← les 8 dépenses (créé au 1er lancement)
│   ├── server.js                    ← point d'entrée
│   └── src/
│       ├── app.js                   ← configuration Express
│       ├── config/db.js             ← lecture/écriture du fichier JSON
│       ├── models/Expense.js        ← validations
│       ├── controllers/expenseController.js ← CRUD + stats
│       ├── routes/expenseRoutes.js  ← 6 routes + wrapper async
│       ├── middleware/errorMiddleware.js ← 404 + erreurs JSON
│       └── utils/seed.js            ← 8 dépenses de démo
├── frontend/
│   ├── package.json
│   ├── index.html                   ← div#root
│   ├── vite.config.js               ← port 5175
│   └── src/
│       ├── main.jsx                 ← montage React
│       ├── App.jsx                  ← routes + 3 pages
│       ├── styles.css               ← dont le graphique en barres
│       ├── api/expenses.js          ← fetch (base /api)
│       ├── context/ExpenseContext.jsx ← état global
│       └── components/
│           ├── Navbar.jsx
│           ├── ExpenseForm.jsx
│           ├── ExpenseCard.jsx
│           ├── ExpenseList.jsx
│           ├── FilterBar.jsx
│           └── SummaryPanel.jsx
└── docs/
    ├── GUIDE.md
    ├── FICHES.md
    ├── RECONSTRUCTION.md
    ├── EXAMEN.md
    ├── CORRIGE.md
    └── ORAL.md
```

## 5. Les 6 routes de l'API (à apprendre par cœur)

| Verbe | URL | Action | Code succès | Code d'erreur typique |
|---|---|---|---|---|
| GET | `/api/expenses` | Lister + filtres + tri | 200 | 500 |
| GET | `/api/expenses/stats` | Totaux, catégories, mois | 200 | 500 |
| GET | `/api/expenses/:id` | Lire une dépense | 200 | 400 (id invalide), 404 |
| POST | `/api/expenses` | Créer | 201 | 400 (validation) |
| PUT | `/api/expenses/:id` | Modifier | 200 | 400, 404 |
| DELETE | `/api/expenses/:id` | Supprimer | 200 | 400, 404 |

⚠️ `/stats` **avant** `/:id` dans le routeur, sinon `stats` est interprété comme identifiant → 400.

Codes HTTP utiles :

| Code | Nom | Quand ? |
|---|---|---|
| 200 | OK | Lecture ou modification réussie |
| 201 | Created | Ressource créée (POST) |
| 400 | Bad Request | Entrée invalide (id, montant, date, catégorie) |
| 404 | Not Found | Route ou ressource introuvable |
| 500 | Internal Server Error | Erreur non prévue |

## 6. Règles de validation à retenir

| Champ | Règle | Astuce |
|---|---|---|
| `description` | requis, texte, ≤ 120 caractères après `trim()` | `trim()` d'abord, puis test de longueur |
| `montant` | requis, nombre, **strictement > 0** | tester `=== ''` avant `Number()` car `Number('') === 0` |
| `categorie` | dans `CATEGORIES`, défaut `Autre` | `CATEGORIES.includes(...)` |
| `date` | `AAAA-MM-JJ`, réelle, ≤ aujourd'hui | `Date.UTC` + comparaison des composantes, puis comparaison de chaînes ISO |
| `partial` | PUT : ne valider que les champs envoyés | `Object.hasOwn(source, name)` |

## 7. Les hooks React vus dans ce projet

| Hook | Rôle | Exemple ici |
|---|---|---|
| `useState` | Stocker une valeur locale | `expenses`, `stats`, `filters`, `form`, `editing` |
| `useEffect` | Effet après rendu | charger liste + stats quand `filters` change |
| `useCallback` | Mémoïser une fonction | `loadExpenses`, `updateFilters`, `refresh` |
| `useMemo` | Mémoïser une valeur calculée | l'objet `value` du contexte |
| `useContext` | Lire un contexte | `useExpenses()` |

Règle : `useEffect` avec `[filters, loadExpenses]` se relance quand l'une des dépendances change.

## 8. Trois patterns à retenir

### a) Rechargement cohérent après écriture
```js
const addExpense = useCallback(async (data) => {
  await api.createExpense(data);
  await refresh(); // liste ET statistiques recalculées par l'API
}, [refresh]);
```

### b) Gestion centralisée des erreurs (backend)
```js
// contrôleur : pas de try/catch
export async function getExpenses(req, res) { ... }
// route : on enveloppe
router.get('/', asyncHandler(getExpenses));
// middleware final : une seule réponse JSON
app.use(errorHandler);
```

### c) Composant contrôlé + graphique CSS
```jsx
<input name="montant" value={form.montant} onChange={handleChange} />
<div className="chart-fill" style={{ width: `${(item.total / maximum) * 100}%` }} />
```

## 9. Pièges classiques (et leur symptôme)

| Erreur | Symptôme | Correction |
|---|---|---|
| `dotenv.config()` après `app.listen()` | `PORT` toujours à 5003 | Appeler `config()` en premier |
| Middlewares d'erreur avant les routes | Toutes les requêtes → 404 | Les mettre en fin de `app.js` |
| `/:id` déclaré avant `/stats` | `GET /stats` → 400 « Identifiant invalide » | Déclarer `/stats` avant `/:id` |
| `validateExpense` oublié dans le PUT | Montant négatif accepté | `validateExpense(req.body, { partial: true })` |
| Ordre des spreads inversé `{ ...clean, ...ancien }` | La réponse contient l'ancienne dépense | Mettre `...clean` **après** `...expenses[index]` |
| `writeExpenses` oublié | Réponse correcte mais rien n'est sauvegardé | Réécrire le fichier après chaque modification |
| `Number('')` non testé | Montant vide accepté comme 0 | Tester `source.montant === ''` avant |
| Date future acceptée | Statistiques du mois futur | Comparer avec `formatLocalDate(new Date())` |
| `Promise.all` oublié | Stats affichées en retard | Lancer les deux requêtes en parallèle |
| `useCallback` oublié sur `loadExpenses` | Requêtes en boucle | Mémoïser la fonction |
| `Key` manquant dans `.map()` | Warning React, UI qui clignote | `key={expense._id}` |
| `Content-Type` absent | `req.body` = `undefined` | Header + `express.json()` |
| CORS oublié | Erreur dans la console du navigateur | `app.use(cors(...))` |

## 10. Méthode pour réécrire sans regarder

1. **Dessine** l'architecture (les couches + le sens des flèches).
2. **Écris le modèle** `Expense.js` en premier : c'est le contrat du projet.
3. **Écris les contrôleurs** : `getExpenses`, `getStats`, puis le CRUD.
4. **Écris les routes** en plaçant `/stats` avant `/:id`.
5. **Écris `app.js`** : cors → json → health → expenses → 404 → erreurs.
6. **Écris `server.js`** : config → `await connectDB()` → `listen()`.
7. **Côté frontend** : `main.jsx` → `App.jsx` → `api/expenses.js` → `ExpenseContext.jsx` → composants → CSS.
8. **Vérifie** avec `EXAMEN.md` sans consulter `CORRIGE.md`.

> Astuce : si tu bloques sur une ligne, relis **l'explication** dans `GUIDE.md`, pas le code. Puis recopie de mémoire.

## 11. Vocabulaire à placer dans une explication orale

- **Persistance** : capacité à conserver les données entre deux exécutions (ici, le fichier JSON).
- **CRUD** : Create, Read, Update, Delete.
- **Middleware** : fonction qui s'exécute entre la requête et la réponse.
- **Routeur** : objet qui associe méthode HTTP + chemin à un contrôleur.
- **Validation** : contrôle des données avant écriture (ici, une fonction pure).
- **Agrégation** : calcul de totaux avec `reduce()` (par catégorie, par mois).
- **État contrôlé** : valeur d'un champ détenue par React, pas par le DOM.
- **Immuabilité** : remplacer l'état plutôt que le modifier sur place.
- **CORS** : mécanisme de sécurité du navigateur entre deux origines différentes.
- **Import dynamique** : `await import(...)` chargé seulement au besoin (évite un cycle).
