// Contrôleurs = logique métier de l'API.
// Chaque fonction reçoit (req, res) et renvoie une réponse JSON.
// Les erreurs ne sont pas attrapées ici : c'est le wrapper de la route qui les transmet.

import { randomBytes } from 'node:crypto'; // module intégré : identifiants aléatoires
import { readExpenses, writeExpenses } from '../config/db.js';
import { CATEGORIES, validateExpense } from '../models/Expense.js';

// On garde le format d'un identifiant MongoDB (24 caractères hexadécimaux).
const ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const newId = () => randomBytes(12).toString('hex'); // 12 octets = 24 caractères hex

// Un mois s'écrit toujours AAAA-MM (utilisé pour les filtres).
const MOIS_PATTERN = /^\d{4}-\d{2}$/;

// Évite les erreurs flottantes du type 0.1 + 0.2 = 0.30000000000000004.
const arrondir = (nombre) => Math.round(nombre * 100) / 100;

// GET /api/expenses -> liste filtrée et triée.
export async function getExpenses(req, res) {
  // req.query contient ce qui suit le "?" : ?categorie=Transport&tri=montantDesc
  const { categorie = '', date = '', mois = '', tri = 'dateDesc' } = req.query;
  let expenses = await readExpenses();

  // Filtre d'égalité exact sur la catégorie.
  if (categorie) {
    expenses = expenses.filter((expense) => expense.categorie === categorie);
  }

  // Filtre sur une date précise, au format AAAA-MM-JJ.
  if (date) {
    expenses = expenses.filter((expense) => expense.date === date);
  }

  // Filtre sur un mois : '2026-11' correspond à toute date qui commence par '2026-11'.
  if (MOIS_PATTERN.test(mois)) {
    expenses = expenses.filter((expense) => expense.date.startsWith(mois));
  }

  // Dictionnaire de fonctions de comparaison pour Array.sort().
  // sort() attend un nombre négatif (a avant b), positif (b avant a) ou 0.
  const sorters = {
    dateDesc: (a, b) => b.date.localeCompare(a.date),
    dateAsc: (a, b) => a.date.localeCompare(b.date),
    montantDesc: (a, b) => b.montant - a.montant,
    montantAsc: (a, b) => a.montant - b.montant,
    description: (a, b) => a.description.localeCompare(b.description, 'fr'),
  };

  // Repli sécurisé si le paramètre tri contient une valeur inconnue.
  expenses.sort(sorters[tri] || sorters.dateDesc);

  res.status(200).json(expenses);
}

// GET /api/expenses/stats -> statistiques (totale, par catégorie, par mois).
export async function getStats(req, res) {
  const { mois = '' } = req.query;
  const toutes = await readExpenses();

  // Si un mois valide est demandé, on ne calcule les statistiques que sur ce mois.
  const liste = MOIS_PATTERN.test(mois)
    ? toutes.filter((expense) => expense.date.startsWith(mois))
    : toutes;

  const total = arrondir(liste.reduce((somme, expense) => somme + expense.montant, 0));

  // On garde les 6 catégories même à 0 : le graphique garde la même forme.
  const parCategorie = CATEGORIES.map((categorie) => {
    const depenses = liste.filter((expense) => expense.categorie === categorie);
    return {
      categorie,
      total: arrondir(depenses.reduce((somme, expense) => somme + expense.montant, 0)),
      nombre: depenses.length,
    };
  }).sort((a, b) => b.total - a.total);

  // reduce() construit un objet { '2026-11': 1234.5, '2026-10': 900 }.
  const sommesParMois = liste.reduce((acc, expense) => {
    const cle = expense.date.slice(0, 7); // 'AAAA-MM-JJ' -> 'AAAA-MM'
    acc[cle] = (acc[cle] || 0) + expense.montant;
    return acc;
  }, {});

  // Object.entries() transforme cet objet en tableau de paires [cle, valeur].
  const parMois = Object.entries(sommesParMois)
    .map(([cle, somme]) => ({ mois: cle, total: arrondir(somme) }))
    .sort((a, b) => a.mois.localeCompare(b.mois));

  res.status(200).json({
    total,
    nombre: liste.length,
    parCategorie,
    parMois,
    moisFiltre: mois,
  });
}

// GET /api/expenses/:id -> une dépense.
export async function getExpenseById(req, res) {
  const { id } = req.params; // paramètre dynamique de l'URL

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const expenses = await readExpenses();
  const expense = expenses.find((item) => item._id === id);
  if (!expense) return res.status(404).json({ message: 'Dépense introuvable' });

  res.status(200).json(expense);
}

// POST /api/expenses -> création (req.body vient de express.json()).
export async function createExpense(req, res) {
  const clean = validateExpense(req.body); // lève une ValidationError si une règle est violée
  const now = new Date().toISOString();

  const expense = {
    _id: newId(),
    ...clean, // étale les champs validés (description, montant, categorie, date)
    createdAt: now,
    updatedAt: now,
  };

  const expenses = await readExpenses();
  expenses.push(expense); // ajout à la fin du tableau
  await writeExpenses(expenses); // réécriture de tout le fichier

  res.status(201).json(expense); // 201 = Created
}

// PUT /api/expenses/:id -> mise à jour partielle.
export async function updateExpense(req, res) {
  const { id } = req.params;

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const expenses = await readExpenses();
  const index = expenses.findIndex((item) => item._id === id);
  if (index === -1) return res.status(404).json({ message: 'Dépense introuvable' });

  const clean = validateExpense(req.body, { partial: true });
  // L'ordre compte : clean écrase les anciennes valeurs, mais _id et createdAt restent intacts.
  const updated = {
    ...expenses[index],
    ...clean,
    updatedAt: new Date().toISOString(),
  };

  expenses[index] = updated;
  await writeExpenses(expenses);

  res.status(200).json(updated);
}

// DELETE /api/expenses/:id -> suppression.
export async function deleteExpense(req, res) {
  const { id } = req.params;

  if (!ID_PATTERN.test(id)) {
    return res.status(400).json({ message: 'Identifiant invalide' });
  }

  const expenses = await readExpenses();
  const index = expenses.findIndex((item) => item._id === id);
  if (index === -1) return res.status(404).json({ message: 'Dépense introuvable' });

  expenses.splice(index, 1); // retire 1 élément à la position index
  await writeExpenses(expenses);

  res.status(200).json({ success: true, id });
}
