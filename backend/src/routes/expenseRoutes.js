// Routeur : associe une URL + une méthode HTTP à un contrôleur.
// Préfixe ajouté dans app.js : /api/expenses

import express from 'express';
import {
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getStats,
} from '../controllers/expenseController.js';

// Express 4 ne capture PAS les erreurs des fonctions async.
// Ce petit wrapper les attrape et les transmet à next(err), puis errorMiddleware répond.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const router = express.Router();

// IMPORTANT : '/stats' AVANT '/:id', sinon Express traiterait "stats" comme un identifiant.
router.get('/stats', asyncHandler(getStats));

// router.route('/') regroupe les deux verbes sur la même URL.
router.route('/').get(asyncHandler(getExpenses)).post(asyncHandler(createExpense));

// :id est un paramètre dynamique : /api/expenses/665f... -> req.params.id
router
  .route('/:id')
  .get(asyncHandler(getExpenseById))
  .put(asyncHandler(updateExpense))
  .delete(asyncHandler(deleteExpense));

export default router;
