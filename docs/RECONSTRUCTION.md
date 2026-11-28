# Reconstruction à trous — Projet 06

Exercice : recopie chaque fichier dans `reconstruction/` **sans regarder le code original**.
Les trous `[...]` sont des indices. Si tu bloques, lis l'explication correspondante dans `GUIDE.md`, puis réécris.

---

## 1. Validation — `backend/src/models/Expense.js`

```js
export const CATEGORIES = ['Alimentation', 'Transport', 'Logement', 'Loisirs', 'Santé', 'Autre'];

export function formatLocalDate(date) {
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, '[...]');
  const jour = String(date.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}

export function isRealDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return [...];
  const [annee, mois, jour] = value.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return (
    date.getUTCFullYear() === annee &&
    date.getUTCMonth() === mois - 1 &&
    date.getUTCDate() === [...]
  );
}

export function validateExpense(input, { partial = [...] } = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const clean = {};
  const has = (name) => Object.hasOwn(source, name);

  // description : absent autorisé en partial, sinon chaîne non vide et ≤ 120
  // montant : Number(...), > 0, attention à la chaîne vide
  // categorie : défaut 'Autre', sinon CATEGORIES.includes(...)
  // date : isRealDate(...) puis comparaison avec formatLocalDate(new Date())

  if (Object.keys(errors).length > 0) {
    const error = new Error('Données invalides');
    error.name = '[...]';
    error.status = [...];
    error.errors = [...];
    throw error;
  }
  return [...];
}
```

## 2. Contrôleur — `backend/src/controllers/expenseController.js`

```js
const ID_PATTERN = /[...]/;
const MOIS_PATTERN = /^\d{4}-\d{2}$/;
const newId = () => randomBytes(12).toString('hex');
const arrondir = (nombre) => Math.round(nombre * 100) / [...];

export async function getExpenses(req, res) {
  const { categorie = '', date = '', mois = '', tri = 'dateDesc' } = [...];
  let expenses = await readExpenses();

  if (categorie) expenses = expenses.filter((e) => [...]);
  if (date) expenses = expenses.filter((e) => e.date === date);
  if (MOIS_PATTERN.test(mois)) expenses = expenses.filter((e) => [...]);

  const sorters = {
    dateDesc: (a, b) => b.date.localeCompare(a.date),
    dateAsc: [...],
    montantDesc: [...],
    montantAsc: [...],
    description: (a, b) => a.description.localeCompare(b.description, 'fr'),
  };
  expenses.sort(sorters[tri] || [...]);
  res.status(200).json(expenses);
}

export async function getStats(req, res) {
  const { mois = '' } = req.query;
  const toutes = await readExpenses();
  const liste = MOIS_PATTERN.test(mois)
    ? toutes.filter((e) => e.date.startsWith(mois))
    : [...];

  const total = arrondir(liste.reduce((somme, e) => somme + [...], 0));

  const parCategorie = CATEGORIES.map((categorie) => {
    const depenses = liste.filter((e) => e.categorie === categorie);
    return {
      categorie,
      total: arrondir(depenses.reduce((somme, e) => somme + e.montant, 0)),
      nombre: depenses.[...],
    };
  }).sort((a, b) => b.total - a.total);

  const sommesParMois = liste.reduce((acc, e) => {
    const cle = e.date.slice(0, 7);
    acc[cle] = (acc[cle] || 0) + [...];
    return acc;
  }, {});

  const parMois = Object.entries(sommesParMois)
    .map(([cle, somme]) => ({ mois: cle, total: arrondir(somme) }))
    .sort((a, b) => a.mois.localeCompare(b.mois));

  res.status(200).json({ total, nombre: liste.length, parCategorie, parMois, moisFiltre: mois });
}
```

Complète ensuite `getExpenseById` (id invalide → 400, introuvable → 404), `createExpense` (`validateBook` → ici `validateExpense`, `_id`, 2 timestamps, `push`, `writeExpenses`), `updateExpense` (`findIndex` + `validateExpense(..., { partial: true })` + `{ ...ancien, ...clean, updatedAt }`) et `deleteExpense` (`splice`).

## 3. Routeur — `backend/src/routes/expenseRoutes.js`

```js
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).[...](next);
};

const router = express.Router();

// ATTENTION à l'ordre : '/stats' AVANT '/:id'
router.get('/stats', asyncHandler(getStats));
router.route('/').get(asyncHandler(getExpenses)).post(asyncHandler([...]));
router
  .route('/[...]')
  .get(asyncHandler(getExpenseById))
  .put(asyncHandler(updateExpense))
  .delete(asyncHandler(deleteExpense));

export default router;
```

## 4. Middleware d'erreur — `backend/src/middleware/errorMiddleware.js`

```js
export function notFound(req, res, next) {
  const error = new Error(`Route inconnue : ${req.method} ${req.originalUrl}`);
  error.status = [...];
  next([...]);
}

export function errorHandler(err, req, res, next) {
  let status = err.status || [...];
  let message = err.message || 'Erreur serveur';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => [...]).join(' | ');
  }

  res.status(status).json({ success: [...], status, message });
}
```

## 5. Application Express — `backend/src/app.js`

Ordre à respecter (écris les 7 lignes) :

```text
1. const app = express()
2. app.use(cors(...))              ← origine http://localhost:5175
3. app.use(express.json())
4. app.get('/api/health', ...)
5. app.use('/api/expenses', expenseRoutes)
6. app.use(notFound)
7. app.use(errorHandler)
```

## 6. Client HTTP — `frontend/src/api/expenses.js`

```js
const BASE_URL = import.meta.env.VITE_API_URL || '[...]';

async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    [...options],
    headers: { 'Content-Type': 'application/json', ...(options.headers || [...]) },
  });
  const data = response.status === 204 ? null : await response.[...]();
  if (!response.ok) throw new Error(data?.[...] || `Erreur HTTP ${response.status}`);
  return data;
}

function buildQuery(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => [...])
  ).toString();
  return query ? `?${query}` : '';
}
```

## 7. Contexte — `frontend/src/context/ExpenseContext.jsx`

```js
const loadExpenses = useCallback(async (params = filters) => {
  setLoading([...]);
  setError([...]);
  try {
    const [liste, statistiques] = await [...]([
      api.fetchExpenses(params),
      api.fetchStats({ mois: params.mois }),
    ]);
    setExpenses(liste);
    setStats(statistiques);
  } catch (err) {
    setError([...]);
  } finally {
    setLoading([...]);
  }
}, [filters]);

const refresh = useCallback(() => loadExpenses(), [loadExpenses]);

const addExpense = useCallback(async (data) => {
  await api.createExpense(data);
  await [...];
}, [refresh]);
```

## 8. Chargement centralisé — `frontend/src/App.jsx`

```js
useEffect(() => {
  loadExpenses([...]);
}, [filters, loadExpenses]);
```

## 9. Graphique CSS — `frontend/src/components/SummaryPanel.jsx`

```jsx
const maximum = Math.max(1, ...stats.parCategorie.map((item) => item.total));

<div className="chart-fill" style={{ width: `${(item.total / maximum) * 100}%` }} />
```

---

## Vérification finale

Quand tu as terminé, relis `EXAMEN.md` et réponds sans regarder ni le projet original ni ta reconstruction. C'est seulement là que tu pourras considérer le projet 06 comme terminé.
