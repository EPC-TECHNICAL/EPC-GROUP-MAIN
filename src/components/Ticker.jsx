import '../styles/Ticker.css';

// Carries the original site's moving sector strip into the new design.
const sectors = ['Capital', 'Realty', 'Ventures', 'Strategy', 'Food & Agri', 'Infrastructure', 'Technology', 'Hospitality', 'Exports'];

export default function Ticker() {
  return (
    <div className="sector-ticker" aria-label="EPC Group sectors">
      <div className="sector-ticker__track">
        {[...sectors, ...sectors].map((sector, index) => (
          <span className="sector-ticker__item" key={`${sector}-${index}`} aria-hidden={index >= sectors.length}>
            <span className="sector-ticker__dot" aria-hidden="true" />{sector}
          </span>
        ))}
      </div>
    </div>
  );
}
