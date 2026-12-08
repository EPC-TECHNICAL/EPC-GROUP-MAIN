import React, { useEffect, useRef, useState } from 'react'

// ============================================================================
// Types & Data
// ============================================================================

type Company = {
  code: string
  name: string
  sector: string
  since: string
}

const COMPANIES: Company[] = [
  { code: 'EPC-01', name: 'Northline Logistics', sector: 'Freight and warehousing', since: '2009' },
  { code: 'EPC-02', name: 'Halden Energy', sector: 'Solar and grid contracting', since: '2011' },
  { code: 'EPC-03', name: 'Meridian Software', sector: 'Custom business software', since: '2014' },
  { code: 'EPC-04', name: 'Ostra Capital', sector: 'Private lending', since: '2015' },
  { code: 'EPC-05', name: 'Kiln Manufacturing', sector: 'Precision components', since: '2017' },
  { code: 'EPC-06', name: 'Tessel Health', sector: 'Clinic operations', since: '2019' },
]

type Partner = {
  name: string
  src?: string
  w?: number
  h?: number
}

const PARTNERS: Partner[] = [1, 2, 3, 4, 5, 6].map((n) => ({
  name: `Partner ${String(n).padStart(2, '0')}`,
}))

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

const Placeholder = ({ width, height, label }: { width: number; height: number; label: string }) => (
  <div className="ph mono rv" style={{ minHeight: Math.min(height / 3, 320) }}>
    Image slot / {label} / replace with {width} x {height} px
  </div>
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

const Counter = ({ value }: { value: string }) => {
  const finalNumber = parseInt(value.replace(/,/g, ''), 10)
  const [count, setCount] = useState(finalNumber)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion:reduce)').matches) return

    let rafId = 0
    let hasStarted = false

    const animate = () => {
      const startTime = performance.now()
      const tick = (currentTime: number) => {
        const progress = Math.min(1, (currentTime - startTime) / 300)
        setCount(Math.round(finalNumber * (1 - Math.pow(1 - progress, 3))))
        if (progress < 1) {
          rafId = requestAnimationFrame(tick)
        }
      }
      rafId = requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted) {
          hasStarted = true
          observer.disconnect()
          setCount(0)
          animate()
        }
      },
      { threshold: 0.6 }
    )

    const start = () => observer.observe(el)

    if ((window as any).__intro) {
      addEventListener('epc:intro-done', start, { once: true })
    } else {
      start()
    }

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      removeEventListener('epc:intro-done', start)
    }
  }, [finalNumber])

  return <span ref={ref}>{count.toLocaleString('en-US')}</span>
}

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

