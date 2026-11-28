// Zone de filtres et de tri. Composant « contrôlé » :
// sa valeur vient des props et chaque changement remonte au parent.

const CATEGORIES = ['', 'Alimentation', 'Transport', 'Logement', 'Loisirs', 'Santé', 'Autre'];

export default function FilterBar({ filters, onChange, onReset }) {
  // Une seule fonction pour tous les champs : on utilise l'attribut name.
  const handle = (event) => {
    const { name, value } = event.target;
    onChange(name, value);
  };

  return (
    <section className="filter-bar">
      <select name="categorie" value={filters.categorie} onChange={handle} aria-label="Filtrer par catégorie">
        {CATEGORIES.map((categorie) => (
          <option key={categorie} value={categorie}>
            {categorie === '' ? 'Toutes les catégories' : categorie}
          </option>
        ))}
      </select>

      <input
        type="date"
        name="date"
        value={filters.date}
        onChange={handle}
        aria-label="Filtrer par date"
      />

      <input
        type="month"
        name="mois"
        value={filters.mois}
        onChange={handle}
        aria-label="Filtrer par mois"
      />

      <select name="tri" value={filters.tri} onChange={handle} aria-label="Trier">
        <option value="dateDesc">Date (plus récente)</option>
        <option value="dateAsc">Date (plus ancienne)</option>
        <option value="montantDesc">Montant (décroissant)</option>
        <option value="montantAsc">Montant (croissant)</option>
        <option value="description">Description (A→Z)</option>
      </select>

      <button type="button" className="btn btn-ghost btn-small" onClick={onReset}>
        Réinitialiser
      </button>
    </section>
  );
}
