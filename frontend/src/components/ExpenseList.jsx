// Liste des dépenses : trois états possibles (chargement / vide / grille).

import ExpenseCard from './ExpenseCard.jsx';

export default function ExpenseList({ expenses, loading, error, onDelete, onEdit }) {
  if (loading) return <p className="empty-state">Chargement des dépenses…</p>;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (expenses.length === 0) {
    return <p className="empty-state">Aucune dépense ne correspond à ces filtres.</p>;
  }

  return (
    <div className="expense-grid">
      {/* key aide React à identifier chaque carte lors des mises à jour. */}
      {expenses.map((expense) => (
        <ExpenseCard
          key={expense._id}
          expense={expense}
          onDelete={onDelete}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
}
