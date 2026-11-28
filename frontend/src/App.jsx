// Routeur principal et pages de l'application.
// Les trois petites pages sont définies ici pour rester dans un seul fichier lisible.

import { useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import SummaryPanel from './components/SummaryPanel.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import { useExpenses } from './context/ExpenseContext.jsx';

// Page principale : statistiques, formulaire, filtres et liste.
function TableauDeBord() {
  const {
    expenses,
    stats,
    loading,
    error,
    filters,
    editing,
    updateFilters,
    resetFilters,
    startEdit,
    stopEdit,
    addExpense,
    editExpense,
    removeExpense,
  } = useExpenses();

  async function handleSubmit(values) {
    if (editing) {
      await editExpense(editing._id, values);
      stopEdit(); // on quitte le mode édition après succès
    } else {
      await addExpense(values);
    }
  }

  async function handleDelete(id) {
    // window.confirm renvoie true ou false selon le clic de l'utilisateur.
    if (!window.confirm('Supprimer cette dépense définitivement ?')) return;
    try {
      await removeExpense(id);
    } catch (err) {
      window.alert(`Suppression impossible : ${err.message}`);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Tableau de bord</h1>
          <p>Saisissez vos dépenses et suivez votre budget en temps réel.</p>
        </div>
      </div>

      <SummaryPanel stats={stats} />

      <div className="dashboard-grid">
        <section className="panel form-panel" id="formulaire">
          <h2>{editing ? 'Modifier la dépense' : 'Nouvelle dépense'}</h2>
          {/* key force un nouveau montage quand on passe d'une dépense à l'autre. */}
          <ExpenseForm
            key={editing?._id || 'new'}
            initialValues={editing}
            submitLabel={editing ? 'Enregistrer les modifications' : 'Ajouter la dépense'}
            onCancel={editing ? stopEdit : null}
            onSubmit={handleSubmit}
          />
        </section>

        <section className="panel">
          <h2>Mes dépenses</h2>
          <FilterBar filters={filters} onChange={updateFilters} onReset={resetFilters} />
          {error && <p className="alert alert-error">{error}</p>}
          <ExpenseList
            expenses={expenses}
            loading={loading}
            error=""
            onEdit={startEdit}
            onDelete={handleDelete}
          />
        </section>
      </div>
    </>
  );
}

// Page dédiée aux statistiques : mêmes chiffres, présentés autrement.
function PageStatistiques() {
  const { stats } = useExpenses();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Statistiques</h1>
          <p>Répartition des dépenses par catégorie et par mois.</p>
        </div>
      </div>

      <SummaryPanel stats={stats} />

      <section className="panel">
        <h2>Total par mois</h2>
        {!stats ? (
          <p className="empty-state">Chargement…</p>
        ) : stats.parMois.length === 0 ? (
          <p className="empty-state">Aucune donnée pour le moment.</p>
        ) : (
          <ul className="month-list">
            {stats.parMois.map((item) => (
              <li key={item.mois}>
                <span>{item.mois}</span>
                <strong>{item.total.toFixed(2)} €</strong>
              </li>
            ))}
          </ul>
        )}
        <Link to="/" className="btn btn-outline">
          ← Retour au tableau de bord
        </Link>
      </section>
    </>
  );
}

// Route joker : toute URL non reconnue arrive ici.
function PageIntrouvable() {
  return (
    <div className="not-found">
      <h1>404</h1>
      <p>Cette page n’existe pas.</p>
      <Link to="/" className="btn">
        Retour au tableau de bord
      </Link>
    </div>
  );
}

export default function App() {
  const { filters, loadExpenses } = useExpenses();

  // Un seul chargement centralisé, valable pour toutes les routes.
  // Il se relance quand un filtre change (loadExpenses dépend de filters).
  useEffect(() => {
    loadExpenses(filters);
  }, [filters, loadExpenses]);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <Routes>
          {/* index = page affichée exactement sur "/" */}
          <Route path="/" element={<TableauDeBord />} />
          <Route path="/statistiques" element={<PageStatistiques />} />
          {/* * = toute URL non reconnue */}
          <Route path="*" element={<PageIntrouvable />} />
        </Routes>
      </main>

      <footer className="footer">Projet 06 — Suivi des dépenses · Fait maison ✍️</footer>
    </div>
  );
}
