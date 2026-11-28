// Point d'entrée du frontend : c'est ici que React prend la main sur index.html.

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ExpenseProvider } from './context/ExpenseContext.jsx';
import './styles.css';

// createRoot remplace l'ancien ReactDOM.render (API React 18).
ReactDOM.createRoot(document.getElementById('root')).render(
  // StrictMode active des vérifications supplémentaires en développement.
  <React.StrictMode>
    {/* BrowserRouter fournit le routage à toute l'application. */}
    <BrowserRouter>
      {/* ExpenseProvider rend le state des dépenses disponible partout. */}
      <ExpenseProvider>
        <App />
      </ExpenseProvider>
    </BrowserRouter>
  </React.StrictMode>
);
