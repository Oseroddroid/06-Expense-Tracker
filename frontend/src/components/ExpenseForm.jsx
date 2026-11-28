// Formulaire réutilisable pour l'ajout ET la modification.
// On change seulement les props (initialValues, submitLabel, onSubmit, onCancel).

import { useState } from 'react';

// Même liste que dans le modèle backend : duplication volontaire et commentée.
const CATEGORIES = ['Alimentation', 'Transport', 'Logement', 'Loisirs', 'Santé', 'Autre'];

const EMPTY_FORM = {
  description: '',
  montant: '',
  categorie: 'Alimentation',
  date: '',
};

// Fabrique la date du jour en AAAA-MM-JJ, comme le fait le backend.
function dateDuJour() {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}

// Field est défini HORS du composant principal.
// Sinon React le recréerait à chaque frappe et l'input perdrait le focus.
function Field({ name, label, type = 'text', placeholder = '', value, error, onChange, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || (
        <input
          type={type}
          name={name}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
        />
      )}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function ExpenseForm({
  initialValues,
  submitLabel = 'Ajouter la dépense',
  onSubmit,
  onCancel,
}) {
  // Initialisateur paresseux : calculé une seule fois au montage du formulaire.
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(initialValues || {}), // en édition, les valeurs existantes écrasent les valeurs vides
  }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Gestion générique des champs : l'attribut name donne la clé à modifier.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Validation côté client : évite un aller-retour réseau inutile.
  function validate() {
    const next = {};

    if (!form.description.trim()) {
      next.description = 'La description est obligatoire';
    } else if (form.description.trim().length > 120) {
      next.description = 'La description ne peut pas dépasser 120 caractères';
    }

    const montant = Number(form.montant);
    if (form.montant === '' || Number.isNaN(montant) || montant <= 0) {
      next.montant = 'Entrez un montant supérieur à 0';
    }

    if (!form.date) {
      next.date = 'La date est obligatoire';
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
      next.date = 'Format attendu : AAAA-MM-JJ';
    } else {
      const [annee, mois, jour] = form.date.split('-').map(Number);
      const test = new Date(annee, mois - 1, jour);
      if (
        test.getFullYear() !== annee ||
        test.getMonth() !== mois - 1 ||
        test.getDate() !== jour
      ) {
        next.date = 'Cette date n’existe pas';
      } else if (form.date > dateDuJour()) {
        next.date = 'La date ne peut pas être dans le futur';
      }
    }

    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault(); // empêche le rechargement de la page par le navigateur

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return; // arrêt s'il y a des erreurs

    setBusy(true);
    try {
      // Conversion explicite : un input type="number" renvoie une chaîne.
      await onSubmit({ ...form, montant: Number(form.montant) });
    } catch (err) {
      setErrors({ submit: err.message }); // message venu du backend
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="expense-form" onSubmit={handleSubmit} noValidate>
      <Field
        name="description"
        label="Description *"
        placeholder="Ex. Courses alimentaires"
        value={form.description}
        error={errors.description}
        onChange={handleChange}
      />

      <div className="field-row">
        <Field
          name="montant"
          label="Montant (€) *"
          type="number"
          placeholder="19.90"
          value={form.montant}
          error={errors.montant}
          onChange={handleChange}
        />
        <Field
          name="date"
          label="Date *"
          type="date"
          value={form.date}
          error={errors.date}
          onChange={handleChange}
        />
      </div>

      <Field name="categorie" label="Catégorie" value={form.categorie} error={errors.categorie}>
        <select name="categorie" value={form.categorie} onChange={handleChange}>
          {CATEGORIES.map((categorie) => (
            <option key={categorie} value={categorie}>
              {categorie}
            </option>
          ))}
        </select>
      </Field>

      {errors.submit && <p className="alert alert-error">{errors.submit}</p>}

      <div className="form-actions">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Enregistrement…' : submitLabel}
        </button>
        {/* En mode édition, on propose aussi d'annuler. */}
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}
