import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Adapted from React Bits AnimatedContent: https://reactbits.dev/animations/animated-content
gsap.registerPlugin(ScrollTrigger)

type AnimatedContentProps = {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
  blur?: number
}

export default function AnimatedContent({
  children,
  className,
  delay = 0,
  distance = 28,
  blur = 0,
}: AnimatedContentProps) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const context = gsap.context(() => {
      gsap.fromTo(
        element,
        { autoAlpha: 0, y: distance, filter: blur ? `blur(${blur}px)` : 'none' },
        {
          autoAlpha: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 0.9,
          delay,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        }
      )
    }, element)

    return () => context.revert()
  }, [blur, delay, distance])

  return <div ref={ref} className={className}>{children}</div>
}
