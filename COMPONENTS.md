# Components Reference — EPC Group

Reusable component patterns and API documentation.

## 📦 Component Templates

### Basic Component (Functional)

```tsx
// src/components/black/YourComponent.tsx

import React, { ReactNode } from 'react'

/**
 * YourComponent description
 * 
 * @component
 * @example
 * ```tsx
 * <YourComponent variant="dark" title="Hello" />
 * ```
 */
interface YourComponentProps {
  /** Visual variant: dark or light background */
  variant?: 'dark' | 'light'
  /** Component title */
  title?: string
  /** Child elements */
  children?: ReactNode
}

export function YourComponent({
  variant = 'dark',
  title = 'Default Title',
  children,
}: YourComponentProps): JSX.Element {
  return (
    <div className={variant}>
      {title && <h2>{title}</h2>}
      {children}
    </div>
  )
}
```

### Component with State

```tsx
// src/components/white/Counter.tsx

import React, { useState } from 'react'

interface CounterProps {
  initial?: number
  onChange?: (count: number) => void
}

export function Counter({ initial = 0, onChange }: CounterProps) {
  const [count, setCount] = useState(initial)

  const handleIncrement = () => {
    const newCount = count + 1
    setCount(newCount)
    onChange?.(newCount)
  }

  return (
    <div className="counter">
      <p>Count: {count}</p>
      <button onClick={handleIncrement} className="btn">
        Increment
      </button>
    </div>
  )
}
```

### Component with Effects

```tsx
// src/components/shared/ScrollTracker.tsx

import React, { useEffect, useRef } from 'react'

interface ScrollTrackerProps {
  onScroll?: (position: number) => void
}

export function ScrollTracker({ onScroll }: ScrollTrackerProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      const position = window.scrollY
      onScroll?.(position)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [onScroll])

  return <div ref={ref} className="scroll-tracker" />
}
```

---

## 🎨 Styling Patterns

### Using CSS Classes

```tsx
// Use predefined classes from src/index.css

export function StyledComponent() {
  return (
    <section className="dark">
      <div className="wrap">
        <h1 className="rv">Title with reveal animation</h1>
        <p className="c-body rv">Body text, reveal animation</p>
        <button className="btn">Click me</button>
      </div>
    </section>
  )
}
```

### Using Inline Styles

```tsx
export function InlineStyleComponent() {
  return (
    <div
      style={{
        padding: '24px',
        backgroundColor: '#000',
        borderRadius: '8px',
        textAlign: 'center',
      }}
    >
      Custom styled content
    </div>
  )
}
```

### Combining CSS Classes and Styles

```tsx
interface CardProps {
  title: string
  highlighted?: boolean
}

export function Card({ title, highlighted }: CardProps) {
  return (
    <div
      className={`row ${highlighted ? 'in' : 'rv'}`}
      style={{
        padding: '20px',
        marginBottom: '16px',
      }}
    >
      <h3 className="n">{title}</h3>
    </div>
  )
}
```

---

## 🎭 Available CSS Classes

### Containers
- `.dark` — Dark background section
- `.light` — Light background section
- `.wrap` — Max-width container with 12-col grid
- `.mono` — Monospace text, uppercase

### Typography
- `h1`, `h2`, `h3` — Heading levels
- `.c-body` — Body text, 7-12 grid columns
- `.c-meta` — Meta text, 1-4 grid columns
- `.c-full` — Full width, 1-12 grid columns

### Interactive
- `.btn` — Button styling
- `.row` — Grid row with animation
- `a.row` — Link as row (hover effect)

### Animations
- `.rv` — Reveal (fade in on scroll)
- `.rv.in` — Active reveal state
- `.stat` — Stat counter with animation
- `.rays` — SVG rays with animation

---

## 🪝 Custom Hooks

### useReveal

```tsx
// Hook for scroll-triggered animations

import { useReveal } from '../hooks/useReveal'

export function MyComponent() {
  const revealRef = useReveal()

  return (
    <div ref={revealRef}>
      <h1 className="rv">Fades in when scrolled into view</h1>
      <p className="rv">Also fades in with delay</p>
    </div>
  )
}
```

**How it works:**
1. Finds all `.rv` elements in the div
2. Uses Intersection Observer to detect visibility
3. Adds `.in` class when visible
4. CSS transition animates the change

---

## 📐 Grid System

### 12-Column Layout

```tsx
// Everything in .wrap uses 12 columns

export function GridExample() {
  return (
    <section className="dark">
      <div className="wrap">
        {/* Full width */}
        <div style={{ gridColumn: '1/-1' }}>Full width (all 12 cols)</div>

        {/* Half width */}
        <div style={{ gridColumn: '1/7' }}>Left half (cols 1-6)</div>
        <div style={{ gridColumn: '7/-1' }}>Right half (cols 7-12)</div>

        {/* Thirds */}
        <div style={{ gridColumn: 'span 4' }}>Col 1</div>
        <div style={{ gridColumn: 'span 4' }}>Col 2</div>
        <div style={{ gridColumn: 'span 4' }}>Col 3</div>
      </div>
    </section>
  )
}
```

### Responsive Grid

```tsx
// Grid adjusts on mobile

export function ResponsiveGrid() {
  return (
    <section className="light">
      <div className="wrap">
        {/* On desktop: side by side */}
        {/* On mobile: full width stacked */}
        <div className="stat">
          {/* Automatically adjusts via CSS media query */}
        </div>
      </div>
    </section>
  )
}
```

---

## 🎬 Animation Patterns

