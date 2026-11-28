# Corrigé — Examen Projet 06

> À n'ouvrir **qu'après** avoir tenté l'examen sans regarder le code.

---

## Partie A — Compréhension

**1.** `dotenv.config()` lit le fichier `.env` et remplit `process.env`. S'il est appelé après, `process.env.PORT` est encore vide au moment où `app.listen()` le lit, et le serveur écouterait sur le mauvais port (ici 5003).

**2.** `400 Bad Request` = la requête est mal formée (ex. id `123`, montant négatif, date future). `404 Not Found` = la requête est correcte mais la ressource n'existe pas (ex. `/api/expenses/<id valide mais inexistant>`).

**3.** Express exécute les middlewares dans l'ordre. Si `notFound` arrive avant les routes, il intercepte **toutes** les requêtes et renvoie 404 avant que le routeur ne soit atteint. `errorHandler` doit rester après pour recevoir les `next(err)`.

**4.** `asyncHandler` enveloppe le contrôleur, appelle sa Promise et transmet le rejet à `next`. Express 4 ne capture pas automatiquement les erreurs des fonctions `async` : sans ce wrapper, une erreur de validation ou de lecture de fichier resterait non gérée. Il est défini dans le routeur pour éviter un fichier supplémentaire.

**5.** L'étalement se fait de gauche à droite : `...clean` doit venir **après** `...expenses[index]`, sinon les anciennes valeurs écrasent les nouvelles et la réponse contient l'ancienne dépense. `updatedAt` est ajouté après pour ne pas être écrasé ; `_id` et `createdAt` restent intacts car `clean` ne les contient pas.

**6.** En PUT, le formulaire n'envoie parfois qu'un seul champ. Avec `partial: true`, `validateExpense` ignore les champs absents au lieu de les déclarer obligatoires. `Object.hasOwn(source, name)` permet de distinguer « absent » et « présent mais vide ».

**7.** On construit une date avec `Date.UTC(annee, mois - 1, jour)`. Si le jour n'existe pas, JavaScript déborde sur le mois suivant. En comparant `getUTCFullYear()`, `getUTCMonth()` et `getUTCDate()` avec les valeurs saisies, on détecte le décalage et on refuse la date.

**8.** `Number('')` renvoie `0`. Sans ce test, un montant vide serait accepté comme un montant de 0 € alors que la règle exige une valeur strictement positive.

**9.** Express teste les routes dans l'ordre d'enregistrement. Avec `/:id` avant `/stats`, le mot `stats` serait traité comme un identifiant : `ID_PATTERN.test('stats')` échouerait et le contrôleur renverrait 400 au lieu des statistiques.

**10.** Les deux requêtes sont indépendantes. `Promise.all` les lance en parallèle et attend les deux réponses : l'écran affiche la liste et les statistiques en même temps, avec le même jeu de filtres, au lieu d'attendre deux allers-retours successifs.

---

## Partie B — Prédiction

**11.** Statut **400**. `validateExpense` collecte trois erreurs et `errorHandler` concatène les messages :

`La description est obligatoire | Le montant doit être supérieur à 0 | La date doit être au format AAAA-MM-JJ et exister`

Format de réponse : `{ success: false, status: 400, message: "..." }`. Aucune écriture n'est faite dans le fichier JSON.

**12.** Statut **400**, message `Identifiant invalide`. La route `/:id` correspond à `/stats`, donc `getExpenseById` est appelé avec `id = 'stats'`. La regex des 24 caractères hex échoue : le contrôleur court-circuite avant la lecture du fichier. Le tableau de bord affiche l'erreur et le graphique reste vide.

**13.** Le navigateur bloque la réponse avec une erreur du type :
`Access to fetch at 'http://localhost:5003/...' from origin 'http://localhost:5175' has been blocked by CORS policy`.
La requête peut atteindre le serveur, mais `fetch` rejette la Promise : le contexte affiche le message d'erreur et aucune dépense n'apparaît.

