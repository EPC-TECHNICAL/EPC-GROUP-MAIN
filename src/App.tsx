import React, { useEffect, useRef, useState } from 'react'
import WhitePart from './components/WhitePart'

// ============================================================================
// Types & Data
// ============================================================================

type Company = {
  code: string
  name: string
  sector: string
}

const COMPANIES: Company[] = [
  { code: 'EPC-01', name: 'EPC Capital Private Limited', sector: 'Venture capital, angel investments, private equity, startup investments and co-investments' },
  { code: 'EPC-02', name: 'EPC Realty Private Limited', sector: 'Real estate development, land JVs, residential projects and plotted developments' },
  { code: 'EPC-03', name: 'EPC Ventures Private Limited', sector: 'Operating businesses, startup incubation and new ventures' },
  { code: 'EPC-04', name: 'EPC Strategy Private Limited', sector: 'Strategy consulting, business advisory, fundraising and corporate advisory' },
  { code: 'EPC-05', name: 'EPC Foods / EPC Agri Private Limited', sector: 'Agriculture, food processing, exports and related businesses' },
  { code: 'EPC-06', name: 'EPC Infrastructure Private Limited', sector: 'Construction, infrastructure, development contracting and project execution' },
  { code: 'EPC-07', name: 'EPC Technologies Private Limited', sector: 'Technology products, SaaS, AI and software ventures' },
  { code: 'EPC-08', name: 'EPC Hospitality Private Limited', sector: 'Hotels, serviced apartments, restaurants and hospitality assets' },
  { code: 'EPC-09', name: 'EPC Exports Private Limited', sector: 'International trading, agricultural exports and other export businesses' },
]

// ============================================================================
// Hooks
// ============================================================================

const useReveal = () => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const elements = ref.current?.querySelectorAll('.rv,.rays') || []
    const prefersReducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            observer.unobserve(entry.target)
          }
        }),
      { threshold: 0.1 }
    )

    const startObserving = () => {
      elements.forEach((el, index) => {
        const htmlEl = el as HTMLElement
        htmlEl.style.transitionDelay = prefersReducedMotion
          ? '0s'
          : `${Math.min((index % 6), 2) * 40}ms`
        observer.observe(el)
      })
    }

    if ((window as any).__intro) {
      addEventListener('epc:intro-done', startObserving, { once: true })
      return () => {
        removeEventListener('epc:intro-done', startObserving)
        observer.disconnect()
      }
    }

    startObserving()
    return () => observer.disconnect()
  }, [])

  return ref
}

// ============================================================================
// Components
// ============================================================================

const Rays = ({ size = 28 }: { size?: number }) => (
  <svg className="rays" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    {[[2, 15, 10, 15], [5, 5, 11, 11], [14, 1, 14, 9], [23, 5, 17, 11], [5, 25, 11, 19]].map((line, i) => (
      <line key={i} x1={line[0]} y1={line[1]} x2={line[2]} y2={line[3]} pathLength={1} />
    ))}
  </svg>
)

const Section = ({ variant, children }: { variant: 'dark' | 'light'; children: React.ReactNode }) => (
  <section className={variant}>
    <div className="wrap">{children}</div>
  </section>
)

const SectionHead = ({ code, title }: { code: string; title: string }) => (
  <>
    <p className="mono c-meta rv">
      <span className="dot" />
      {code}
    </p>
    <h2 className="rv">{title}</h2>
  </>
)

const ColumnGradient = () => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) =>
      el.classList.toggle('on', entry.isIntersecting)
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="cols" ref={ref} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </div>
  )
}

// ============================================================================
// Pages
// ============================================================================

