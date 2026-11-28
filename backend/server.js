// Point d'entrée UNIQUE du backend.
// Rôle de ce fichier : lire la configuration, ouvrir le stockage JSON, puis allumer le serveur.
// Toute la logique HTTP est déléguée à src/app.js (séparation des responsabilités).

import dotenv from 'dotenv'; // librairie qui lit le fichier .env et remplit process.env
import app from './src/app.js'; // l'application Express déjà configurée (routes + middlewares)
import { connectDB } from './src/config/db.js'; // fonction de préparation du fichier JSON

// On charge le .env AVANT de lire process.env.PORT.
dotenv.config();

// « || » = valeur de repli si la variable est absente ou vide (5000 est souvent occupé sur Windows).
const PORT = process.env.PORT || 5003;

// await = on attend que le fichier de données soit prêt avant d'accepter des requêtes.
await connectDB();

// listen() démarre le serveur HTTP sur le port choisi.
app.listen(PORT, () => {
  console.log(`🚀 API suivi de dépenses démarrée : http://localhost:${PORT}`);
  console.log(`   Health check : http://localhost:${PORT}/api/health`);
});