**14.** `fetch` utilise ses valeurs par défaut : méthode `GET`, pas de corps. `createExpense` enverrait donc un **GET** sur `/api/expenses` : le backend renverrait la liste des dépenses au lieu de créer une dépense. Le champ `message` de l'erreur éventuelle serait lu depuis cette liste, d'où un comportement confuse.

---

## Partie C — Écriture de mémoire

### 15. Validation `Expense.js`

```js
export const CATEGORIES = ['Alimentation', 'Transport', 'Logement', 'Loisirs', 'Santé', 'Autre'];

function makeValidationError(errors) {
  const error = new Error('Données invalides');
  error.name = 'ValidationError';
  error.status = 400;
  error.errors = errors;
  return error;
}

export function validateExpense(input, { partial = false } = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const clean = {};
  const has = (name) => Object.hasOwn(source, name);

  if (!has('description')) {
    if (!partial) errors.description = { message: 'La description est obligatoire' };
  } else if (typeof source.description !== 'string' || !source.description.trim()) {
    errors.description = { message: 'La description est obligatoire' };
  } else if (source.description.trim().length > 120) {
    errors.description = { message: 'La description ne peut pas dépasser 120 caractères' };
  } else {
    clean.description = source.description.trim();
  }

  if (!has('montant')) {
    if (!partial) errors.montant = { message: 'Le montant est obligatoire' };
  } else {
    const montant = Number(source.montant);
    if (source.montant === '' || source.montant === null || Number.isNaN(montant)) {
      errors.montant = { message: 'Le montant est obligatoire' };
    } else if (montant <= 0) {
      errors.montant = { message: 'Le montant doit être supérieur à 0' };
    } else {
      clean.montant = montant;
    }
  }

  if (!has('categorie')) {
    if (!partial) clean.categorie = 'Autre';
  } else if (!CATEGORIES.includes(source.categorie)) {
    errors.categorie = { message: `Catégorie invalide : '${source.categorie}'` };
  } else {
    clean.categorie = source.categorie;
  }

  if (!has('date')) {
    if (!partial) errors.date = { message: 'La date est obligatoire' };
  } else if (!isRealDate(source.date)) {
    errors.date = { message: 'La date doit être au format AAAA-MM-JJ et exister' };
  } else if (source.date > formatLocalDate(new Date())) {
    errors.date = { message: 'La date ne peut pas être dans le futur' };
  } else {
    clean.date = source.date;
  }

  if (Object.keys(errors).length > 0) throw makeValidationError(errors);
  return clean;
}
```

### 16. Contrôleur `getExpenses`

```js
export async function getExpenses(req, res) {
  const { categorie = '', date = '', mois = '', tri = 'dateDesc' } = req.query;
  let expenses = await readExpenses();

  if (categorie) expenses = expenses.filter((e) => e.categorie === categorie);
  if (date) expenses = expenses.filter((e) => e.date === date);
  if (MOIS_PATTERN.test(mois)) expenses = expenses.filter((e) => e.date.startsWith(mois));

  const sorters = {
    dateDesc: (a, b) => b.date.localeCompare(a.date),
    dateAsc: (a, b) => a.date.localeCompare(b.date),
    montantDesc: (a, b) => b.montant - a.montant,
    montantAsc: (a, b) => a.montant - b.montant,
    description: (a, b) => a.description.localeCompare(b.description, 'fr'),
  };
  expenses.sort(sorters[tri] || sorters.dateDesc);

  res.status(200).json(expenses);
}
```

### 17. Contrôleur `getStats`

```js
export async function getStats(req, res) {
  const { mois = '' } = req.query;
  const toutes = await readExpenses();
  const liste = MOIS_PATTERN.test(mois)
    ? toutes.filter((e) => e.date.startsWith(mois))
    : toutes;

  const total = arrondir(liste.reduce((somme, e) => somme + e.montant, 0));

  const parCategorie = CATEGORIES.map((categorie) => {
    const depenses = liste.filter((e) => e.categorie === categorie);
    return {
      categorie,
      total: arrondir(depenses.reduce((somme, e) => somme + e.montant, 0)),
      nombre: depenses.length,
    };
  }).sort((a, b) => b.total - a.total);

  const sommesParMois = liste.reduce((acc, e) => {
    const cle = e.date.slice(0, 7);
    acc[cle] = (acc[cle] || 0) + e.montant;
    return acc;
  }, {});

  const parMois = Object.entries(sommesParMois)
    .map(([cle, somme]) => ({ mois: cle, total: arrondir(somme) }))
    .sort((a, b) => a.mois.localeCompare(b.mois));

  res.status(200).json({ total, nombre: liste.length, parCategorie, parMois, moisFiltre: mois });
}
```

