import './WhitePart.css'

export function WhitePart() {
  return (
    <section className="epc-story light" id="about">
      <div className="epc-story__inner">
        <div className="epc-story__intro">
          <p className="epc-story__eyebrow">About EPC Group</p>
          <h2>Built around the work that moves business forward.</h2>
          <div className="epc-story__copy">
            <p>
              EPC Group brings together nine companies with distinct areas of focus.
              From investment and property to technology and international trade,
              our structure connects people and opportunities across sectors.
            </p>
            <a href="#/about">More about the group <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <div className="epc-story__images">
          <figure className="epc-story__image epc-story__image--large">
            <img src="/images/surat-construction.jpg" alt="Building under construction in Surat, India" loading="lazy" />
            <figcaption>01 / Built environment <span>Surat, India</span></figcaption>
          </figure>
          <figure className="epc-story__image epc-story__image--small">
            <img src="/images/nagpur-farmer.jpg" alt="Farmer holding crops in Nagpur, India" loading="lazy" />
            <figcaption>02 / Agriculture <span>Nagpur, India</span></figcaption>
          </figure>
        </div>
        <p className="epc-story__disclaimer">Representative stock photography. Images do not depict EPC projects or offices.</p>
      </div>
    </section>
  )
}

export default WhitePart
