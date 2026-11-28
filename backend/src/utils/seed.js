// Données de démonstration.
// seedExpenses() est appelée au démarrage (voir config/db.js) et par "npm run seed".
// Les 8 dépenses sont toujours datées du mois courant, sans date dans le futur.

import { randomBytes } from 'node:crypto';
import { readExpenses, writeExpenses } from '../config/db.js';
import { formatLocalDate } from '../models/Expense.js';

const DEMO_EXPENSES = [
  { description: 'Courses alimentaires', montant: 48.3, categorie: 'Alimentation' },
  { description: 'Abonnement métro', montant: 38.5, categorie: 'Transport' },
  { description: 'Loyer du mois', montant: 890, categorie: 'Logement' },
  { description: 'Cinéma', montant: 14, categorie: 'Loisirs' },
  { description: 'Pharmacie', montant: 22.75, categorie: 'Santé' },
  { description: 'Café et pain', montant: 6.8, categorie: 'Alimentation' },
  { description: 'Essence', montant: 55.2, categorie: 'Transport' },
  { description: 'Petit matériel de bureau', montant: 19.99, categorie: 'Autre' },
];

export async function seedExpenses() {
  let expenses = [];

  // Si le fichier n'existe pas encore (appel direct de npm run seed), on part de zéro.
  try {
    expenses = await readExpenses();
  } catch {
    expenses = [];
  }

  // Garde-fou : on ne remplace jamais des données existantes.
  if (expenses.length > 0) return;

  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = maintenant.getMonth(); // 0 = janvier
  const dernierJourPossible = maintenant.getDate(); // aujourd'hui, jamais demain

  const seeded = DEMO_EXPENSES.map((expense, index) => {
    // Jour entre 1 et aujourd'hui, réparti sur les 8 dépenses.
    const jour = 1 + ((index * 3) % dernierJourPossible);
    const date = formatLocalDate(new Date(annee, mois, jour));

    // Décalage d'une seconde pour que le tri 'dateDesc' garde l'ordre de la liste.
    const horodatage = new Date(maintenant.getTime() - index * 1000).toISOString();

    return {
      _id: randomBytes(12).toString('hex'), // identifiant au format MongoDB (24 hex)
      ...expense,
      date,
      createdAt: horodatage,
      updatedAt: horodatage,
    };
  });

  await writeExpenses(seeded);
  console.log(`🌱 ${DEMO_EXPENSES.length} dépenses de démonstration insérées`);
}
