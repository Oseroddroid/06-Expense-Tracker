// Accès à la « base de données ».
// Ici la base est simplement un fichier JSON : backend/data/expenses.json.
// Aucun serveur à installer : Node sait lire et écrire des fichiers.

import fs from 'node:fs/promises'; // version Promise de l'API fichiers de Node
import path from 'node:path'; // pour construire un chemin propre et portable
import { fileURLToPath } from 'node:url'; // transforme l'URL du module en chemin disque

// Dans un module ES, __dirname n'existe pas. On le reconstruit depuis import.meta.url.
// Depuis src/config/ : remonter de deux dossiers donne la racine de backend/.
const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const DATA_FILE = path.resolve(currentDir, '../../data/expenses.json');

export async function connectDB() {
  // recursive: true crée le dossier data/ s'il manque (équivalent de mkdir -p).
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  try {
    await fs.access(DATA_FILE); // réussit si le fichier existe, sinon jette une erreur.
  } catch {
    // Premier lancement : on part d'un tableau vide, le seed ajoutera les dépenses de démo.
    await fs.writeFile(DATA_FILE, '[]\n', 'utf8');
  }

  // Import dynamique : on charge seed.js seulement ici, au moment voulu.
  // Cela évite le cycle d'imports db.js -> seed.js -> db.js.
  const { seedExpenses } = await import('../utils/seed.js');
  await seedExpenses();

  console.log('✅ Stockage JSON prêt :', DATA_FILE);
}

export async function readExpenses() {
  const raw = await fs.readFile(DATA_FILE, 'utf8'); // lit le fichier en texte
  return JSON.parse(raw); // transforme le texte en tableau d'objets JavaScript
}

export async function writeExpenses(expenses) {
  // null = pas de remplacement ; 2 = indentation de 2 espaces (fichier lisible).
  const text = JSON.stringify(expenses, null, 2) + '\n';
  await fs.writeFile(DATA_FILE, text, 'utf8'); // écrase le fichier avec la nouvelle version
}

export async function disconnectDB() {
  // Rien à fermer : contrairement à MongoDB, un fichier n'a pas de connexion à libérer.
}
