# Guide ligne par ligne — Projet 06 : Expense Tracker (React + Express + JSON)

> Objectif : après avoir lu ce guide, tu dois pouvoir refermer le fichier et **réécrire le projet** puis expliquer chaque instruction à l'oral.
> Convention utilisée dans les tableaux : `Code` = la ligne exacte, `Explication` = ce qu'elle fait et **pourquoi elle est là**.

---

## 0. Comprendre le flux complet avant de lire le code

```text
Navigateur (React, port 5175)
   │  fetch("http://localhost:5003/api/expenses?categorie=Transport&tri=montantDesc")
   ▼
Express (port 5003)  →  route  →  contrôleur  →  fichier expenses.json
   ▲                                                 │
   └──────────────────── JSON ────────────────────────┘
```

Ordre d'exécution d'une requête `GET /api/expenses?categorie=Transport` :

1. `server.js` a ouvert le fichier JSON puis démarré Express sur le port 5003.
2. `app.js` applique **cors**, puis **express.json()**, puis cherche une route correspondante.
3. `app.use('/api/expenses', expenseRoutes)` transmet la suite au routeur `expenseRoutes.js`.
4. `router.route('/').get(asyncHandler(getExpenses))` appelle le contrôleur.
5. `getExpenses()` lit le fichier, filtre avec `filter()`, trie avec `sort()`.
6. Le tableau JSON repasse par `res.json()` → `fetch()` → `setExpenses()` dans React.
7. En parallèle, `getStats()` calcule les totaux ; React affiche la liste **et** le graphique.

**Règle d'or :** le frontend ne touche JAMAIS au fichier de données. Il ne parle qu'à l'API HTTP.

---

# PARTIE BACKEND

## `backend/package.json`

| Code | Explication |
|---|---|
| `"type": "module"` | Active les `import`/`export` natifs de Node. Sans ça, il faudrait écrire `require()`. |
| `"dev": "node --watch server.js"` | `--watch` redémarre automatiquement le serveur à chaque modification de fichier. |
| `"start": "node server.js"` | Démarrage simple, sans surveillance des fichiers. |
| `"seed": "node src/utils/seed.js"` | Script explicite pour remplir la base manuellement si besoin. |
| `"express": "^4.21.2"` | Serveur HTTP + routage + middlewares. Le `^` autorise les mises à jour mineures. |
| `"cors": "^2.8.5"` | Autorise le navigateur à appeler un autre port (5175 → 5003). |
| `"dotenv": "^16.6.1"` | Lit le `.env` et injecte les valeurs dans `process.env`. |
| `"engines": { "node": ">=20" }` | Documente la version minimale de Node attendue. |

> Il n'y a **que 3 dépendances**. `fs`, `path`, `url` et `crypto` sont des modules intégrés à Node : rien à installer, aucun binaire à télécharger.

## `backend/.env.example`

| Code | Explication |
|---|---|
| `PORT=5003` | Port d'écoute du backend, demandé par le sujet. |
| `CORS_ORIGIN=http://localhost:5175` | Origine autorisée par CORS (l'URL du frontend Vite). |
| Commentaire sur `expenses.json` | Les données sont dans `backend/data/expenses.json`, créé au premier lancement avec 8 dépenses de démo. |

> Le fichier s'appelle `.env.example` et non `.env` car `.env` ne doit pas être versionné. On copie `.env.example` vers `.env` seulement si l'on veut changer les valeurs.

## `backend/server.js`

| Code | Explication |
|---|---|
| `import dotenv from 'dotenv'` | Importe la librairie de lecture du fichier `.env`. |
| `import app from './src/app.js'` | Récupère l'application Express déjà configurée. Cette séparation permet de tester `app` sans ouvrir de port. |
| `import { connectDB } from './src/config/db.js'` | Importe la fonction d'ouverture du stockage JSON. |
| `dotenv.config()` | **Doit être appelé avant** de lire `process.env`, sinon les valeurs ne sont pas encore chargées. |
| `const PORT = process.env.PORT \|\| 5003` | Prend la valeur du `.env`, sinon 5003. `\|\|` = « ou » logique avec valeur de repli. |
| `await connectDB()` | Bloque le démarrage jusqu'à ce que le fichier de données existe et soit rempli. `await` de premier niveau exige un module ES (d'où `type: module`). |
| `app.listen(PORT, () => {...})` | Ouvre le port HTTP et exécute le callback une fois le serveur prêt. |
| `console.log(...)` | Confirmation visuelle dans le terminal (indispensable en développement). |

## `backend/src/app.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Importe le framework. |
| `import cors from 'cors'` | Importe le middleware CORS. |
| `import expenseRoutes from './routes/expenseRoutes.js'` | Importe le routeur dédié aux dépenses. |
| `import { notFound, errorHandler } from ...` | Importe les deux middlewares de fin de chaîne. |
| `const app = express()` | Crée l'application : une fonction middleware que l'on configure avec `.use()`. |
| `app.use(cors({...}))` | Ajoute les en-têtes `Access-Control-Allow-Origin` nécessaires au navigateur. Sans ça : erreur « CORS policy ». |
| `origin: process.env.CORS_ORIGIN \|\| 'http://localhost:5175'` | Seule l'origine Vite est autorisée par défaut. |
| `methods: ['GET', 'POST', 'PUT', 'DELETE']` | Liste des verbes HTTP autorisés depuis le frontend. |
| `allowedHeaders: ['Content-Type']` | Autorise l'en-tête utilisé par `fetch` pour envoyer du JSON. |
| `app.use(express.json())` | Lit le corps de la requête, parse le JSON et remplit `req.body`. |
| `app.get('/api/health', ...)` | Route de santé : retourne `{ ok: true, service: 'expense-tracker-api' }`. |
| `res.status(200).json({...})` | Code 200 + réponse JSON. `.json()` pose aussi le header `Content-Type: application/json`. |
| `app.use('/api/expenses', expenseRoutes)` | **Montage** : toutes les routes du routeur sont préfixées par `/api/expenses`. |
| `app.use(notFound)` | Après toutes les routes : si rien n'a répondu, on fabrique une erreur 404. |
| `app.use(errorHandler)` | Attrape toutes les erreurs transmises avec `next(err)` et renvoie un JSON propre. |
| `export default app` | Rend l'app importable par `server.js`. |

