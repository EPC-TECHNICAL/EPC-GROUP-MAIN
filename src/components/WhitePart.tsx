import './WhitePart.css'

const ticker = [
  'Green Farms', 'Ventures', 'Supply Chain', 'Logistics',
  'Infrastructure', 'Innovation', 'Sustainability', 'Growth',
]

const stats = [
  ['12+', 'Years operating'],
  ['4', 'Verticals'],
  ['500+', 'People strong'],
  ['8 states', 'Presence across India'],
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
              EPC Group was founded on a singular belief: that the most enduring
              value is created at the intersection of land, capital, and movement.
              We operate across verticals that others see as separate —
              we see as connected.
              <br /><br />
              Our ambition is systemic. Our execution is surgical.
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