const Partners = () => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (prefersReducedMotion || isPaused || !isVisible) return
    const interval = setInterval(() => {
      if (!document.hidden) {
        setCurrentIndex((prev) => (prev + 1) % PARTNERS.length)
      }
    }, 3500)
    return () => clearInterval(interval)
  }, [isPaused, isVisible, prefersReducedMotion])

  const visiblePartners = Array.from({ length: 5 }, (_, k) => PARTNERS[(currentIndex + k) % PARTNERS.length])

  return (
    <Section variant="dark">
      <SectionHead code="06 / Partners" title="Who we work alongside." />
      <div
        ref={ref}
        className="rv"
        style={{ gridColumn: '1/-1' }}
        onPointerEnter={() => setIsPaused(true)}
        onPointerLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
      >
        <ul className="pl" aria-label="Partner logos">
          {visiblePartners.map((partner, index) => (
            <li key={`${currentIndex}-${index}`} className="pc" style={{ '--i': index } as React.CSSProperties}>
              {partner.src ? (
                <img
                  src={partner.src}
                  alt={partner.name + ' logo'}
                  width={partner.w || 160}
                  height={partner.h || 56}
                  loading="lazy"
                />
              ) : (
                <div className="plc">
                  <span className="mono">Logo slot / {partner.name}</span>
                  <span className="mono">Replace with 240 x 80 px</span>
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="seg" role="group" aria-label="Partner sets">
          {PARTNERS.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Show partner set ${index + 1}`}
              aria-current={index === currentIndex}
              onClick={() => setCurrentIndex(index)}
            />
          ))}
        </div>
      </div>
    </Section>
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
            Six companies. One standard.
          </h1>
          <p className="c-body rv" style={{ gridColumn: '7/12', marginTop: 48 }}>
            EPC Group owns and operates businesses in logistics, energy, software, lending, manufacturing and
            health. We keep each one independent and hold all of them to the same numbers.
          </p>
          <div className="c-body rv" style={{ gridColumn: '7/12', marginTop: 32 }}>
            <a className="btn" href="#/contact">
              <span className="dot" style={{ margin: 0 }} />
              Start a conversation
            </a>
          </div>
        </div>
      </section>

      <Section variant="light">
        <SectionHead code="01 / Proof" title="The numbers, stated plainly." />
        {[
          ['6', 'operating companies'],
          ['1,240', 'employees'],
          ['17', 'years in business'],
          ['14', 'states served'],
        ].map(([number, label], index) => (
          <div
            className="stat rv"
            key={label}
            style={{ '--stat-delay': `${index * 60}ms` } as React.CSSProperties}
          >
            <div className="big">
              <Counter value={number} />
            </div>
            <p className="mono" style={{ marginTop: 12 }}>
              {label}
            </p>
          </div>
        ))}
      </Section>

      <Section variant="dark">
        <SectionHead code="02 / Problem" title="Growing a business splits your attention." />
        <p className="c-body rv">
          Every new vendor, system and hire adds a decision. Owners end up running logistics in the morning and
          chasing software bugs at night. Most outside partners solve one piece and leave the rest to you.
        </p>
        <p className="c-body rv" style={{ marginTop: 16 }}>
          EPC Group is built so one conversation can reach every function you depend on.
        </p>
      </Section>

      <Section variant="light">
        <SectionHead code="03 / Process" title="Three steps to a working relationship." />
        {[
          ['01', 'Tell us what you run', 'A 20 minute call. We ask about your operations, not your pitch.'],
          ['02', 'We match one company to the problem', 'Each EPC company works independently. You deal with the one that fits.'],
          ['03', 'You get a written scope in 5 days', 'Price, timeline and who is responsible. No retainer to read it.'],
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
        <SectionHead code="04 / Services" title="What the group does." />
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
            <span className="t mono">{company.since}</span>
          </a>
        ))}
      </Section>

      <Section variant="light">
        <SectionHead code="05 / Clients" title="What owners tell us." />
        {[
          [
            'Our freight costs dropped 11% in the first year and the invoices finally match the shipments.',
            'Client Name, Owner, Company A',
          ],
          [
            'They shipped the first working version in six weeks and told us what they would not build.',
            'Client Name, Founder, Company B',
          ],
        ].map(([quote, attribution], index) => (
          <div
            className="row rv"
            key={attribution}
            style={{ '--row-delay': `${index * 50}ms` } as React.CSSProperties}
          >
            <p className="n" style={{ gridColumn: '1/8', color: '#000', fontSize: 24, letterSpacing: '-.02em', lineHeight: 1.2, maxWidth: '34ch' }}>
              {quote}
            </p>
            <span className="mono s">{attribution}</span>
          </div>
        ))}
      </Section>

      <Partners />

      <Section variant="light">
        <SectionHead code="07 / FAQ" title="Questions we get." />
        {[
          ['Do I have to work with more than one company?', 'No. Most clients start with one.'],
          ['What size of business do you work with?', 'Typically 10 to 500 employees. We say so on the first call if we are not a fit.'],
          ['Where is the group based?', 'Placeholder City, Country. Replace with the head office address.'],
          ['How is client information stored?', 'Contact details you submit are used only to reply to you.'],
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
  <Page code="About" title="A group, not a conglomerate.">
    <p className="c-body rv">
      EPC Group was founded in 2009 by Placeholder Founder to run one freight company. Each business since has been
      added only when an existing client needed it and no one else did it well. We report every company on one set of
      numbers.
    </p>
    <Placeholder width={1440} height={900} label="Head office exterior" />
  </Page>
)

const BusinessesPage = () => (
  <Page code="Businesses" title="Six companies.">
    <>
      {COMPANIES.map((company, index) => (
        <div className="row rv" key={company.code}>
          <span className="i mono">{company.code}</span>
          <h3 className="n">{company.name}</h3>
          <span className="s">{company.sector}</span>
          <span className="t mono">{company.since}</span>
        </div>
      ))}
    </>
  </Page>
)

const LeadershipPage = () => (
  <Page code="Leadership" title="Who answers the phone.">
    <>
      {[
        ['Placeholder Name', 'Founder and Chair'],
        ['Placeholder Name', 'Chief Executive'],
        ['Placeholder Name', 'Chief Financial Officer'],
      ].map(([name, role]) => (
        <div className="row rv" key={role}>
          <h3 className="n">{name}</h3>
          <span className="s mono">{role}</span>
        </div>
      ))}
    </>
    <Placeholder width={800} height={1000} label="Leadership portrait" />
  </Page>
)

const NewsPage = () => (
  <Page code="News" title="Recent.">
    <>
      {[
        ['12 Sep 2026', 'Halden Energy completes a 4 MW solar install'],
        ['03 Aug 2026', 'Northline Logistics opens a second warehouse'],
        ['19 Jun 2026', 'Meridian Software releases version 3'],
      ].map(([date, headline]) => (
        <div className="row rv" key={headline}>
          <span className="i mono" style={{ gridColumn: '1/3' }}>
            {date}
          </span>
          <h3 className="n" style={{ gridColumn: '3/-1' }}>
            {headline}
          </h3>
        </div>
      ))}
    </>
  </Page>
)

const CareersPage = () => (
  <Page code="Careers" title="Open roles.">
    <>
      {[
        ['Operations Analyst', 'Northline Logistics', 'Full time'],
        ['Frontend Engineer', 'Meridian Software', 'Full time'],
        ['Site Supervisor', 'Halden Energy', 'Contract'],
      ].map(([role, company, type]) => (
        <a className="row rv" href="#/contact" key={role}>
          <h3 className="n">{role}</h3>
          <span className="s">{company}</span>
          <span className="t mono">{type}</span>
        </a>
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
      netlifyHoneypot="bot-field"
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
  '/leadership': ['Leadership', LeadershipPage],
  '/news': ['News', NewsPage],
  '/careers': ['Careers', CareersPage],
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
        ? 'EPC Group | Holding company for logistics, energy, software and more'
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
          <span className="mono">EPC Group / Placeholder address</span>
          <span className="mono">hello@example.com</span>
          <span className="mono">2026 EPC Group / build 3</span>
        </div>
      </footer>
    </>
  )
}