⚠️ **Ordre crucial** : si `notFound` était placé avant les routes, *toutes* les requêtes donneraient 404.

## `backend/src/config/db.js`

| Code | Explication |
|---|---|
| `import fs from 'node:fs/promises'` | API fichiers de Node, version Promise : toutes les méthodes sont `async`. Préfixe `node:` = module intégré. |
| `import path from 'node:path'` | Construit un chemin compatible avec tous les systèmes. |
| `import { fileURLToPath } from 'node:url'` | Transforme `import.meta.url` (une URL) en chemin disque. |
| `const currentDir = path.dirname(fileURLToPath(import.meta.url))` | En module ES, `__dirname` n'existe pas : on le recalcule. Ici = `backend/src/config`. |
| `export const DATA_FILE = path.resolve(currentDir, '../../data/expenses.json')` | `..` deux fois remonte dans `backend/`, puis on descend dans `data/`. `path.resolve` donne un chemin absolu. |
| `export async function connectDB()` | Prépare le fichier avant d'accepter des requêtes. |
| `await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })` | Crée le dossier `data/` s'il manque. `recursive` évite une erreur s'il existe déjà. |
| `try { await fs.access(DATA_FILE) } catch { ... }` | `access()` réussit si le fichier existe ; sinon elle jette une erreur qu'on attrape. |
| `await fs.writeFile(DATA_FILE, '[]\n', 'utf8')` | Premier lancement : on écrit un tableau JSON vide. |
| `const { seedExpenses } = await import('../utils/seed.js')` | **Import dynamique** : on charge le seed seulement ici, ce qui évite un cycle `db.js → seed.js → db.js`. |
| `await seedExpenses()` | Remplit le fichier avec 8 dépenses s'il est vide. |
| `console.log('✅ Stockage JSON prêt :', DATA_FILE)` | Trace le chemin réel du fichier pour aider au débogage. |
| `export async function readExpenses()` | `fs.readFile` lit le texte, `JSON.parse` le transforme en tableau d'objets. |
| `export async function writeExpenses(expenses)` | `JSON.stringify(expenses, null, 2)` formate le tableau en texte indenté, puis on écrase le fichier. |
| `export async function disconnectDB()` | Rien à fermer : un fichier n'a pas de connexion à libérer. |

## `backend/src/models/Expense.js`

| Code | Explication |
|---|---|
| `export const CATEGORIES = ['Alimentation', 'Transport', 'Logement', 'Loisirs', 'Santé', 'Autre']` | Liste fermée (ex-`enum`). `export` permet de la réutiliser dans le contrôleur. |
| `export function formatLocalDate(date)` | Fabrique `AAAA-MM-JJ` avec les composantes **locales** (pas UTC, sinon décalage de fuseau). |
| `String(date.getMonth() + 1).padStart(2, '0')` | `getMonth()` commence à 0 ; `padStart` ajoute un zéro devant les mois 1..9. |
| `export function isRealDate(value)` | Vérifie le format **et** l'existence réelle de la date. |
| `typeof value !== 'string' \|\| !/^\d{4}-\d{2}-\d{2}$/.test(value)` | Refuse un non-texte ou un format autre que `AAAA-MM-JJ`. |
| `const [annee, mois, jour] = value.split('-').map(Number)` | Décomposition de la chaîne en trois nombres. |
| `new Date(Date.UTC(annee, mois - 1, jour))` | Construction en UTC pour éviter qu'un fuseau décale le jour. |
| `date.getUTCFullYear() === annee && ...` | Si la date n'existait pas (ex. `2026-02-30`), JavaScript déborderait en mars : la comparaison échoue. |
| `function makeValidationError(errors)` | Fabrique une erreur avec `name = 'ValidationError'` et `status = 400` : format reconnu par `errorMiddleware`. |
| `error.errors = errors` | Objet `{ champ: { message } }` ; le middleware en extrait tous les messages. |
| `export function validateExpense(input, { partial = false } = {})` | Valide et nettoie. `partial: true` = PUT, on ne vérifie que les champs envoyés. |
| `const source = input && typeof input === 'object' ? input : {}` | Protection : si `req.body` est absent, on part de `{}` au lieu de planter. |
| `const errors = {}` / `const clean = {}` | On collecte toutes les erreurs et on construit un objet propre. |
| `const has = (name) => Object.hasOwn(source, name)` | Distingue « champ absent » de « champ présent mais vide ». |
| `if (!has('description')) { if (!partial) errors.description = ... }` | En création le champ est obligatoire ; en mise à jour on l'ignore s'il n'est pas envoyé. |
| `typeof source.description !== 'string' \|\| !source.description.trim()` | Refuse un non-texte ou une chaîne d'espaces. `trim()` nettoie aussi la valeur stockée. |
| `source.description.trim().length > 120` | Limite le nombre de caractères (ex-`maxlength`). |
| `const montant = Number(source.montant)` | Conversion : un formulaire envoie `"22.5"` (chaîne), on veut un nombre. |
| `source.montant === '' \|\| source.montant === null \|\| Number.isNaN(montant)` | `Number('')` vaut 0 : il faut tester la chaîne vide avant, sinon un montant vide passerait. |
| `montant <= 0` | Ex-`min` strict : refuse 0 et les valeurs négatives. |
| `CATEGORIES.includes(source.categorie)` | Ex-`enum` : la valeur doit appartenir à la liste fermée. |
| `clean.categorie = 'Autre'` | Ex-`default` : valeur utilisée si le champ est absent en création. |
| `else if (!isRealDate(source.date))` | Refuse à la fois un mauvais format et une date inexistante. |
| `source.date > formatLocalDate(new Date())` | Comparaison de chaînes ISO : refuse une date future. |
| `if (Object.keys(errors).length > 0) throw makeValidationError(errors)` | S'il y a au moins une erreur, on jette : le wrapper de la route s'en charge. |
| `return clean` | Renvoie uniquement les champs autorisés et nettoyés ; les champs injectés sont écartés. |
| `createdAt` / `updatedAt` | Pas générés ici : c'est le contrôleur qui les ajoute au moment de l'écriture. |

