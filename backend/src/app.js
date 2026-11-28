// Fabrique et configure l'application Express.
// Ce fichier ne contient PAS de logique métier : il « assemble » les briques.

import express from 'express';
import cors from 'cors';
import expenseRoutes from './routes/expenseRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express(); // création de l'application (un middleware de base au départ)

// 1) CORS : autorise le frontend (5175) à appeler l'API (5003).
// Sans ce middleware, le navigateur bloque les requêtes entre deux ports différents.
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5175',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
  })
);

// 2) Body parser : transforme le JSON reçu dans req.body.
// Sans lui, req.body vaudrait undefined dans les contrôleurs.
app.use(express.json());

// 3) Route de santé : pratique pour vérifier que l'API est en ligne.
app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true, service: 'expense-tracker-api' });
});

// 4) Toutes les routes /api/expenses... sont déléguées au routeur dédié.
app.use('/api/expenses', expenseRoutes);

// 5) Ces DEUX middlewares restent EN FIN de fichier :
//    - notFound : aucune route ne correspond -> 404 JSON
//    - errorHandler : attrape les erreurs passées à next(err) -> 4xx/5xx
app.use(notFound);
app.use(errorHandler);

export default app; // on exporte pour que server.js puisse l'utiliser
