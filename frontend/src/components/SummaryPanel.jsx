// Panneau de synthèse : totaux et graphique en barres fait uniquement en CSS.

function moisCourant() {
  const maintenant = new Date();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  return `${maintenant.getFullYear()}-${mois}`;
}

function formaterEuro(montant) {
  return `${Number(montant || 0).toFixed(2)} €`;
}

export default function SummaryPanel({ stats }) {
  if (!stats) return <p className="empty-state">Calcul des statistiques…</p>;

  // stats.parMois contient les mois présents dans les données (ou dans le mois filtré).
  const totalCeMois = stats.parMois.find((item) => item.mois === moisCourant())?.total || 0;

  // La barre la plus grande occupe 100 % ; le Math.max(1, ...) évite la division par 0.
  const maximum = Math.max(1, ...stats.parCategorie.map((item) => item.total));

  return (
    <section className="summary">
      <div className="summary-cards">
        <div className="summary-card">
          <span>Total des dépenses</span>
          <strong>{formaterEuro(stats.total)}</strong>
          {stats.moisFiltre && <small>Filtre : {stats.moisFiltre}</small>}
        </div>
        <div className="summary-card">
          <span>Nombre de dépenses</span>
          <strong>{stats.nombre}</strong>
        </div>
        <div className="summary-card">
          <span>Total ce mois-ci</span>
          <strong>{formaterEuro(totalCeMois)}</strong>
        </div>
      </div>

      <div className="chart-panel">
        <h2>Dépenses par catégorie</h2>
        {stats.parCategorie.map((item) => (
          <div className="chart-row" key={item.categorie}>
            <span className="chart-label">{item.categorie}</span>
            <div className="chart-track">
              {/* Largeur calculée en pourcentage : c'est le « graphique » CSS. */}
              <div
                className="chart-fill"
                style={{ width: `${(item.total / maximum) * 100}%` }}
              />
            </div>
            <span className="chart-value">{formaterEuro(item.total)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