## `backend/src/controllers/expenseController.js`

| Code | Explication |
|---|---|
| `import { randomBytes } from 'node:crypto'` | Module intégré : génère des octets aléatoires pour les identifiants. |
| `import { readExpenses, writeExpenses } from '../config/db.js'` | Accès au fichier JSON. |
| `import { CATEGORIES, validateExpense } from '../models/Expense.js'` | Contrat de validation + liste fermée des catégories. |
| `const ID_PATTERN = /^[0-9a-fA-F]{24}$/` | On garde le format d'un ObjectId MongoDB (24 hex). |
| `const newId = () => randomBytes(12).toString('hex')` | 12 octets = 24 caractères hexadécimaux. |
| `const MOIS_PATTERN = /^\d{4}-\d{2}$/` | Valide un mois `AAAA-MM` avant de l'utiliser comme filtre. |
| `const arrondir = (nombre) => Math.round(nombre * 100) / 100` | Évite `0.1 + 0.2 = 0.30000000000000004` dans les totaux. |
| `const { categorie = '', date = '', mois = '', tri = 'dateDesc' } = req.query` | Destructuration avec valeurs par défaut : `req.query` vient de l'URL. |
| `if (categorie) expenses = expenses.filter(e => e.categorie === categorie)` | Filtre d'égalité exact, ajouté seulement si l'utilisateur a choisi quelque chose. |
| `if (date) expenses = expenses.filter(e => e.date === date)` | Filtre sur une date précise. |
| `if (MOIS_PATTERN.test(mois)) expenses = expenses.filter(e => e.date.startsWith(mois))` | `startsWith('2026-11')` sélectionne tout le mois ; le regex évite un filtre absurde. |
| `const sorters = {...}` | Dictionnaire de fonctions de comparaison pour `Array.sort()`. |
| `dateDesc: (a, b) => b.date.localeCompare(a.date)` | Les dates ISO se comparent comme des chaînes ; inversion = plus récent d'abord. |
| `montantDesc: (a, b) => b.montant - a.montant` | `sort()` attend un nombre : ici le plus gros montant d'abord. |
| `expenses.sort(sorters[tri] \|\| sorters.dateDesc)` | Repli sécurisé si `tri` contient une valeur inconnue. |
| `res.status(200).json(expenses)` | Renvoie le tableau au client. |
| `const { mois = '' } = req.query` | Stats : on lit le mois facultatif. |
| `const toutes = await readExpenses()` | On charge toutes les dépenses. |
| `MOIS_PATTERN.test(mois) ? toutes.filter(...) : toutes` | Si un mois est demandé, les stats ne portent que sur lui. |
| `liste.reduce((somme, expense) => somme + expense.montant, 0)` | `reduce` additionne tous les montants ; le `0` est l'accumulateur initial. |
| `CATEGORIES.map((categorie) => {...})` | On parcourt **les 6 catégories**, même celles à 0 €, pour garder un graphique stable. |
| `depenses.length` | Compte le nombre de dépenses dans la catégorie. |
| `.sort((a, b) => b.total - a.total)` | Les catégories les plus dépensées apparaissent en premier. |
| `const sommesParMois = liste.reduce((acc, expense) => {...}, {})` | Construit un objet `{ '2026-11': 1234.5 }`. |
| `const cle = expense.date.slice(0, 7)` | Extrait `AAAA-MM` de `AAAA-MM-JJ`. |
| `acc[cle] = (acc[cle] \|\| 0) + expense.montant` | Crée la clé si besoin, puis ajoute le montant. |
| `Object.entries(sommesParMois).map(([cle, somme]) => ({ mois: cle, total: arrondir(somme) }))` | Transforme l'objet en tableau d'objets exploitables par React. |
| `res.status(200).json({ total, nombre, parCategorie, parMois, moisFiltre: mois })` | Format de réponse des statistiques. |
| `const { id } = req.params` | Lit le segment dynamique `/api/expenses/:id`. |
| `if (!ID_PATTERN.test(id))` | Ex-`ObjectId.isValid()` : un id mal formé donne 400 avant toute lecture. |
| `return res.status(400).json(...)` | `return` important : il arrête la fonction ici. |
| `expenses.find(item => item._id === id)` | Renvoie la première dépense correspondante. |
| `if (!expense) return res.status(404)...` | 404 = ressource introuvable (différent de 400 = requête mal formée). |
| `const clean = validateExpense(req.body)` | Lève une `ValidationError` si une règle n'est pas respectée. |
| `const now = new Date().toISOString()` | Horodatage ISO utilisé pour `createdAt` et `updatedAt`. |
| `_id: newId()` | Identifiant unique au même format qu'avant. |
| `...clean` | Spread : étale les champs validés dans l'objet. |
| `expenses.push(expense)` | Ajoute la dépense à la fin du tableau. |
| `await writeExpenses(expenses)` | Réécrit **tout** le fichier avec la nouvelle version. |
| `res.status(201).json(expense)` | 201 = Created (code correct après un POST). |
| `expenses.findIndex(item => item._id === id)` | Renvoie la position ou `-1`. |
| `validateExpense(req.body, { partial: true })` | Ex-`runValidators` : valide seulement les champs envoyés. |
| `const updated = { ...expenses[index], ...clean, updatedAt: ... }` | L'ordre compte : `clean` écrase les anciennes valeurs, mais `_id` et `createdAt` restent intacts. Ex-`new: true`. |
| `expenses.splice(index, 1)` | Retire 1 élément à la position `index` (ex-`findByIdAndDelete`). |
| `res.status(200).json({ success: true, id })` | Confirmation simple que le frontend peut ignorer. |

