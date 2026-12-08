import './WhitePart.css'

const ticker = [
  'Capital', 'Realty', 'Ventures', 'Strategy', 'Foods & Agri',
  'Infrastructure', 'Technologies', 'Hospitality', 'Exports',
]

const stats = [
  ['9', 'Group businesses'],
  ['1', 'EPC Group'],
  ['9', 'Focus areas'],
  ['India', 'Home market'],
]

// Local project's white ticker and manifesto, isolated from the repository's dark styles.
export function WhitePart() {
  return (
    <div className="epc-white-part">
      <div className="epc-white-ticker" aria-label="EPC Group sectors">
        <div className="epc-white-ticker__track">
          {[...ticker, ...ticker].map((item, index) => (
            <span className="epc-white-ticker__item" key={index}>
              {item}<span className="epc-white-ticker__dot" aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>
      <section className="epc-manifesto light" id="about">
        <div className="epc-manifesto__background" aria-hidden="true">EPC</div>
        <div className="epc-manifesto__inner">
          <p className="epc-manifesto__label">Manifesto</p>
          <h2 className="epc-manifesto__statement">
            We don&apos;t just enter markets. <em>We build</em> the infrastructure behind them.
          </h2>
          <div className="epc-manifesto__bottom">
            <p className="epc-manifesto__description">
              EPC Group brings together businesses in capital, real estate,
              ventures, strategy, food and agriculture, infrastructure,
              technology, hospitality and exports. Each has its own focus;
              together they connect ideas, assets and opportunities.
              <br /><br />
              Built in India, with a view to wider markets.
            </p>
            <div className="epc-manifesto__stats">
              {stats.map(([value, label]) => (
                <div className="epc-manifesto__stat" key={label}>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default WhitePart
