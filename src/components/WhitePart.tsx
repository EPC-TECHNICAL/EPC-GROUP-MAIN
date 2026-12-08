import { useEffect, useRef, useState } from 'react'
import './WhitePart.css'
import AnimatedContent from './AnimatedContent'
import { aboutParagraphs } from '../aboutCopy'

const photos = [
  { src: '/images/surat-construction.jpg', alt: 'Multi-storey building under construction', name: 'Built environment' },
  { src: '/images/farm-field.jpg', alt: 'Tractor working in a harvested field', name: 'Agriculture' },
  { src: '/images/technology-office.jpg', alt: 'Contemporary office workspace', name: 'Technology' },
  { src: '/images/hospitality-interior.jpg', alt: 'Hotel pool and guest terrace', name: 'Hospitality' },
  { src: '/images/trade-port.jpg', alt: 'Cargo containers at a busy port', name: 'International trade' },
  { src: '/images/farm-landscape.jpg', alt: 'Green agricultural fields', name: 'Farming' },
]

function PhotoCarousel() {
  const carouselRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(false)
  const visibleCount = () => window.matchMedia('(max-width: 700px)').matches ? 1 : 2
  const lastIndex = () => photos.length - visibleCount()

  const goTo = (index: number) => {
    const track = trackRef.current
    if (!track) return
    const next = Math.max(0, Math.min(index, lastIndex()))
    const slides = track.querySelectorAll<HTMLElement>('.epc-carousel__slide')
    track.scrollTo({
      left: slides[next].offsetLeft - slides[0].offsetLeft,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
    setActive(next)
  }

  const updateActive = () => {
    const track = trackRef.current
    if (!track) return
    const first = track.querySelector<HTMLElement>('.epc-carousel__slide')
    if (!first) return
    const step = first.offsetWidth + 20
    setActive(Math.max(0, Math.min(Math.round(track.scrollLeft / step), lastIndex())))
  }

  useEffect(() => {
    const carousel = carouselRef.current
    if (!carousel) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(carousel)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!inView || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => goTo(active >= lastIndex() ? 0 : active + 1), 5200)
    return () => window.clearTimeout(timer)
  }, [active, inView, paused])

  return (
    <div className={`epc-carousel${paused ? ' is-paused' : ''}`} ref={carouselRef} aria-label="EPC Group sectors" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}>
      <div className="epc-carousel__top">
        <p className="epc-carousel__title">Across our sectors</p>
        <div className="epc-carousel__controls">
          <span className="epc-carousel__count" aria-live="polite">{String(active + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span>
          <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous photos">←</button>
          <button type="button" onClick={() => goTo(active + 1)} disabled={active >= lastIndex()} aria-label="Next photos">→</button>
        </div>
      </div>
      <div className="epc-carousel__track" ref={trackRef} onScroll={updateActive}>
        {photos.map((photo, index) => (
          <figure className={`epc-carousel__slide${index === active || (visibleCount() === 2 && index === active + 1) ? ' is-visible' : ''}`} key={photo.src}>
            <div className="epc-carousel__image sector-image"><img src={photo.src} alt={photo.alt} loading="lazy" /></div>
            <figcaption><span>{String(index + 1).padStart(2, '0')}</span>{photo.name}</figcaption>
          </figure>
        ))}
      </div>
      <div className="epc-carousel__progress" aria-hidden="true">
        {photos.map((photo, index) => <span className={index === active ? 'is-active' : ''} key={photo.src} />)}
      </div>
    </div>
  )
}

export function WhitePart() {
  return (
    <section className="epc-story light" id="about">
      <div className="epc-story__inner">
        <div className="epc-story__intro">
          <p className="epc-story__eyebrow">01 / About EPC Group</p>
          <AnimatedContent className="epc-story__heading" blur={5}>
            <h2>From capital to concrete.<br />From field to market.</h2>
          </AnimatedContent>
          <AnimatedContent className="epc-story__copy" delay={0.12}>
            <p>{aboutParagraphs[0]}</p>
            <a href="#/about">Explore the group <span aria-hidden="true">↗</span></a>
          </AnimatedContent>
        </div>
        <AnimatedContent className="epc-story__stats">
          <div className="epc-story__stat-number">
            <span className="epc-story__stat-kicker">The group at a glance</span>
            <strong>09</strong>
            <span className="epc-story__stat-label">Distinct businesses</span>
          </div>
          <div className="epc-story__stat-detail">
            <h3>Capital. Construction.<br />Crops. Code.</h3>
            <div className="epc-story__stat-sectors">
              <span>Capital</span><span>Realty</span><span>Ventures</span>
              <span>Strategy</span><span>Food &amp; Agri</span><span>Infrastructure</span>
              <span>Technology</span><span>Hospitality</span><span>Exports</span>
            </div>
          </div>
        </AnimatedContent>
        <AnimatedContent className="epc-story__gallery" delay={0.08}><PhotoCarousel /></AnimatedContent>
      </div>
    </section>
  )
}

export default WhitePart