**À retenir :** les contrôleurs ne font **jamais** de `try/catch`. Le wrapper de la route s'en charge.

## `backend/src/routes/expenseRoutes.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Import. |
| `import { getExpenses, getExpenseById, createExpense, updateExpense, deleteExpense, getStats }` | Import des 6 contrôleurs. |
| `const asyncHandler = (fn) => (req, res, next) => {...}` | Fonction d'ordre supérieur : reçoit un contrôleur et retourne un middleware Express. |
| `Promise.resolve(fn(req, res, next)).catch(next)` | Normalise le résultat en Promise et transmet le rejet à `next(err)`. |
| Pourquoi ce wrapper ici ? | Express 4 ne capture **pas** les erreurs des fonctions `async` : sans lui, une erreur de validation ferait planter le serveur. Il est défini localement pour éviter un fichier supplémentaire. |
| `const router = express.Router()` | Crée un mini-routeur indépendant. |
| `router.get('/stats', asyncHandler(getStats))` | **Avant** `/:id` : sinon Express traiterait le mot `stats` comme un identifiant et renverrait 400. |
| `router.route('/').get(...).post(...)` | Chaînage : même URL `/`, deux verbes différents. |
| `router.route('/:id').get(...).put(...).delete(...)` | Même logique pour une ressource précise. |
| `:id` | Paramètre dynamique disponible dans `req.params.id`. |
| `export default router` | `app.js` le monte sur `/api/expenses`. |

Tableau final des routes :

| Méthode | URL | Contrôleur | Succès |
|---|---|---|---|
| GET | `/api/expenses` | `getExpenses` | 200 + tableau filtré/trié |
| GET | `/api/expenses/stats` | `getStats` | 200 + statistiques |
| GET | `/api/expenses/:id` | `getExpenseById` | 200 + dépense |
| POST | `/api/expenses` | `createExpense` | 201 + dépense créée |
| PUT | `/api/expenses/:id` | `updateExpense` | 200 + dépense modifiée |
| DELETE | `/api/expenses/:id` | `deleteExpense` | 200 + `{ success, id }` |

## `backend/src/middleware/errorMiddleware.js`

| Code | Explication |
|---|---|
| `export function notFound(req, res, next)` | Middleware classique à 3 paramètres. |
| `new Error(\`Route inconnue : ${req.method} ${req.originalUrl}\`)` | Template literal : on inclut la méthode et l'URL dans le message. |
| `error.status = 404` | On attache le code HTTP à l'erreur. |
| `next(error)` | Passer une erreur à `next()` dit à Express : « va au middleware d'erreur suivant ». |
| `export function errorHandler(err, req, res, next)` | **4 paramètres** : c'est ainsi qu'Express reconnaît un gestionnaire d'erreur. `next` est inutilisé mais obligatoire. |
| `console.error('❌ Erreur API :', err.message)` | Trace dans le terminal pour déboguer. |
| `let status = err.status \|\| 500` | Statut attaché par `notFound`, sinon 500 par défaut. |
| `if (err.name === 'ValidationError')` | Cas de `models/Expense.js` : champ invalide → 400. |
| `Object.values(err.errors).map((e) => e.message).join(' \| ')` | On prend les valeurs de l'objet, puis les messages, puis on les concatène. |
| `res.status(status).json({ success: false, status, message })` | Format d'erreur **identique partout** : le frontend lit toujours `message`. |
| Pourquoi pas de 409 ? | Il n'y a pas d'index unique dans le fichier JSON ; les ids mal formés sont renvoyés en 400 par le contrôleur. |

## `backend/src/utils/seed.js`

| Code | Explication |
|---|---|
| `import { randomBytes } from 'node:crypto'` | Génère les identifiants des dépenses de démo. |
| `import { readExpenses, writeExpenses } from '../config/db.js'` | Lit et écrit le fichier. |
| `import { formatLocalDate } from '../models/Expense.js'` | Réutilise le formateur de date du modèle (une seule source de vérité). |
| `const DEMO_EXPENSES = [...]` | Tableau de 8 objets respectant le contrat (catégories comprises dans `CATEGORIES`). |
| `try { expenses = await readExpenses() } catch { expenses = [] }` | Si le fichier n'existe pas (appel direct de `npm run seed`), on part de zéro. |
| `if (expenses.length > 0) return` | **Garde-fou** : on ne remplace jamais des données existantes. |
| `const annee / mois / dernierJourPossible` | On prépare des dates dans le mois courant, sans jamais dépasser aujourd'hui. |
| `const jour = 1 + ((index * 3) % dernierJourPossible)` | Répartit les 8 dépenses entre le jour 1 et aujourd'hui. |
| `formatLocalDate(new Date(annee, mois, jour))` | Construit la chaîne `AAAA-MM-JJ` demandée. |
| `_id: randomBytes(12).toString('hex')` | Identifiant au format MongoDB (24 hex). |
| `new Date(maintenant.getTime() - index * 1000).toISOString()` | Décalage d'une seconde pour que le tri `dateDesc` garde l'ordre de la liste. |
| `await writeExpenses(seeded)` | Écrit les 8 dépenses en une seule fois. |
| `console.log(...)` | Confirmation du remplissage. |

