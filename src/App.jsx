import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react';
import Ticker from './components/Ticker';
import ContactForm from './components/ContactForm';

const businesses = [
  { number: '01', name: 'EPC Capital Private Limited', description: 'Venture capital, angel investments, private equity, startup investments and co-investments', image: '/images/mumbai-skyline.jpg', alt: 'Mumbai skyline' },
  { number: '02', name: 'EPC Realty Private Limited', description: 'Real estate development, land JVs, residential projects and plotted developments', image: '/images/surat-construction.jpg', alt: 'Building under construction in an Indian city' },
  { number: '03', name: 'EPC Ventures Private Limited', description: 'Operating businesses, startup incubation and new ventures', image: '/images/mumbai-skyline.jpg', alt: 'Mumbai skyline' },
  { number: '04', name: 'EPC Strategy Private Limited', description: 'Strategy consulting, business advisory, fundraising and corporate advisory', image: '/images/technology-office.jpg', alt: 'Contemporary office workspace' },
  { number: '05', name: 'EPC Foods / EPC Agri Private Limited', description: 'Agriculture, food processing, exports and related businesses', image: '/images/farm-field.jpg', alt: 'Tractor working in a harvested field' },
  { number: '06', name: 'EPC Infrastructure Private Limited', description: 'Construction, infrastructure, development contracting and project execution', image: '/images/surat-construction.jpg', alt: 'Building under construction in an Indian city' },
  { number: '07', name: 'EPC Technologies Private Limited', description: 'Technology products, SaaS, AI and software ventures', image: '/images/technology-office.jpg', alt: 'Contemporary office workspace' },
  { number: '08', name: 'EPC Hospitality Private Limited', description: 'Hotels, serviced apartments, restaurants and hospitality assets', image: '/images/hospitality-interior.jpg', alt: 'Hotel guest terrace and pool' },
  { number: '09', name: 'EPC Exports Private Limited', description: 'International trading, agricultural exports and other export businesses', image: '/images/farm-landscape.jpg', alt: 'Agricultural fields in India' },
];

const navLinks = [
  { label: 'About us', href: '#about' },
  { label: 'Our businesses', href: '#businesses' },
  { label: 'Our approach', href: '#approach' },
];

function Brand({ light = false }) {
  return (
    <a className={`brand ${light ? 'brand--light' : ''}`} href="#top" aria-label="EPC Group, back to top">
      <img className="brand__logo" src="/images/epc-logo.png" alt="" />
    </a>
  );
}

function SectionLabel({ children, light = false }) {
  return <p className={`section-label ${light ? 'section-label--light' : ''}`}><span />{children}</p>;
}

