# Script d'explication orale — Projet 06 (5 à 7 minutes)

À réciter **sans regarder le code**. Les phrases en italique sont les transitions.

---

## 1. Présentation générale (30 s)

> « Ce projet est un suivi de dépenses full-stack. Le frontend React tourne sur le port 5175, le backend Express sur le port 5003, et les données sont dans un simple fichier JSON, `backend/data/expenses.json`. Le backend expose six routes REST : cinq pour le CRUD et une pour les statistiques. Le frontend consomme ces routes via un client fetch centralisé, stocke les dépenses dans un Context React et affiche les totaux avec un graphique en barres fait uniquement en CSS. »

*« Je vais d'abord présenter le backend, de bas en haut, puis le frontend. »*

## 2. Le contrat de données — `models/Expense.js` (1 min)

> « Je commence par la validation, parce que c'est le contrat du projet. `validateExpense` reçoit les données et renvoie un objet `clean` qui ne contient que les champs autorisés. Une dépense a une description obligatoire de 120 caractères maximum, un montant converti en nombre et strictement positif, une catégorie choisie dans une liste fermée de six valeurs avec `Autre` par défaut, et une date au format AAAA-MM-JJ.
> Pour la date, je vérifie d'abord le format avec une regex, puis j'utilise `Date.UTC` et je compare les composantes : si quelqu'un envoie 30 février, JavaScript déborde en mars et la comparaison échoue. Ensuite je compare la chaîne ISO avec la date du jour pour refuser le futur.
> Le paramètre `partial: true` permet de n'envoyer qu'un seul champ lors d'une mise à jour : `Object.hasOwn` distingue le champ absent du champ vide. Si une règle est violée, je jette une `ValidationError` avec un objet `errors`, exactement au format attendu par le middleware.
> Les horodatages ne sont pas calculés ici : c'est le contrôleur qui les ajoute au moment de l'écriture. »

*« Une fois le contrat défini, je peux écrire la logique qui lit, filtre et agrège les données. »*

## 3. Les contrôleurs — `controllers/expenseController.js` (1 min 30)

> « J'ai six contrôleurs. `getExpenses` lit `req.query`, charge le fichier avec `readExpenses`, puis applique trois filtres : catégorie exacte, date exacte et mois avec `startsWith`. Je traduis le paramètre de tri grâce à un dictionnaire de fonctions de comparaison, avec un repli sécurisé sur `dateDesc`. Comme les dates sont au format ISO, `localeCompare` suffit pour les trier.
>
> `getStats` calcule les statistiques. J'utilise `reduce` pour le total, puis un `map` sur les six catégories pour garder un graphique stable même à zéro, puis un second `reduce` pour construire un objet mois → somme, que je transforme avec `Object.entries`. J'arrondis à deux décimales pour éviter les erreurs flottantes. Si un mois est demandé, les statistiques ne portent que sur ce mois.
>
> Pour un identifiant, je vérifie d'abord la regex de 24 caractères hexadécimaux, sinon je réponds 400. Je cherche ensuite avec `find` sur `_id` ; si la dépense n'existe pas, je réponds 404.
>
> La création appelle `validateExpense`, ajoute `_id` généré avec `randomBytes(12)`, les deux horodatages, pousse la dépense dans le tableau puis réécrit le fichier, et renvoie 201. La mise à jour utilise `findIndex`, valide avec `partial: true`, puis reconstruit l'objet avec `{ ...ancien, ...clean, updatedAt }` — l'ordre des spreads est essentiel. La suppression utilise `splice`. »

*« Mais ces fonctions sont asynchrones : qui attrape leurs erreurs ? »*

## 4. Le wrapper, les erreurs et le routeur — `routes/`, `middleware/` (45 s)

> « `asyncHandler` est défini localement dans le routeur : il enveloppe le contrôleur, appelle sa Promise et transmet le rejet à `next`. C'est nécessaire avec Express 4, qui ne capture pas les erreurs des fonctions async automatiquement. Je l'ai mis dans le routeur plutôt que dans un fichier séparé pour garder l'arborescence demandée.
>
> Dans `errorMiddleware`, j'ai deux middlewares. `notFound` fabrique une erreur 404 avec la méthode et l'URL. `errorHandler`, lui, a quatre paramètres — c'est comme ça qu'Express le reconnaît. Quand l'erreur porte le nom `ValidationError`, il concatène tous les messages de `err.errors` et renvoie 400. Sinon il garde le statut attaché, ou 500 par défaut. Il renvoie toujours le même format JSON avec un champ `message`.
>
> Point important dans le routeur : je déclare `/stats` **avant** `/:id`. Sinon Express traiterait le mot `stats` comme un identifiant et renverrait 400. »

*« Il reste à assembler tout ça et à démarrer. »*

## 5. Assemblage et démarrage — `app.js`, `server.js`, `config/db.js`, `seed.js` (45 s)