---

# PARTIE FRONTEND

## `frontend/package.json`

| Code | Explication |
|---|---|
| `"dev": "vite"` | Lance le serveur de développement avec Fast Refresh. |
| `"build": "vite build"` | Génère le dossier `dist/` optimisé pour la production. |
| `"react": "^18.3.1"` | Bibliothèque d'interface. |
| `"react-dom": "^18.3.1"` | Pont entre React et le DOM du navigateur. |
| `"react-router-dom": "^6.30.1"` | Routage côté client (URLs sans rechargement). |
| `"vite": "^6.3.5"` | Bundler moderne : il sert les fichiers et compile le JSX. |
| `"@vitejs/plugin-react": "^4.7.0"` | Plugin qui active JSX + HMR dans Vite. |

## `frontend/index.html`

| Code | Explication |
|---|---|
| `<html lang="fr">` | Langue déclarée pour l'accessibilité et les moteurs de recherche. |
| `<meta charset="UTF-8" />` | Encodage des caractères (accents compris). |
| `<meta name="viewport" ...>` | Indispensable pour une mise en page correcte sur mobile. |
| `<div id="root"></div>` | **Point de montage** : React injecte toute l'application ici. |
| `<script type="module" src="/src/main.jsx">` | `type="module"` autorise les `import` et charge Vite. |
| `<title>💰 Mon suivi de dépenses</title>` | Titre affiché dans l'onglet du navigateur. |

## `frontend/vite.config.js`

| Code | Explication |
|---|---|
| `import { defineConfig } from 'vite'` | Helper qui fournit l'auto-complétion et la validation de la config. |
| `import react from '@vitejs/plugin-react'` | Import du plugin React. |
| `plugins: [react()]` | Active la transformation JSX et le rechargement à chaud. |
| `server.port = 5175` | Port demandé ; il doit correspondre à `CORS_ORIGIN` du backend. |
| `server.open = false` | Évite d'ouvrir automatiquement un navigateur. |

## `frontend/src/main.jsx`

