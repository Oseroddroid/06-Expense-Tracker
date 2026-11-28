// Client HTTP : TOUTE communication avec le backend passe par ce fichier.
// Ainsi, si l'API change, on ne modifie qu'un seul endroit.

// import.meta.env lit les variables VITE_* définies dans .env.local (facultatif).
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5003/api';

// Fonction centrale : elle évite de répéter fetch / gestion d'erreur partout.
async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options, // méthode, body...
    headers: {
      'Content-Type': 'application/json', // on envoie du JSON
      ...(options.headers || {}),
    },
  });

  // Les réponses 204 n'ont pas de corps : on ne tente pas de les parser.
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    // Le backend renvoie { success, status, message } -> on remonte le message.
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
}

// Transforme { categorie: 'Transport', mois: '' } en 'categorie=Transport'.
function buildQuery(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value) // on ignore les valeurs vides
  ).toString();
  return query ? `?${query}` : '';
}

// GET /api/expenses?categorie=...&date=...&mois=...&tri=...
export function fetchExpenses(params = {}) {
  return request(`/expenses${buildQuery(params)}`);
}

// GET /api/expenses/stats?mois=...
export function fetchStats(params = {}) {
  return request(`/expenses/stats${buildQuery(params)}`);
}

// GET /api/expenses/:id
export function fetchExpense(id) {
  return request(`/expenses/${id}`);
}

// POST /api/expenses
export function createExpense(expense) {
  return request('/expenses', { method: 'POST', body: JSON.stringify(expense) });
}

// PUT /api/expenses/:id
export function updateExpense(id, expense) {
  return request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(expense) });
}

// DELETE /api/expenses/:id
export function deleteExpense(id) {
  return request(`/expenses/${id}`, { method: 'DELETE' });
}
