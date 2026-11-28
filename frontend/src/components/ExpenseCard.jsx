// Carte affichant une dépense dans la grille du tableau de bord.

// '2026-11-27' -> '27/11/2026' (affichage français).
function formaterDate(dateISO) {
  const [annee, mois, jour] = dateISO.split('-');
  return `${jour}/${mois}/${annee}`;
}

export default function ExpenseCard({ expense, onDelete, onEdit }) {
  return (
    <article className="expense-card">
      <div className="expense-card-top">
        <span className="badge">{expense.categorie}</span>
        <strong className="montant">{Number(expense.montant).toFixed(2)} €</strong>
      </div>

      <h3>{expense.description}</h3>
      <p className="date">📅 {formaterDate(expense.date)}</p>

      <div className="card-actions">
        {/* Flèche : on crée un callback, on n'appelle pas la fonction tout de suite. */}
        <button type="button" className="btn btn-outline btn-small" onClick={() => onEdit(expense)}>
          Modifier
        </button>
        <button type="button" className="btn btn-danger btn-small" onClick={() => onDelete(expense._id)}>
          Supprimer
        </button>
      </div>
    </article>
  );
}
