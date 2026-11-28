// « Modèle » de données : la forme d'une dépense et ses règles de validation.
// Avant c'était un schéma Mongoose ; maintenant c'est une simple fonction JavaScript.
// Le contrôleur l'appelle avant toute création ou modification.

// Liste fermée de catégories : évite n'importe quelle valeur dans la base.
export const CATEGORIES = ['Alimentation', 'Transport', 'Logement', 'Loisirs', 'Santé', 'Autre'];

// Fabrique une chaîne AAAA-MM-JJ à partir d'une date LOCALE (pas UTC).
// Exportée pour que le seed puisse générer des dates dans le mois courant.
export function formatLocalDate(date) {
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, '0'); // padStart ajoute un 0 devant 1..9
  const jour = String(date.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}

// Vérifie à la fois le format AAAA-MM-JJ ET l'existence réelle de la date.
// Date.UTC('2026-02-30') déborde en mars : on compare donc chaque composante.
export function isRealDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [annee, mois, jour] = value.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));

  return (
    date.getUTCFullYear() === annee &&
    date.getUTCMonth() === mois - 1 &&
    date.getUTCDate() === jour
  );
}

// Fabrique une erreur au format attendu par errorMiddleware.js.
// err.errors est un objet { description: { message: '...' }, montant: {...}, ... }.
function makeValidationError(errors) {
  const error = new Error('Données invalides');
  error.name = 'ValidationError'; // le middleware reconnaît ce nom
  error.status = 400;
  error.errors = errors;
  return error;
}

export function validateExpense(input, { partial = false } = {}) {
  // partial = true pour un PUT : on ne vérifie que les champs réellement envoyés.
  const source = input && typeof input === 'object' ? input : {};
  const errors = {}; // on collecte TOUTES les erreurs avant de les renvoyer
  const clean = {}; // objet nettoyé ne contenant que les champs autorisés

  const has = (name) => Object.hasOwn(source, name);

  // --- Description : texte obligatoire, 120 caractères maximum ---
  if (!has('description')) {
    if (!partial) errors.description = { message: 'La description est obligatoire' };
  } else if (typeof source.description !== 'string' || !source.description.trim()) {
    errors.description = { message: 'La description est obligatoire' };
  } else if (source.description.trim().length > 120) {
    errors.description = { message: 'La description ne peut pas dépasser 120 caractères' };
  } else {
    clean.description = source.description.trim();
  }

  // --- Montant : nombre obligatoire, STRICTEMENT positif (> 0) ---
  if (!has('montant')) {
    if (!partial) errors.montant = { message: 'Le montant est obligatoire' };
  } else {
    const montant = Number(source.montant);
    // Number('') vaut 0 : il faut tester la chaîne vide AVANT la conversion.
    if (source.montant === '' || source.montant === null || Number.isNaN(montant)) {
      errors.montant = { message: 'Le montant est obligatoire' };
    } else if (montant <= 0) {
      errors.montant = { message: 'Le montant doit être supérieur à 0' };
    } else {
      clean.montant = montant;
    }
  }

  // --- Catégorie : 'Autre' par défaut, sinon doit être dans CATEGORIES ---
  if (!has('categorie')) {
    if (!partial) clean.categorie = 'Autre';
  } else if (!CATEGORIES.includes(source.categorie)) {
    errors.categorie = { message: `Catégorie invalide : '${source.categorie}'` };
  } else {
    clean.categorie = source.categorie;
  }

  // --- Date : AAAA-MM-JJ réelle et pas dans le futur ---
  if (!has('date')) {
    if (!partial) errors.date = { message: 'La date est obligatoire' };
  } else if (!isRealDate(source.date)) {
    errors.date = { message: 'La date doit être au format AAAA-MM-JJ et exister' };
  } else if (source.date > formatLocalDate(new Date())) {
    // Les chaînes ISO se comparent correctement caractère par caractère.
    errors.date = { message: 'La date ne peut pas être dans le futur' };
  } else {
    clean.date = source.date;
  }

  // S'il y a au moins une erreur, on jette : le wrapper de la route s'en charge.
  if (Object.keys(errors).length > 0) throw makeValidationError(errors);

  return clean;
}