> « `app.js` configure Express dans un ordre précis : CORS d'abord pour autoriser le port 5175, puis `express.json` pour remplir `req.body`, puis une route de santé, puis le montage du routeur sur `/api/expenses`, et enfin les deux middlewares d'erreur **à la toute fin**.
>
> `config/db.js` reconstruit le chemin absolu vers `data/expenses.json` avec `import.meta.url` et `path.resolve`. `connectDB` crée le dossier avec `fs.mkdir({ recursive: true })`, crée le fichier s'il n'existe pas, puis appelle `seedExpenses` via un import dynamique pour éviter un cycle d'imports. `readExpenses` fait `JSON.parse`, `writeExpenses` fait `JSON.stringify` avec une indentation de 2.
>
> Le seed insère 8 dépenses de démo **uniquement si le fichier est vide**. Les dates sont calculées dans le mois courant, entre le 1er et aujourd'hui, donc jamais dans le futur. C'est un garde-fou : on ne remplace jamais les données de l'utilisateur.
>
> `server.js` appelle `dotenv.config` en premier, attend `connectDB` avec `await`, puis `app.listen` sur 5003. »

*« Passons maintenant au client. »*

## 6. Le client HTTP et l'état — `api/expenses.js`, `ExpenseContext.jsx` (1 min 15)

> « Toutes les requêtes passent par `api/expenses.js`. La base est `http://localhost:5003/api`. La fonction `request` centralise fetch, les headers JSON, la lecture de la réponse et la gestion de `response.ok`. Le spread de `options` est placé **avant** `headers` pour que notre Content-Type ne soit pas écrasé. `buildQuery` ignore les valeurs vides et construit la query string. Les autres fonctions ne sont que des wrappers autour de `request`.
>
> Le contexte React détient six états : la liste, les statistiques, le chargement, l'erreur, les filtres et la dépense en cours d'édition. `loadExpenses` est mémoïsé avec useCallback et lance **les deux requêtes en parallèle avec `Promise.all`** : la liste filtrée et les statistiques du même mois. `finally` remet toujours `loading` à false.
>
> Après une création, une modification ou une suppression, j'appelle `refresh()` : je recharge la liste **et** les statistiques. Je n'utilise pas de mise à jour optimiste ici, précisément parce que les totaux doivent être recalculés par l'API. Le tout est exposé via useMemo et consommé par le hook useExpenses. »

*« Comment les pages utilisent-elles tout ça ? »*

## 7. Les composants et les pages — `App.jsx` (1 min)

> « `App.jsx` contient trois petites pages : le tableau de bord, les statistiques et la page 404. Un seul `useEffect` centralisé, situé dans App, appelle `loadExpenses(filters)` : il vaut pour toutes les routes et se relance quand un filtre change.
>
> Le tableau de bord affiche `SummaryPanel`, puis `ExpenseForm` à gauche et `FilterBar` + `ExpenseList` à droite. Le formulaire est partagé entre l'ajout et l'édition grâce à l'état `editing` du contexte ; `key={editing?._id || 'new'}` force un nouveau montage. Les champs sont contrôlés : `handleChange` utilise une clé calculée, et `Field` est défini hors du formulaire pour ne pas perdre le focus. On convertit explicitement le montant en nombre avant l'envoi, et le backend refait la conversion par sécurité.
>
> `SummaryPanel` calcule le maximum des catégories, puis applique une largeur en pourcentage à chaque barre : c'est un graphique sans aucune librairie externe. La suppression passe par `window.confirm`, et les filtres sont réinitialisables en un clic. »

*« Pour finir, le routage et le style. »*

## 8. Routage, style, vérification (30 s)

> « `main.jsx` monte l'application dans le div root, avec BrowserRouter puis ExpenseProvider autour de App. `App.jsx` déclare trois routes, dont une route joker. Le CSS utilise des variables dans `:root`, une grille responsive avec `minmax`, et un dégradé pour les barres.
>
> Le projet est vérifié par un examen en cinq parties : compréhension, prédiction, écriture de mémoire, débogage et explication orale, sur 40 points. »

---

## Questions que l'examinateur peut poser et réponses courtes

| Question | Réponse en une phrase |
|---|---|
| Pourquoi CORS ? | Le navigateur bloque sinon les appels du port 5175 vers le port 5003. |
| Pourquoi un fichier JSON ? | Aucun serveur de base à installer, et les données survivent au redémarrage. |
| Comment sont générés les identifiants ? | Avec `randomBytes(12).toString('hex')`, soit 24 caractères hexadécimaux. |
| Différence 400 / 404 ? | 400 = entrée invalide ; 404 = ressource absente. |
| Comment refuse-t-on le 30 février ? | `Date.UTC` déborde en mars, donc on compare les composantes après conversion. |
| Pourquoi `/stats` avant `/:id` ? | Sinon `stats` serait interprété comme identifiant et donnerait 400. |
| Pourquoi `useCallback` sur `loadExpenses` ? | Pour garder une référence stable et éviter que le `useEffect` tourne en boucle. |
| Pourquoi `Promise.all` ? | Pour obtenir liste et statistiques en un seul temps de réseau, avec les mêmes filtres. |
| Pourquoi recharger après un POST ? | Parce que les statistiques doivent être recalculées par le backend. |
| Comment fonctionne le graphique ? | Chaque barre reçoit une largeur en pourcentage du total maximum, stylée en CSS. |
| Pourquoi `Field` hors du formulaire ? | Sinon l'input est remonté à chaque frappe et perd le focus. |
| Où sont les données ? | Dans `backend/data/expenses.json`, créé avec 8 dépenses du mois courant. |