### Scroll-Triggered Fade

```tsx
export function ScrollFade() {
  const ref = useReveal()

  return (
    <div ref={ref}>
      <h1 className="rv">Fades in</h1>
      <p className="rv" style={{ transitionDelay: '40ms' }}>
        Fades in with delay
      </p>
    </div>
  )
}
```

**CSS does the work:**
```css
.rv {
  opacity: 0;
  transform: translateY(8px);
  transition: opacity .2s, transform .2s;
}

.rv.in {
  opacity: 1;
  transform: none;
}
```

### Staggered Animation

```tsx
// Use CSS variable for delay

export function StaggeredList() {
  return (
    <ul>
      {[1, 2, 3, 4, 5].map((item, index) => (
        <li
          key={item}
          className="rv"
          style={{
            '--row-delay': `${index * 50}ms`,
          } as React.CSSProperties}
        >
          Item {item}
        </li>
      ))}
    </ul>
  )
}
```

---

## 🔄 Shared Components

### Layout (Shared by both devs)

```tsx
// src/components/shared/Layout.tsx

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky-header">
        {/* Navigation */}
      </header>
      <main>{children}</main>
      <footer className="dark">
        {/* Footer content */}
      </footer>
    </>
  )
}
```

### Section Container

```tsx
// src/components/shared/Section.tsx

interface SectionProps {
  variant: 'dark' | 'light'
  title?: string
  children: React.ReactNode
}

export function Section({ variant, title, children }: SectionProps) {
  return (
    <section className={variant}>
      <div className="wrap">
        {title && <h2 className="rv">{title}</h2>}
        {children}
      </div>
    </section>
  )
}
```

**Usage:**
```tsx
<Section variant="dark" title="Our Services">
  <p className="c-body">Service description</p>
</Section>
```

---

## 🧩 Component Composition

### Parent → Child Props Flow

```tsx
// Parent: HomePage.tsx
export function HomePage() {
  return (
    <Section variant="dark" title="Welcome">
      <HeroCard
        title="Big Title"
        description="Small description"
        onAction={() => console.log('Clicked')}
      />
    </Section>
  )
}

// Child: HeroCard.tsx
interface HeroCardProps {
  title: string
  description?: string
  onAction?: () => void
}

export function HeroCard({
  title,
  description,
  onAction,
}: HeroCardProps) {
  return (
    <div className="row rv" onClick={onAction}>
      <h3 className="n">{title}</h3>
      {description && <p className="s">{description}</p>}
    </div>
  )
}
```

---

## 🔗 Barrel Exports

**Organize related components in `index.ts`:**

```tsx
// src/components/black/index.ts

export { Hero } from './Hero'
export { Card } from './Card'
export { Footer } from './Footer'

// Usage in BlackPart.tsx:
import { Hero, Card, Footer } from './black'
```

---

## ✅ Component Checklist

Before creating a component:

- [ ] Has TypeScript interface for props
- [ ] Props documented with JSDoc comments
- [ ] Accepts `children` if needed
- [ ] Responsive (works on mobile)
- [ ] Dark/Light variant compatible
- [ ] Animations use `.rv` class
- [ ] No hardcoded colors (use CSS variables)
- [ ] Exported from barrel file

---

## 📚 Examples

### Example 1: Stats Component

```tsx
interface StatsProps {
  number: string
  label: string
}

export function Stats({ number, label }: StatsProps) {
  return (
    <div className="stat rv">
      <div className="big">{number}</div>
      <p className="mono">{label}</p>
    </div>
  )
}
```

### Example 2: Interactive List

```tsx
interface ListItem {
  id: string
  title: string
  description: string
}

interface InteractiveListProps {
  items: ListItem[]
  onSelect?: (id: string) => void
}

export function InteractiveList({
  items,
  onSelect,
}: InteractiveListProps) {
  return (
    <div>
      {items.map((item, index) => (
        <div
          key={item.id}
          className="row rv"
          onClick={() => onSelect?.(item.id)}
          style={{
            '--row-delay': `${index * 40}ms`,
          } as React.CSSProperties}
        >
          <h3 className="n">{item.title}</h3>
          <p className="s">{item.description}</p>
        </div>
      ))}
    </div>
  )
}
```

### Example 3: Form Component

```tsx
interface FormData {
  name: string
  email: string
  message: string
}

export function ContactForm() {
  const [data, setData] = React.useState<FormData>({
    name: '',
    email: '',
    message: '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Form submitted:', data)
  }

  return (
    <form onSubmit={handleSubmit} className="contact-form">
      <label>
        <span className="mono">Name</span>
        <input
          type="text"
          value={data.name}
          onChange={(e) => setData({ ...data, name: e.target.value })}
        />
      </label>
      <label>
        <span className="mono">Email</span>
        <input
          type="email"
          value={data.email}
          onChange={(e) => setData({ ...data, email: e.target.value })}
        />
      </label>
      <label className="full">
        <span className="mono">Message</span>
        <textarea
          value={data.message}
          onChange={(e) => setData({ ...data, message: e.target.value })}
        />
      </label>
      <button type="submit" className="btn">
        Send
      </button>
    </form>
  )
}
```

---

## 🎓 Next Steps

1. **Choose your component** to build (Hero, Card, Form, etc.)
2. **Use templates above** as starting point
3. **Follow naming conventions** (PascalCase)
4. **Add JSDoc comments** for props
5. **Test responsive design** on mobile
6. **Export from barrel file** for easy importing

**Happy coding!** 🚀
