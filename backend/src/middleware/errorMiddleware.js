// Les deux middlewares « de fin de chaîne ».

// 1) Aucune route ne correspond -> 404 JSON (au lieu du HTML par défaut d'Express).
export function notFound(req, res, next) {
  const error = new Error(`Route inconnue : ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error); // on passe la main au gestionnaire d'erreur
}

// 2) Gestionnaire d'erreur centralisé.
// IMPORTANT : Express reconnaît un middleware d'erreur à ses 4 paramètres (err, req, res, next).
export function errorHandler(err, req, res, next) {
  console.error('❌ Erreur API :', err.message);

  let status = err.status || 500;
  let message = err.message || 'Erreur serveur';

  // Erreur de validation venue de models/Expense.js -> 400.
  // err.errors contient { description: { message }, montant: { message }, ... }.
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' | ');
  }

  // Pas de code 409 ici : il n'y a pas d'index unique dans le fichier JSON.
  // Les identifiants mal formés sont renvoyés directement en 400 par le contrôleur.
  res.status(status).json({
    success: false,
    status,
    message,
  });
}
