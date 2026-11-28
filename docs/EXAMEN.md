# Examen — Projet 06 : Expense Tracker React + Express + JSON

**Règle :** ferme tous les fichiers de code. Tu as le droit de regarder `FICHES.md` **uniquement** pour la question 1. Corrigé dans `CORRIGE.md`, à n'ouvrir qu'à la fin.

Durée cible : 30–40 min. Barème : **/40**.

---

## Partie A — Compréhension (10 pts)

Réponds en une ou deux phrases maximum.

1. Pourquoi `dotenv.config()` est-il appelé avant `app.listen()` ? **(1)**
2. Quelle est la différence entre un code `400` et un code `404` ? Donne un exemple de chaque dans ce projet. **(1)**
3. Pourquoi les middlewares `notFound` et `errorHandler` doivent-ils être placés **en fin** de `app.js` ? **(1)**
4. À quoi sert le wrapper `asyncHandler` défini dans `expenseRoutes.js` ? **(1)**
5. Dans `{ ...expenses[index], ...clean, updatedAt }`, pourquoi l'ordre des spreads est-il important ? **(1)**
6. À quoi sert l'option `{ partial: true }` passée à `validateExpense` dans un PUT ? **(1)**
7. Comment `isRealDate()` refuse-t-elle une date comme `2026-02-30` ? **(1)**
8. Pourquoi tester `source.montant === ''` avant `Number(source.montant)` ? **(1)**
9. Pourquoi la route `/stats` doit-elle être déclarée **avant** `/:id` ? **(1)**
10. Pourquoi `loadExpenses` utilise-t-il `Promise.all` pour la liste et les statistiques ? **(1)**

---

## Partie B — Prédiction de comportement (8 pts)

Pour chaque situation, dis ce qui se passe et pourquoi.

11. Tu envoies `POST /api/expenses` avec `{ "description": "", "montant": -2, "date": "2026-02-30" }`. Quel statut et quels messages ? **(2)**
12. Tu déplaces `router.get('/stats', ...)` **après** `router.route('/:id')`. Que se passe-t-il quand le frontend appelle `/api/expenses/stats` ? **(2)**
13. Tu supprimes `app.use(cors(...))`. Que se passe-t-il dans le navigateur ? **(2)**
14. Tu oublies `{...options}` dans le `fetch` de `api/expenses.js` et tu gardes uniquement `headers`. Quelle requête sera envoyée par `createExpense` ? **(2)**

---

## Partie C — Écriture de mémoire (14 pts)

**Interdiction de copier.** Écris le code requis.

15. Écris `validateExpense(input, { partial = false })` complet avec un objet `errors` et un objet `clean`. Règles : **(5)**
    - `description` requis + `trim` + max 120
    - `montant` converti en nombre, strictement > 0
    - `categorie` dans `CATEGORIES`, défaut `Autre`
    - `date` au format `AAAA-MM-JJ`, réelle, pas dans le futur
    - jeter une erreur `ValidationError` avec `err.errors` si besoin

16. Écris le contrôleur `getExpenses` complet : lecture de `req.query`, filtres catégorie / date / mois, tri via un dictionnaire de fonctions de comparaison, repli sécurisé, `res.status(200).json(...)`. **(4)**

17. Écris le contrôleur `getStats` : filtre mois facultatif, `total`, `nombre`, `parCategorie` (6 catégories), `parMois` avec `reduce`, réponse JSON. **(3)**

18. Écris le `useEffect` centralisé de `App.jsx` qui recharge la liste et les statistiques quand les filtres changent. **(2)**

---

## Partie D — Débogage (5 pts)

19. Le frontend affiche toujours « Chargement des dépenses… » alors que l'API répond. Donne **deux causes possibles** et leur correction. **(2)**
20. Après un POST, toutes les autres dépenses ont disparu de `expenses.json`. Quelle ligne est probablement fausse ? **(1)**
21. Le tri `montantAsc` classe `100` avant `20`. Quelle est la cause et comment la corriger ? **(1)**
22. Toutes les barres du graphique ont une largeur de 0 %. Quelle ligne du composant est probablement fausse ? **(1)**

---

## Partie E — Explication orale (3 pts)

23. À l'oral, en 60 secondes, explique **le trajet complet** d'une requête `GET /api/expenses?categorie=Transport` depuis le choix de l'utilisateur jusqu'à l'affichage de la grille et du graphique. Cite au moins 6 fichiers. **(3)**

---

## Barème de décision

| Score | Verdict |
|---|---|
| 35–40 | Projet maîtrisé → passer au projet suivant |
| 28–34 | Presque : relire les rubriques ratées puis retenter |
| < 28 | Recopier le projet dans `reconstruction/` en suivant `FICHES.md` §10 |

**Répartition rappelée :** A 10 pts · B 8 pts · C 14 pts · D 5 pts · E 3 pts = **40 pts**.

---

## Comment auto-évaluer sans tricher

- Note ta réponse avant d'ouvrir `CORRIGE.md`.
- Pour les questions de code : compare **l'intention**, pas les mots exacts. Une variable nommée différemment mais qui fait la même chose = réussi.
- Si tu as < 30/40 : relis uniquement les lignes du `GUIDE.md` correspondant aux questions ratées, puis refais l'examen le lendemain.
- Si tu as ≥ 35/40 : considère le projet comme terminé.
