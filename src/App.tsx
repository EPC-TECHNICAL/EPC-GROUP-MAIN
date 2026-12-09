import React, { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import WhitePart from './components/WhitePart'
import AdminLogin from './components/AdminLogin'
import AdminDashboard from './components/AdminDashboard'
import { aboutParagraphs, aboutLocations } from './aboutCopy'

const supabaseUrl = import.meta.env['VITE_SUPABASE_URL'] as unknown as string || 'https://placeholder.supabase.co'
const supabaseKey = import.meta.env['VITE_SUPABASE_KEY'] as unknown as string || 'placeholder-key'

let supabase: any = null
try {
  if (supabaseUrl && supabaseKey && !supabaseUrl.includes('placeholder')) {
    supabase = createClient(supabaseUrl, supabaseKey)
  }
} catch (err) {
  console.warn('Supabase initialization failed:', err)
}

const groupMotion = new URL('../assets/hero-bg.mp4', import.meta.url).href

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

const Section = ({ variant, className = '', children }: { variant: 'dark' | 'light'; className?: string; children: React.ReactNode }) => (
  <section className={`${variant} ${className}`}>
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

// ============================================================================
// Pages
// ============================================================================

const HomePage = () => {
  const revealRef = useReveal()
  const motionRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = motionRef.current
    if (!video) return
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    const updatePlayback = () => {
      if (inView && !document.hidden && !reducedMotion.matches) {
        video.play().catch(() => {})
      } else {
        video.pause()
        if (reducedMotion.matches && video.readyState >= 1) video.currentTime = 0.8
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      updatePlayback()
    }, { threshold: 0.1 })
    observer.observe(video)
    document.addEventListener('visibilitychange', updatePlayback)
    reducedMotion.addEventListener('change', updatePlayback)
    video.addEventListener('loadedmetadata', updatePlayback)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', updatePlayback)
      reducedMotion.removeEventListener('change', updatePlayback)
      video.removeEventListener('loadedmetadata', updatePlayback)
      video.pause()
    }
  }, [])

  return (
    <div ref={revealRef}>
      <section className="dark hero-video silver-hero">
        <video ref={motionRef} className="hero-video-bg" muted loop playsInline preload="auto" aria-hidden="true">
          <source src={groupMotion} type="video/mp4" />
        </video>
        <div className="wrap silver-hero__content">
          <p className="mono c-meta rv"><span className="dot" />EPC Group / Holding company</p>
          <h1 className="doto rv">Nine companies. One standard.</h1>
          <p className="c-body rv silver-hero__description">
            EPC Group owns and operates businesses in capital, real estate, ventures, strategy,
            food, infrastructure, technology, hospitality and exports. We keep each one independent
            and hold all of them to the same numbers.
          </p>
          <div className="c-body rv silver-hero__action">
            <a className="btn" href="#/contact"><span className="dot" />Start a conversation</a>
          </div>
        </div>
      </section>

      <section className="dark hero-photo photo-feature">
        <div className="hero-photo__image" aria-hidden="true" />
        <div className="wrap hero-photo__content">
          <p className="hero-photo__eyebrow rv">EPC Group <span>India</span></p>
          <h2 className="rv">A group built for what comes next.</h2>
          <div className="hero-photo__bottom rv">
            <p>Nine businesses spanning investment, real estate, advisory, technology and more.</p>
            <a href="#/businesses">Explore our businesses <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </section>

      <WhitePart />

      <Section variant="dark" className="businesses-section">
        <SectionHead code="Our businesses" title="Nine companies. Distinct expertise." />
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
            <span className="row__arrow" aria-hidden="true">↗</span>
          </a>
        ))}
      </Section>

      <section className="light contact-band">
        <div className="wrap">
          <h2 className="rv" style={{ gridColumn: '1/-1' }}>
            Let’s start a conversation.
          </h2>
          <div className="c-body rv" style={{ gridColumn: '1/6' }}>
            <a className="btn" href="#/contact">
              Get in touch <span aria-hidden="true">↗</span>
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
    <div className="about-page__overview rv">
      <p className="about-page__section-label mono">Overview</p>
      <div className="about-page__copy">
        {aboutParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <a href="https://www.linkedin.com/company/epc-group-pgf/about/" target="_blank" rel="noopener noreferrer">
          Visit EPC Group on LinkedIn <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
    <div className="about-page__details rv">
      <div><span className="mono">Phone</span><a href="tel:+919739610354">9739610354</a></div>
      <div><span className="mono">Industry</span><strong>Holding Companies</strong></div>
    </div>
    <div className="about-page__locations rv">
      <p className="about-page__section-label mono">India / Locations</p>
      <div className="about-page__location-list">
        {aboutLocations.map((location) => (
          <div key={location.label}>
            <span className="mono">{location.label}</span>
            <p>{location.address}</p>
          </div>
        ))}
      </div>
    </div>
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

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    message: '',
    'bot-field': '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name || formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters'
    }
    if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email address'
    }
    if (!formData.message || formData.message.length < 20) {
      newErrors.message = 'Message must be at least 20 characters'
    }
    if (formData.message.length > 5000) {
      newErrors.message = 'Message must be less than 5000 characters'
    }
    if (formData['bot-field']) {
      newErrors.bot = 'Bot detection triggered'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    setLoading(true)

    try {
      if (!supabase) {
        setErrors({ submit: 'Database not configured. Please set environment variables.' })
        setLoading(false)
        return
      }

      const { error } = await supabase.from('contact_submissions').insert([
        {
          name: formData.name,
          email: formData.email,
          company: formData.company || null,
          phone: formData.phone || null,
          message: formData.message,
          status: 'new',
        },
      ])

      if (error) {
        setErrors({ submit: 'Failed to submit form. Please try again.' })
        return
      }

      setSuccess(true)
      setFormData({
        name: '',
        email: '',
        company: '',
        phone: '',
        message: '',
        'bot-field': '',
      })

      setTimeout(() => setSuccess(false), 5000)
    } catch (err) {
      setErrors({ submit: 'An error occurred. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Page code="Contact" title="Start a conversation.">
      {success && (
        <div style={{ padding: '16px', background: '#d4edda', border: '1px solid #c3e6cb', color: '#155724', borderRadius: '4px', marginBottom: '24px' }}>
          ✅ Thank you! We received your message and will get back to you soon.
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>
        <label>
          <span className="mono">Name</span>
          <input
            name="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            autoComplete="name"
            style={{ borderColor: errors.name ? '#dc3545' : undefined }}
          />
          {errors.name && <span style={{ color: '#dc3545', fontSize: '12px' }}>{errors.name}</span>}
        </label>

        <label>
          <span className="mono">Company</span>
          <input name="company" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} autoComplete="organization" />
        </label>

        <label>
          <span className="mono">Email</span>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
            autoComplete="email"
            style={{ borderColor: errors.email ? '#dc3545' : undefined }}
          />
          {errors.email && <span style={{ color: '#dc3545', fontSize: '12px' }}>{errors.email}</span>}
        </label>

        <label>
          <span className="mono">Phone</span>
          <input name="phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} autoComplete="tel" />
        </label>

        <label className="full">
          <span className="mono">What do you run, and what do you need?</span>
          <textarea
            name="message"
            rows={5}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            required
            style={{ borderColor: errors.message ? '#dc3545' : undefined }}
          />
          {errors.message && <span style={{ color: '#dc3545', fontSize: '12px' }}>{errors.message}</span>}
        </label>

        <input type="hidden" name="bot-field" value={formData['bot-field']} onChange={(e) => setFormData({ ...formData, 'bot-field': e.target.value })} />

        {errors.submit && <div style={{ color: '#dc3545', fontSize: '12px', gridColumn: '1/-1' }}>{errors.submit}</div>}

        <div style={{ gridColumn: '1/-1' }}>
          <button className="btn" type="submit" disabled={loading}>
            <span className="dot" style={{ margin: 0 }} />
            {loading ? 'Sending...' : 'Send'}
          </button>
        </div>
      </form>
    </Page>
  )
}

// ============================================================================
// Router & App
// ============================================================================

type RouteConfig = Record<string, [string, () => React.ReactElement]>

const ROUTES: RouteConfig = {
  '/': ['Home', HomePage],
  '/about': ['About', AboutPage],
  '/businesses': ['Businesses', BusinessesPage],
  '/contact': ['Contact', ContactPage],
  '/admin': ['Admin', () => <div>Loading admin...</div>],
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() => location.hash.slice(1) || '/')
  const [adminSession, setAdminSession] = useState<any>(null)
  const [adminLoading, setAdminLoading] = useState(true)
  const scrollProgressRef = useRef<HTMLElement>(null)

  // Check for existing admin session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        if (supabase) {
          const { data: { session } } = await supabase.auth.getSession()
          setAdminSession(session)
        }
      } catch (err) {
        console.error('Session check failed:', err)
      } finally {
        setAdminLoading(false)
      }
    }

    checkSession()

    // Listen for auth changes
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setAdminSession(session)
      })

      return () => data?.subscription?.unsubscribe()
    }
  }, [])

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

  // Admin route logic
  if (currentPath === '/admin') {
    if (!supabase) {
      return <div style={{ padding: '20px', background: 'var(--k)', color: 'var(--w)', minHeight: '100vh' }}>
        <h2>Admin access requires configuration</h2>
        <p>Please set Supabase environment variables</p>
      </div>
    }

    if (adminLoading) {
      return <div style={{ background: 'var(--k)', minHeight: '100vh' }} />
    }

    if (!adminSession) {
      return <AdminLogin onLoginSuccess={(session) => setAdminSession(session)} />
    }

    return <AdminDashboard onLogout={() => { setAdminSession(null); supabase.auth.signOut() }} />
  }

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
            {Object.entries(ROUTES)
              .filter(([path]) => path !== '/admin')
              .map(([path, [name]]) => (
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
          <div className="footer-links mono">
            <a href="https://www.linkedin.com/company/epc-group-pgf/about/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
            <a href="#/admin" style={{ fontSize: '10px', opacity: 0.5 }}>Admin</a>
          </div>
          <span className="mono">© 2026 EPC Group</span>
        </div>
      </footer>
    </>
  )
}