const HomePage = () => {
  const revealRef = useReveal()
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleVisibility = () => {
      if (document.hidden) {
        video.pause()
      } else {
        video.play().catch(() => {})
      }
    }

    handleVisibility()
    addEventListener('visibilitychange', handleVisibility)
    addEventListener('blur', () => video.pause())
    addEventListener('focus', handleVisibility)

    return () => {
      removeEventListener('visibilitychange', handleVisibility)
      removeEventListener('blur', () => video.pause())
      removeEventListener('focus', handleVisibility)
    }
  }, [])

  return (
    <div ref={revealRef}>
      <section
        className="dark hero-video"
        style={{
          paddingTop: 120,
          minHeight: '100dvh',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          className="hero-video-bg"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            zIndex: 0,
          }}
        >
          <source src="assets/hero-bg.mp4" type="video/mp4" />
        </video>
        <ColumnGradient />
        <div className="wrap" style={{ position: 'relative', zIndex: 1 }}>
          <p className="mono c-meta rv" style={{ marginBottom: 32 }}>
            <span className="dot" />
            EPC Group / Holding company
          </p>
          <h1 className="doto rv">
            Nine businesses. One group.
          </h1>
          <p className="c-body rv" style={{ gridColumn: '7/12', marginTop: 48 }}>
            EPC Group spans capital, real estate, ventures, strategy, food, infrastructure,
            technology, hospitality and exports in India.
          </p>
          <div className="c-body rv" style={{ gridColumn: '7/12', marginTop: 32 }}>
            <a className="btn" href="#/contact">
              <span className="dot" style={{ margin: 0 }} />
              Start a conversation
            </a>
          </div>
        </div>
      </section>

      <WhitePart />

      <Section variant="dark">
        <SectionHead code="02 / Problem" title="Growing a business splits your attention." />
        <p className="c-body rv">
          Every new project brings decisions about capital, partners, technology and execution.
          EPC Group connects focused businesses across those needs.
        </p>
        <p className="c-body rv" style={{ marginTop: 16 }}>
          EPC Group is built so one conversation can reach every function you depend on.
        </p>
      </Section>

      <Section variant="light">
        <SectionHead code="03 / Process" title="Three steps to a working relationship." />
        {[
          ['01', 'Tell us what you are building', 'Share your business, project or opportunity with the group.'],
          ['02', 'We match one company to the problem', 'Each EPC company works independently. You deal with the one that fits.'],
          ['03', 'We define the next steps', 'The relevant team follows up with a clear scope and responsibilities.'],
        ].map(([code, title, description], index) => (
          <div
            className="row rv"
            key={code}
            style={{ '--row-delay': `${index * 40}ms` } as React.CSSProperties}
          >
            <span className="i mono">{code}</span>
            <h3 className="n">{title}</h3>
            <p className="s">{description}</p>
          </div>
        ))}
      </Section>

      <Section variant="dark">
        <SectionHead code="04 / Businesses" title="The EPC companies." />
        {COMPANIES.map((company, index) => (
          <a
            className="row rv"
            href="#/businesses"
            key={company.code}
            style={{ '--row-delay': `${index * 35}ms` } as React.CSSProperties}
          >
            <span className="i mono">0{index + 1}</span>
            <h3 className="n">{company.name}</h3>
            <span className="s">{company.sector}</span>
          </a>
        ))}
      </Section>

      <Section variant="light">
        <SectionHead code="05 / FAQ" title="Questions we get." />
        {[
          ['What businesses are in EPC Group?', 'Nine businesses across capital, real estate, ventures, strategy, food and agriculture, infrastructure, technology, hospitality and exports.'],
          ['Can I contact a specific EPC company?', 'Yes. Tell us which company or sector you are interested in when you get in touch.'],
          ['Where does EPC Group operate?', 'The group is based in India. Its export business focuses on international trade.'],
        ].map(([question, answer]) => (
          <details key={question} className="rv">
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </Section>

      <section className="dark hasbg">
        <ColumnGradient />
        <div className="wrap">
          <h2 className="rv" style={{ gridColumn: '1/-1' }}>
            Tell us what you run.
          </h2>
          <div className="c-body rv" style={{ gridColumn: '1/6' }}>
            <a className="btn" href="#/contact">
              <span className="dot" style={{ margin: 0 }} />
              Start a conversation
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}

type PageProps = {
  code: string
  title: string
  children?: React.ReactNode
}

const Page = ({ code, title, children }: PageProps) => {
  const revealRef = useReveal()
  return (
    <div ref={revealRef}>
      <Section variant="dark">
        <SectionHead code={code} title={title} />
        {children}
      </Section>
    </div>
  )
}

const AboutPage = () => (
  <Page code="About" title="Nine businesses. Shared ambition.">
    <p className="c-body rv">
      EPC Group brings together nine businesses across investment, real estate,
      advisory, agriculture, infrastructure, technology, hospitality and international trade.
      Each company focuses on its own sector while contributing to a broader group.
    </p>
  </Page>
)

const BusinessesPage = () => (
  <Page code="Businesses" title="Nine companies.">
    <>
      {COMPANIES.map((company) => (
        <div className="row rv" key={company.code}>
          <span className="i mono">{company.code}</span>
          <h3 className="n">{company.name}</h3>
          <span className="s">{company.sector}</span>
        </div>
      ))}
    </>
  </Page>
)

const ContactPage = () => (
  <Page code="Contact" title="Start a conversation.">
    <form
      name="contact"
      method="POST"
      action="/thank-you.html"
      data-netlify="true"
      data-netlify-honeypot="bot-field"
    >
      <input type="hidden" name="form-name" value="contact" />
      <p hidden>
        <label>
          Leave empty
          <input name="bot-field" />
        </label>
      </p>
      <label>
        <span className="mono">Name</span>
        <input name="name" required autoComplete="name" />
      </label>
      <label>
        <span className="mono">Company</span>
        <input name="company" autoComplete="organization" />
      </label>
      <label>
        <span className="mono">Email</span>
        <input type="email" name="email" required autoComplete="email" />
      </label>
      <label>
        <span className="mono">Phone</span>
        <input type="tel" name="phone" autoComplete="tel" />
      </label>
      <label className="full">
        <span className="mono">What do you run, and what do you need?</span>
        <textarea name="message" rows={5} required />
      </label>
      <div style={{ gridColumn: '1/-1' }}>
        <button className="btn" type="submit">
          <span className="dot" style={{ margin: 0 }} />
          Send
        </button>
      </div>
    </form>
  </Page>
)

// ============================================================================
// Router & App
// ============================================================================

type RouteConfig = Record<string, [string, () => React.ReactElement]>

const ROUTES: RouteConfig = {
  '/': ['Home', HomePage],
  '/about': ['About', AboutPage],
  '/businesses': ['Businesses', BusinessesPage],
  '/contact': ['Contact', ContactPage],
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() => location.hash.slice(1) || '/')
  const scrollProgressRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPath(location.hash.slice(1) || '/')
      scrollTo(0, 0)
    }
    addEventListener('hashchange', handleHashChange)
    return () => removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    let rafId = 0
    const updateScrollProgress = () => {
      rafId = 0
      const html = document.documentElement
      const maxScroll = html.scrollHeight - html.clientHeight
      if (scrollProgressRef.current) {
        scrollProgressRef.current.style.transform = `scaleX(${
          maxScroll > 0 ? Math.min(1, scrollY / maxScroll) : 0
        })`
      }
    }

    const handleScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateScrollProgress)
      }
    }

    addEventListener('scroll', handleScroll, { passive: true })
    addEventListener('resize', handleScroll)
    updateScrollProgress()

    return () => {
      removeEventListener('scroll', handleScroll)
      removeEventListener('resize', handleScroll)
      cancelAnimationFrame(rafId)
    }
  }, [currentPath])

  const [pageName, PageComponent] = ROUTES[currentPath] || ROUTES['/']

  useEffect(() => {
    document.title =
      currentPath === '/'
        ? 'EPC Group | Nine businesses across India'
        : `${pageName} | EPC Group`
  }, [currentPath, pageName])

  return (
    <>
      <header>
        <div className="wrap">
          <a className="brand" href="#/">
            <Rays />
            EPC GROUP
          </a>
          <i className="sp" ref={scrollProgressRef as any} aria-hidden="true" />
          <nav aria-label="Main">
            {Object.entries(ROUTES).map(([path, [name]]) => (
              <a
                key={path}
                href={`#${path}`}
                aria-current={path === currentPath ? 'page' : undefined}
                className="mono"
              >
                {name}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main key={currentPath}>
        <PageComponent />
      </main>
      <footer className="dark">
        <div className="wrap">
          <span className="mono">EPC Group / India</span>
          <a className="mono" href="mailto:connect@epcgroup.in">connect@epcgroup.in</a>
          <span className="mono">© 2026 EPC Group</span>
        </div>
      </footer>
    </>
  )
}