### 18. `useEffect` centralisé

```jsx
useEffect(() => {
  loadExpenses(filters);
}, [filters, loadExpenses]);
```

Points clés : appel de `loadExpenses` avec les filtres courants, dépendances `[filters, loadExpenses]`, un seul effet pour toutes les routes.

---

## Partie D — Débogage

**19.** Deux causes possibles :
- `loadExpenses` n'est pas mémoïsé avec `useCallback`. Sa référence change à chaque rendu, donc le `useEffect` se relance immédiatement, remet `loading` à `true` en boucle. → l'entourer de `useCallback(..., [filters])`.
- `setLoading(false)` est placé dans le `try` au lieu du `finally` : en cas d'erreur, il n'est jamais exécuté. → le déplacer dans `finally`.
- (Autre cause recevable : le backend n'est pas démarré ou le port n'est pas 5003.)

**20.** La ligne fautive est `await writeExpenses([expense])` : on n'écrit que la nouvelle dépense. Il faut écrire le tableau complet :
```js
const expenses = await readExpenses();
expenses.push(expense);
await writeExpenses(expenses);
```

**21.** Les montants ont été stockés comme chaînes dans le JSON. JavaScript compare alors les chaînes caractère par caractère : `'100' < '20'`. Il faut stocker des nombres — `validateExpense` fait déjà `Number(...)` — puis éventuellement réparer le fichier à la main.

**22.** La largeur est calculée avec `Math.max(...stats.parCategorie.map(item => item.total))` sans valeur initiale : si toutes les catégories sont à 0, `maximum` vaut 0 et `0 / 0` donne `NaN%`. Il faut écrire :
```js
const maximum = Math.max(1, ...stats.parCategorie.map((item) => item.total));
```

---

## Partie E — Explication orale

**23.** Trajet attendu (citation d'au moins 6 fichiers) :

1. L'utilisateur choisit une catégorie dans `FilterBar.jsx` → `onChange('categorie', 'Transport')`.
2. `ExpenseContext.jsx` met à jour `filters` ; `App.jsx` remarque le changement via son `useEffect`.
3. `App.jsx` appelle `loadExpenses(filters)`, qui lance `Promise.all`.
4. `api/expenses.js` construit `GET /api/expenses?categorie=Transport` et `GET /api/expenses/stats` avec les headers JSON.
5. `app.js` applique `cors` et `express.json()`, puis transmet à `expenseRoutes.js` monté sur `/api/expenses`.
6. `expenseRoutes.js` appelle `getExpenses` et `getStats` via `asyncHandler` (et `/stats` est déclaré avant `/:id`).
7. `expenseController.js` lit `expenses.json` avec `readExpenses()`, filtre avec `filter()`, trie avec `sort()` et agrège avec `reduce()`.
8. Les réponses JSON remontent jusqu'au contexte, qui fait `setExpenses(...)` et `setStats(...)`.
9. `ExpenseList.jsx` mappe `ExpenseCard.jsx` pour afficher la grille.
10. `SummaryPanel.jsx` affiche les totaux et trace les barres avec des largeurs en pourcentage.

Points bonus : mentionner `notFound`/`errorMiddleware` en fin de chaîne, le garde-fou du seed et la validation des dates.

---

## Barème de décision

| Score | Verdict |
|---|---|
| 35–40 | Projet maîtrisé → passer au projet suivant |
| 28–34 | Presque : relire les rubriques ratées puis retenter |
| < 28 | Recopier le projet dans `reconstruction/` en suivant `FICHES.md` §10 |