| Code | Explication |
|---|---|
| `import React from 'react'` | Nécessaire pour `<React.StrictMode>`. |
| `import ReactDOM from 'react-dom/client'` | API React 18 (remplace l'ancien `react-dom`). |
| `import { BrowserRouter } from 'react-router-dom'` | Fournit le contexte de routage à toute l'application. |
| `import { ExpenseProvider } from './context/ExpenseContext.jsx'` | Fournit le state global des dépenses. |
| `import './styles.css'` | Vite injecte le CSS dans la page. |
| `ReactDOM.createRoot(document.getElementById('root'))` | Sélectionne `<div id="root">` et crée une racine React. |
| `<React.StrictMode>` | Active des contrôles en développement (effets appelés deux fois, etc.). |
| `<BrowserRouter>` | Doit entourer tous les composants qui utilisent `Link`, `Route`, etc. |
| `<ExpenseProvider>` | Doit entourer tous les composants qui utilisent `useExpenses()`. |

**Ordre des fournisseurs** : `BrowserRouter` → `ExpenseProvider` → `App`. Les deux doivent être **au-dessus** de `App`.

## `frontend/src/App.jsx`

| Code | Explication |
|---|---|
| `import { useEffect } from 'react'` | Hook utilisé pour le chargement centralisé. |
| `import { Link, Route, Routes } from 'react-router-dom'` | `Routes` = conteneur, `Route` = correspondance URL→page, `Link` = navigation. |
| `import Navbar / SummaryPanel / ExpenseForm / FilterBar / ExpenseList` | Les composants de l'interface. |
| `function TableauDeBord()` | Page principale définie dans le même fichier pour rester lisible. |
| `const { expenses, stats, loading, error, filters, editing, ... } = useExpenses()` | On consomme tout ce dont la page a besoin via le contexte. |
| `if (editing) { await editExpense(editing._id, values); stopEdit(); }` | En mode édition on modifie, puis on quitte le mode édition. |
| `else { await addExpense(values); }` | Sinon on crée une nouvelle dépense. |
| `window.confirm('Supprimer cette dépense définitivement ?')` | Dialogue natif Oui/Annulé. |
| `if (!window.confirm(...)) return` | Sort si l'utilisateur annule. |
| `<SummaryPanel stats={stats} />` | Affiche les totaux et le graphique. |
| `key={editing?._id \|\| 'new'}` | Force un nouveau montage du formulaire si on change de dépense sans quitter la page. |
| `onCancel={editing ? stopEdit : null}` | Le bouton Annuler n'existe qu'en mode édition. |
| `<FilterBar filters={filters} onChange={updateFilters} onReset={resetFilters} />` | Filtres contrôlés par le contexte. |
| `<ExpenseList ... onEdit={startEdit} onDelete={handleDelete} />` | La liste remonte les actions au dashboard. |
| `function PageStatistiques()` | Deuxième route : mêmes statistiques + liste des totaux par mois. |
| `stats?.parMois \|\| []` | Optional chaining : évite une erreur si `stats` est encore `null`. |
| `function PageIntrouvable()` | Route joker 404 avec un lien de retour. |
| `useEffect(() => { loadExpenses(filters); }, [filters, loadExpenses])` | Un **seul** chargement centralisé pour toutes les routes, relancé quand un filtre change. |
| `<Route path="/" element={<TableauDeBord />} />` | Page d'accueil. |
| `<Route path="/statistiques" element={<PageStatistiques />} />` | Page des statistiques. |
| `<Route path="*" element={<PageIntrouvable />} />` | `*` = joker : toute URL non reconnue. |
| `<footer className="footer">` | Pied de page commun. |

## `frontend/src/api/expenses.js`

| Code | Explication |
|---|---|
| `import.meta.env.VITE_API_URL` | Variables exposées par Vite au navigateur (préfixe `VITE_` obligatoire). |
| `\|\| 'http://localhost:5003/api'` | Repli si aucune variable n'est définie : base demandée par le sujet. |
| `async function request(path = '', options = {})` | Paramètres par défaut : on peut appeler `request()` sans rien. |
| `await fetch(\`\${BASE_URL}\${path}\`, {...})` | Concaténation de l'URL de base et du chemin. |
| `...options` | Spread : on récupère `method`, `body` etc. |
| `'Content-Type': 'application/json'` | Indique au serveur que le corps est du JSON. |
| `...(options.headers \|\| {})` | Spread des en-têtes éventuels avec `\|\| {}` pour éviter `undefined`. |
| **`...options` AVANT `headers`** | Ordre important : sinon un `headers` de `options` écraserait notre Content-Type. |
| `response.status === 204 ? null : await response.json()` | Pas de corps à parser sur un 204 No Content. |
| `if (!response.ok)` | `ok` vaut `false` pour tout statut ≥ 400. |
| `throw new Error(data?.message \|\| ...)` | `?.` = optional chaining : évite une erreur si `data` est `null`. |
| `function buildQuery(params = {})` | Factorise la construction de la query string. |
| `Object.entries(params).filter(([, value]) => value)` | Transforme l'objet en paires et ignore les valeurs vides. |
| `new URLSearchParams(...).toString()` | Donne `categorie=Transport&tri=montantDesc`. |
| `query ? \`?\${query}\` : ''` | Ajoute le `?` seulement s'il y a au moins un paramètre. |
| `fetchExpenses / fetchStats / fetchExpense / createExpense / updateExpense / deleteExpense` | Une fonction par endpoint. Toutes retournent une Promise. |
| `JSON.stringify(expense)` | Convertit l'objet JS en chaîne JSON pour le corps de la requête. |

## `frontend/src/context/ExpenseContext.jsx`

| Code | Explication |
|---|---|
| `createContext(null)` | Crée le contexte. `null` permet de détecter un composant utilisé hors du provider. |
| `const FILTRES_INITIAUX = { categorie: '', date: '', mois: '', tri: 'dateDesc' }` | Valeurs par défaut partagées entre l'état initial et `resetFilters`. |
| `useState([])` / `useState(null)` / `useState(true)` / `useState('')` | Quatre états : liste, statistiques, chargement, erreur. |
| `useState(FILTRES_INITIAUX)` | Les filtres actifs. |
| `useState(null)` pour `editing` | `null` = pas de modification en cours ; sinon l'objet dépense. |
| `useCallback(async (params = filters) => {...}, [filters])` | Mémoïse `loadExpenses` ; sa référence change seulement si `filters` change. |
| `setLoading(true); setError('')` | On remet l'état à zéro avant chaque chargement. |
| `Promise.all([api.fetchExpenses(params), api.fetchStats({ mois: params.mois })])` | Deux requêtes **en parallèle** : liste filtrée et statistiques du même mois. |
| `setExpenses(liste); setStats(statistiques)` | On remplace les deux états avec les réponses. |
| `catch (err) { setError(err.message) }` | On affiche le message d'erreur du backend. |
| `finally { setLoading(false) }` | Exécuté dans tous les cas : indispensable pour ne pas rester sur « Chargement… ». |
| `updateFilters(name, value)` | Met à jour un seul champ avec une clé calculée `[name]`. |
| `resetFilters()` | Revient à `FILTRES_INITIAUX` (objet partagé, pas de mutation). |
| `refresh()` | Recharge liste **et** stats après une écriture : les chiffres restent cohérents. |
| `await api.createExpense(data)` puis `await refresh()` | On n'utilise pas de mise à jour optimiste ici, car les statistiques doivent être recalculées par l'API. |
| `startEdit` / `stopEdit` | Mémoïsés avec `useCallback` pour stabiliser les props données aux cartes. |
| `useMemo(() => ({...}), [14 dépendances])` | Évite de recréer l'objet `value` à chaque rendu. |
| `<ExpenseContext.Provider value={value}>` | Rend `value` accessible à tous les descendants. |
| `useContext(ExpenseContext)` | Hook de lecture du contexte. |
| `if (!ctx) throw new Error(...)` | Erreur explicite si on oublie le provider. |

## `frontend/src/components/Navbar.jsx`

| Code | Explication |
|---|---|
| `import { Link, NavLink }` | `Link` = navigation sans rechargement ; `NavLink` = `Link` + état actif. |
| `<Link to="/" className="brand">` | Retour au tableau de bord. |
| `className={({ isActive }) => (isActive ? 'active' : '')}` | `NavLink` passe `isActive` : on choisit la classe CSS en conséquence. |
| `end` sur le premier `NavLink` | Sans `end`, le lien serait actif sur **toutes** les URLs commençant par `/`. |
| `<Link to="/" className="btn btn-small">+ Nouvelle dépense</Link>` | Raccourci qui ramène au formulaire du dashboard. |

## `frontend/src/components/ExpenseForm.jsx`

| Code | Explication |
|---|---|
| `const CATEGORIES = [...]` | Même liste que `models/Expense.js` côté backend (duplication volontaire). |
| `const EMPTY_FORM = {...}` | Valeurs initiales : tout vide sauf la catégorie par défaut. |
| `function dateDuJour()` | Reconstruit `AAAA-MM-JJ` en local, comme le backend. |
| `function Field({...})` déclaré **hors** de `ExpenseForm` | Factorise le markup d'un champ. S'il était déclaré à l'intérieur, React le recréerait à chaque frappe → perte du focus. |
| `useState(() => ({ ...EMPTY_FORM, ...(initialValues \|\| {}) }))` | Initialiseur paresseux ; les valeurs existantes écrasent les valeurs vides en édition. |
| `const [errors, setErrors] = useState({})` | Objet `{ champ: message }`. |
| `const [busy, setBusy] = useState(false)` | Empêche les doubles soumissions. |
| `const { name, value } = event.target` | Un seul `handleChange` pour 4 champs. |
| `setForm((prev) => ({ ...prev, [name]: value }))` | `[name]` = **clé calculée** : la propriété porte le nom du champ. |
| `if (!form.description.trim())` | `trim()` évite qu'une description d'espaces passe la validation. |
| `form.description.trim().length > 120` | Même limite que le backend. |
| `Number(form.montant)` + `Number.isNaN(...)` + `<= 0` | Conversion puis vérification du montant strictement positif. |
| `new Date(annee, mois - 1, jour)` puis comparaison des composantes | Vérifie côté client qu'une date comme `2026-02-30` n'existe pas. |
| `form.date > dateDuJour()` | Refuse une date future (le backend refait le contrôle). |
| `event.preventDefault()` | Empêche le rechargement de la page par le navigateur. |
| `if (Object.keys(found).length > 0) return` | Arrêt immédiat si des erreurs existent. |
| `await onSubmit({ ...form, montant: Number(form.montant) })` | On envoie un **nombre**, pas une chaîne. |
| `catch (err) { setErrors({ submit: err.message }) }` | Erreur API affichée en bas du formulaire. |
| `{children \|\| <input ... />}` | Si on fournit un enfant (`select`), on l'utilise ; sinon un input standard. |
| `noValidate` | Désactive la validation HTML native pour garder des messages cohérents. |
| `{onCancel && <button ...>}` | Bouton Annuler visible seulement en mode édition. |
| `disabled={busy}` | Bouton désactivé pendant la requête. |

## `frontend/src/components/ExpenseCard.jsx`

| Code | Explication |
|---|---|
| `function formaterDate(dateISO)` | `'2026-11-27'` devient `'27/11/2026'` (affichage français). |
| `const [annee, mois, jour] = dateISO.split('-')` | Décomposition de la chaîne ISO. |
| `{ expense, onDelete, onEdit }` | Reçoit une dépense et les deux callbacks d'action. |
| `Number(expense.montant).toFixed(2)` | Formatage à deux décimales. |
| `onClick={() => onEdit(expense)}` | On transmet l'objet complet pour pré-remplir le formulaire. |
| `onClick={() => onDelete(expense._id)}` | On transmet seulement l'identifiant à supprimer. |
| Flèches dans les `onClick` | Elles créent un callback : sans elles, la fonction serait appelée dès le rendu. |

## `frontend/src/components/ExpenseList.jsx`

| Code | Explication |
|---|---|
| `import ExpenseCard from './ExpenseCard.jsx'` | La liste délègue le rendu d'une carte. |
| `if (loading) return ...` | **Retour anticipé** : affichage du chargement. |
| `if (error) return ...` | Affichage d'une erreur éventuelle. |
| `if (expenses.length === 0) return ...` | Cas d'une liste vide après filtrage. |
| `expenses.map((expense) => <ExpenseCard key={expense._id} ...>)` | Transformation du tableau en JSX ; `key` aide React à identifier chaque carte. |

## `frontend/src/components/FilterBar.jsx`

| Code | Explication |
|---|---|
| `const CATEGORIES = ['', 'Alimentation', ...]` | Chaîne vide = « toutes les catégories » (ignorée par le backend). |
| `{ filters, onChange, onReset }` | Props : valeurs contrôlées + callbacks de remontée. |
| `const { name, value } = event.target` | Le `name` de l'input sert de clé dans l'objet `filters`. |
| `onChange(name, value)` | Le parent met à jour le contexte ; le composant reste contrôlé. |
| `value={filters.categorie}` | La valeur affichée vient **uniquement** des props. |
| `type="date"` et `type="month"` | Sélecteurs natifs du navigateur, qui produisent des chaînes ISO compatibles avec le backend. |
| `onClick={onReset}` | Bouton « Réinitialiser » qui revient aux filtres initiaux. |

## `frontend/src/components/SummaryPanel.jsx`

| Code | Explication |
|---|---|
| `function moisCourant()` | Construit `AAAA-MM` pour repérer le mois en cours. |
| `function formaterEuro(montant)` | `Number(...).toFixed(2)` + ` €` : affichage monétaire simple. |
| `if (!stats) return <p>...</p>` | Retour anticipé tant que l'API n'a pas répondu. |
| `stats.parMois.find(item => item.mois === moisCourant())?.total \|\| 0` | Optional chaining + repli à 0 si le mois n'est pas dans les données. |
| `Math.max(1, ...stats.parCategorie.map(item => item.total))` | Calcule la valeur maximum ; le `1` évite une division par zéro si tout est à 0. |
| `<div className="summary-cards">` | Trois cartes : total, nombre, total du mois. |
| `{stats.moisFiltre && <small>...}` | Rendu conditionnel : n'affiche le filtre que s'il est actif. |
| `stats.parCategorie.map(...)` | Une ligne de graphique par catégorie. |
| `style={{ width: \`${(item.total / maximum) * 100}%\` }}` | **Le graphique est une simple largeur en pourcentage** : aucune librairie de chart. |
| `.chart-track` / `.chart-fill` | CSS : piste grise + remplissage vert. |

## `frontend/src/styles.css` (par blocs)

| Bloc | Explication |
|---|---|
| `:root { --bg: ...; --accent: ... }` | Variables CSS : changer une couleur ici la change partout. |
| `font-family: system-ui, ...` | Police système : rapide et adaptée à l'OS. |
| `* { box-sizing: border-box }` | Le `padding` compte dans la largeur : les grilles débordent moins. |
| `.container { width: min(1180px, 92%); margin-inline: auto; }` | Largeur max 1180px, 92 % sur petit écran, centré. |
| `.app-shell { display: flex; flex-direction: column; min-height: 100vh }` | Garde le footer en bas même sur une page courte. |
| `main.container { flex: 1 }` | Le main occupe toute la hauteur disponible. |
| `.navbar { position: sticky; top: 0 }` | Barre fixée en haut lors du scroll. |
| `.btn:hover { transform: translateY(-1px) }` | Micro-animation au survol. |
| `.dashboard-grid { grid-template-columns: 380px 1fr }` | Formulaire à gauche, liste à droite. |
| `.summary-cards { grid-template-columns: repeat(3, 1fr) }` | Trois cartes de synthèse alignées. |
| `.chart-row { grid-template-columns: 120px 1fr 90px }` | Libellé, barre, valeur. |
| `.chart-track { height: 14px; border-radius: 999px; overflow: hidden }` | Piste arrondie ; `overflow` coupe le remplissage. |
| `.chart-fill { background: linear-gradient(...) }` | Dégradé vert du remplissage. |
| `.field { display: grid; gap: .35rem }` | Label au-dessus du champ. |
| `.filter-bar { grid-template-columns: 1fr 1fr 1fr 1fr auto }` | Quatre filtres + bouton Réinitialiser. |
| `.expense-grid { repeat(auto-fill, minmax(210px, 1fr)) }` | Grille responsive : autant de colonnes que possible. |
| `.montant { font-size: 1.15rem }` | Le prix ressort visuellement. |
| `@media (max-width: 980px) { .dashboard-grid { grid-template-columns: 1fr } }` | Sur tablette, une seule colonne. |
| `@media (max-width: 640px) { ... }` | Sur mobile, cartes et filtres empilés. |

---

# PARTIE SCRIPTS WINDOWS

## `start.ps1`

| Code | Explication |
|---|---|
| `# Lance les DEUX serveurs...` | Commentaire d'usage. |
| `$root = $PSScriptRoot` | Dossier du script, fiable quel que soit le répertoire courant. |
| `$backendCmd = "cd '$root\backend'; npm run dev"` | Commande exécutée dans la fenêtre API. |
| `$frontendCmd = "cd '$root\frontend'; npm run dev"` | Commande exécutée dans la fenêtre Vite. |
| `Start-Process powershell -ArgumentList '-NoExit', '-Command', $backendCmd` | Ouvre une fenêtre qui reste ouverte après le lancement. |
| `-WindowTitle 'API - port 5003'` | Titre distinct pour repérer chaque fenêtre. |
| `Write-Host ... -ForegroundColor Green` | Confirmation lisible dans le terminal courant. |

## `status.ps1`

| Code | Explication |
|---|---|
| `$backendCheck = @('express', 'cors', 'dotenv')` | Paquets backend à vérifier. |
| `$frontendCheck = @('vite', 'react', 'react-dom', 'react-router-dom')` | Paquets frontend à vérifier. |
| `foreach ($check in @(@('backend', ...), @('frontend', ...)))` | Boucle sur les deux projets. |
| `Test-Path (Join-Path $root "$projet\node_modules\$module\package.json")` | Vérifie la présence réelle du paquet installé. |
| `$manquants += $module` | Collecte les paquets absents. |
| `Get-NetTCPConnection -State Listen ...` | Liste des ports en écoute. |
| `Where-Object { $_.LocalPort -in @(5003, 5175) }` | Filtre sur les deux ports du projet. |
| `Get-Process node` | Affiche les processus Node en cours. |

---

## Checklist « je sais réécrire le projet »

Coche chaque item sans regarder le code :

- [ ] Je sais pourquoi `dotenv.config()` doit être appelé avant `app.listen()`.
- [ ] Je sais expliquer la différence entre `400`, `404` et `500`.
- [ ] Je sais valider une date réelle avec `Date.UTC` et refuser une date future.
- [ ] Je sais pourquoi on teste la chaîne vide avant `Number(montant)`.
- [ ] Je sais filtrer avec `filter()`, trier avec `sort()` et accumuler avec `reduce()`.
- [ ] Je sais pourquoi `router.get('/stats')` doit être déclaré avant `router.route('/:id')`.
- [ ] Je sais pourquoi le wrapper `asyncHandler` est nécessaire avec Express 4.
- [ ] Je sais expliquer l'ordre des spreads dans `{ ...ancien, ...clean, updatedAt }`.
- [ ] Je sais expliquer le chemin d'une requête du navigateur jusqu'à `expenses.json`.
- [ ] Je sais expliquer `Promise.all`, `useState`, `useEffect`, `useCallback`, `useMemo` et `useContext`.
- [ ] Je sais expliquer pourquoi on recharge la liste **et** les stats après chaque écriture.
- [ ] Je sais construire un graphique en barres avec une largeur en pourcentage et du CSS.

Si un item coince → relis la ligne correspondante dans le tableau, puis recopie le fichier **de mémoire** dans un dossier `reconstruction/`.
