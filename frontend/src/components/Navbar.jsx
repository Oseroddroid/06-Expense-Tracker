// Barre de navigation commune à toutes les pages.
// Link et NavLink = navigation côté client (pas de rechargement de la page).

import { Link, NavLink } from 'react-router-dom';

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* NavLink ajoute automatiquement la classe "active" sur la route courante. */}
        <Link to="/" className="brand">
          <span className="brand-icon">💰</span>
          <span>Suivi des dépenses</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Tableau de bord
          </NavLink>
          <NavLink
            to="/statistiques"
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Statistiques
          </NavLink>
          <Link to="/" className="btn btn-small">
            + Nouvelle dépense
          </Link>
        </nav>
      </div>
    </header>
  );
}