function AnimatedCursor() {
  const cursorRef = useRef(null);
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)').matches) return undefined;

    const root = document.documentElement;
    const cursor = cursorRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let frame = 0;
    let initialized = false;

    const animate = () => {
      x += (targetX - x) * 0.22;
      y += (targetY - y) * 0.22;
      ring.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      if (Math.abs(targetX - x) + Math.abs(targetY - y) > 0.5) {
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };

    const onMove = (event) => {
      if (event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      if (!initialized) {
        x = targetX;
        y = targetY;
        initialized = true;
      }
      if (!frame) frame = requestAnimationFrame(animate);
      cursor.classList.add('site-cursor--visible');
      cursor.classList.toggle('site-cursor--interactive', Boolean(event.target.closest('a, button, [role="tab"]')));
      cursor.classList.toggle('site-cursor--input', Boolean(event.target.closest('input, textarea, select, [contenteditable="true"]')));
    };
    const onDown = () => cursor.classList.add('site-cursor--pressed');
    const onUp = () => cursor.classList.remove('site-cursor--pressed');
    const onLeave = (event) => { if (!event.relatedTarget) cursor.classList.remove('site-cursor--visible'); };
    const onBlur = () => cursor.classList.remove('site-cursor--visible');

    root.classList.add('has-custom-cursor');
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('mouseout', onLeave);
    window.addEventListener('blur', onBlur);
    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove('has-custom-cursor');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseout', onLeave);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return <div ref={cursorRef} className="site-cursor" aria-hidden="true"><span ref={ringRef} className="site-cursor__ring" /><span ref={dotRef} className="site-cursor__dot" /></div>;
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeBusiness, setActiveBusiness] = useState(0);
  const business = businesses[activeBusiness];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const sections = document.querySelectorAll('.motion-reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    sections.forEach((section) => observer.observe(section));
    document.documentElement.classList.add('motion-ready');
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const available = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty('--page-progress', available > 0 ? window.scrollY / available : 0);
      frame = 0;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <div id="top">
      <AnimatedCursor />
      <div className="scroll-progress" aria-hidden="true" />
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="header-inner page-wrap">
          <Brand />
          <nav className={`main-nav ${menuOpen ? 'main-nav--open' : ''}`} aria-label="Main navigation">
            {navLinks.map((link) => <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>{link.label}</a>)}
            <a className="mobile-contact" href="#contact" onClick={() => setMenuOpen(false)}>Get in touch <ArrowUpRight size={17} /></a>
          </nav>
          <a className="header-contact" href="#contact">Get in touch <ArrowUpRight size={16} strokeWidth={1.7} /></a>
          <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={26} /> : <Menu size={26} />}</button>
        </div>
      </header>
      <main id="main">
        <section className="hero" aria-labelledby="hero-heading">
          <div className="hero__image" role="img" aria-label="Shipping containers and cranes at a port" />
          <div className="hero__shade" />
          <div className="hero__content page-wrap">
            <div className="hero__copy">
              <p className="hero__eyebrow"><span /> EPC Group / Holding company</p>
              <h1 id="hero-heading">Nine companies.<br /><em>One standard.</em></h1>
              <p className="hero__description">Capital. Realty. Ventures. Strategy. Food &amp; Agri. Infrastructure. Technology. Hospitality. Exports.</p>
              <a className="button button--light" href="#businesses">Explore our businesses <ArrowUpRight size={18} /></a>
            </div>
            <div className="hero__bottom"><span>EPC GROUP &nbsp;—&nbsp; INDIA</span><a href="#about">Scroll to explore <ArrowDown size={17} /></a></div>
          </div>
        </section>
        <Ticker />
        <section className="intro section-pad" id="about">
          <div className="page-wrap intro__grid motion-reveal">
            <SectionLabel>Who we are</SectionLabel>
            <div className="intro__main">
              <h2>From capital to concrete.<br /><em>From field to market.</em></h2>
              <div className="intro__bottom">
                <p>EPC Group is a diversified business group with business interests across floriculture, agribusiness, international trade, business consulting, investments and emerging sectors. The Group's activities span floriculture production, exports, business strategy and advisory, alongside the development of new business ventures.</p>
                <a className="text-link" href="#approach">The way we work <ArrowUpRight size={18} /></a>
              </div>
            </div>
          </div>
        </section>
        <section className="india-photos" aria-labelledby="india-photos-heading">
          <div className="page-wrap india-photos__intro motion-reveal">
            <SectionLabel>Across India</SectionLabel>
            <h2 id="india-photos-heading">Enterprise takes many forms.</h2>
          </div>
          <div className="page-wrap india-photos__grid">
            <figure className="india-photos__item motion-reveal">
              <img src="/images/mumbai-skyline.jpg" alt="Indian city skyline" loading="lazy" />
              <figcaption><strong>Capital &amp; ventures</strong></figcaption>
            </figure>
            <figure className="india-photos__item motion-reveal">
              <img src="/images/surat-construction.jpg" alt="Building construction in India" loading="lazy" />
              <figcaption><strong>Realty &amp; infrastructure</strong></figcaption>
            </figure>
            <figure className="india-photos__item motion-reveal">
              <img src="/images/farm-field.jpg" alt="Tractor working an agricultural field in India" loading="lazy" />
              <figcaption><strong>Food &amp; agriculture</strong></figcaption>
            </figure>
          </div>
        </section>
        <section className="business-section section-pad" id="businesses">
          <div className="page-wrap">
            <div className="section-heading motion-reveal"><div><SectionLabel>Our businesses</SectionLabel><h2>Nine companies.<br /><em>Distinct expertise.</em></h2></div><p>From capital to construction, crops to code, each company has a clear area of focus.</p></div>
            <div className="business-showcase motion-reveal">
              <div className="business-list" role="tablist" aria-label="Our businesses">
                {businesses.map((item, index) => <button key={item.number} className={`business-tab ${activeBusiness === index ? 'business-tab--active' : ''}`} type="button" role="tab" id={`business-tab-${index}`} aria-controls="business-panel" aria-selected={activeBusiness === index} onClick={() => setActiveBusiness(index)}><span className="business-tab__number">{item.number}</span><span>{item.name}</span><ArrowUpRight className="business-tab__arrow" size={20} /></button>)}
              </div>
              <div className="business-feature" id="business-panel" role="tabpanel" aria-labelledby={`business-tab-${activeBusiness}`}>
                <img key={business.image} src={business.image} alt={business.alt} />
                <div className="business-feature__overlay"><span>EPC-{business.number} / Our businesses</span><div><h3>{business.name}</h3><p>{business.description}</p></div></div>
              </div>
            </div>
          </div>
        </section>
        <section className="belief" id="approach">
          <div className="belief__photo"><img src="/images/farm-field.jpg" alt="Tractor working in a field" loading="lazy" /></div>
          <div className="belief__content motion-reveal">
            <SectionLabel light>Our approach</SectionLabel>
            <h2>Strong foundations. <em>Long-term value.</em></h2>
            <p>Through its various business interests, the Group focuses on sound business practices, strategic growth, strong partnerships and long term value creation. Each venture is approached with an emphasis on understanding its industry, identifying opportunities and building a strong foundation for sustainable growth.</p>
            <a className="text-link text-link--light" href="#contact">Build with us <ArrowUpRight size={18} /></a>
          </div>
        </section>
        <section className="statement section-pad">
          <div className="page-wrap statement__inner motion-reveal"><SectionLabel>Looking ahead</SectionLabel><div><p className="statement__quote">Building businesses. Developing opportunities. Creating lasting value.</p><p className="statement__sub">EPC Group continues to expand its interests through new ventures, business collaborations and opportunities across sectors, guided by a clear vision for growth and enterprise development.</p></div></div>
        </section>
        <section className="contact-section" id="contact">
          <div className="page-wrap">
            <div className="contact-section__inner motion-reveal"><div><SectionLabel light>Let's connect</SectionLabel><h2>Let's start a<br /><em>conversation.</em></h2></div><div className="contact-section__action"><p>Tell us about your business and what you need. We’ll take the conversation from there.</p><a className="text-link text-link--light" href="tel:+919739610354">9739610354 <ArrowUpRight size={18} /></a></div></div>
            <div className="contact-section__details">
              <ContactForm />
              <div className="office-details">
                <p className="office-details__label">Find us in India</p>
                <div><strong>Primary headquarters</strong><p>Whitefield Road, Bengaluru, Karnataka 560066</p></div>
                <div><strong>Registered office</strong><p>58/2, off NH-48 &amp; NH-748A, Adjacent to Suvarna Vidhana Soudha, Shaganamatti, Belagavi, Karnataka 590001</p></div>
                <div><strong>Mumbai</strong><p>Bandra Kurla Complex Road, Mumbai, Maharashtra 400051</p></div>
                <a href="https://www.linkedin.com/company/epc-group-pgf/about/" target="_blank" rel="noopener noreferrer">EPC Group on LinkedIn <ArrowUpRight size={16} /></a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="page-wrap footer__top"><Brand light /><div className="footer__links"><a href="#about">About us</a><a href="#businesses">Our businesses</a><a href="#approach">Our approach</a><a href="#contact">Contact</a></div></div>
        <div className="page-wrap footer__bottom"><span>© 2026 EPC Group. All rights reserved.</span><a href="#top">Back to top <ArrowRight size={15} /></a></div>
      </footer>
    </div>
  );
}
