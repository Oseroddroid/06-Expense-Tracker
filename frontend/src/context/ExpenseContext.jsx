// État global des dépenses : évite de propager des props dans tous les composants.
// Pour un projet de ce niveau, le Context API suffit largement (pas besoin de Redux).

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as api from '../api/expenses';

// createContext(null) : valeur par défaut null -> permet de détecter un mauvais usage.
const ExpenseContext = createContext(null);

const FILTRES_INITIAUX = { categorie: '', date: '', mois: '', tri: 'dateDesc' };

export function ExpenseProvider({ children }) {
  const [expenses, setExpenses] = useState([]); // tableau des dépenses affichées
  const [stats, setStats] = useState(null); // statistiques renvoyées par l'API
  const [loading, setLoading] = useState(true); // état de chargement
  const [error, setError] = useState(''); // message d'erreur éventuel
  const [filters, setFilters] = useState(FILTRES_INITIAUX); // filtres actifs
  const [editing, setEditing] = useState(null); // dépense en cours de modification

  // useCallback mémoïse la fonction : sa référence ne change que si filters change.
  const loadExpenses = useCallback(async (params = filters) => {
    setLoading(true);
    setError('');
    try {
      // Promise.all lance les deux requêtes en parallèle, puis attend les deux réponses.
      const [liste, statistiques] = await Promise.all([
        api.fetchExpenses(params),
        api.fetchStats({ mois: params.mois }),
      ]);
      setExpenses(liste);
      setStats(statistiques);
    } catch (err) {
      setError(err.message);
    } finally {
      // finally s'exécute dans TOUS les cas (succès ou erreur).
      setLoading(false);
    }
  }, [filters]);

  // Une seule fonction pour les 4 filtres : l'attribut name du champ donne la clé.
  const updateFilters = useCallback((name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
  }, []);

  const resetFilters = useCallback(() => setFilters(FILTRES_INITIAUX), []);

  // Après une écriture, on recharge TOUT : la liste et les statistiques doivent rester cohérentes.
  const refresh = useCallback(() => loadExpenses(), [loadExpenses]);

  const addExpense = useCallback(async (data) => {
    const created = await api.createExpense(data);
    await refresh();
    return created;
  }, [refresh]);

  const editExpense = useCallback(async (id, data) => {
    const updated = await api.updateExpense(id, data);
    await refresh();
    return updated;
  }, [refresh]);

  const removeExpense = useCallback(async (id) => {
    await api.deleteExpense(id);
    await refresh();
  }, [refresh]);

  const startEdit = useCallback((expense) => setEditing(expense), []);
  const stopEdit = useCallback(() => setEditing(null), []);

  // useMemo évite de recréer l'objet de valeur à chaque rendu du provider.
  const value = useMemo(
    () => ({
      expenses,
      stats,
      loading,
      error,
      filters,
      editing,
      loadExpenses,
      updateFilters,
      resetFilters,
      startEdit,
      stopEdit,
      addExpense,
      editExpense,
      removeExpense,
    }),
    [
      expenses,
      stats,
      loading,
      error,
      filters,
      editing,
      loadExpenses,
      updateFilters,
      resetFilters,
      startEdit,
      stopEdit,
      addExpense,
      editExpense,
      removeExpense,
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

// Hook personnalisé : raccourci pour consommer le contexte.
export function useExpenses() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error('useExpenses doit être utilisé à l’intérieur de <ExpenseProvider>');
  return ctx;
}
