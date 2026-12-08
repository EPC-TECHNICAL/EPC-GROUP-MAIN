# Architecture — EPC Group Frontend

Technical design and architectural decisions.

## 🏗️ High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (User)                       │
└────────────────────┬────────────────────────────────────┘
                     │
                     ↓
┌─────────────────────────────────────────────────────────┐
│              React Application (Vite)                   │
│  ┌────────────────────────────────────────────────────┐ │
│  │            App Router (src/App.tsx)                │ │
│  │  ├─ /            → HomePage                        │ │
│  │  ├─ /about       → AboutPage                       │ │
│  │  ├─ /businesses  → BusinessesPage                  │ │
│  │  └─ ...          → Other pages                     │ │
│  └────────────────────────────────────────────────────┘ │
│          │                              │                │
│          ↓                              ↓                │
│  ┌──────────────────┐        ┌──────────────────┐       │
│  │  Black Part      │        │  White Part      │       │
│  │  (Developer 1)   │        │  (Developer 2)   │       │
│  │                  │        │                  │       │
│  │ ├─ Hero          │        │ ├─ Sidebar       │       │
│  │ ├─ Card          │        │ ├─ Form          │       │
│  │ └─ ...           │        │ └─ ...           │       │
│  └──────────────────┘        └──────────────────┘       │
│          │                              │                │
│          └──────────┬───────────────────┘                │
│                     ↓                                    │
│         ┌─────────────────────────┐                     │
│         │   Shared Components     │                     │
│         │  (Both devs can use)    │                     │
│         │  ├─ Layout              │                     │
│         │  ├─ Navigation          │                     │
│         │  └─ Footer              │                     │
│         └─────────────────────────┘                     │
│                     │                                    │
│                     ↓                                    │
│         ┌─────────────────────────┐                     │
│         │    Global Styles        │                     │
│         │  (src/index.css)        │                     │
│         └─────────────────────────┘                     │
└──────────────────────┬──────────────────────────────────┘
                       │
       ┌───────────────┴────────────────┐
       │                                │
       ↓                                ↓
  ┌─────────────┐              ┌─────────────────┐
  │   Assets    │              │  Static Files   │
  │ ├─ fonts    │              │  ├─ index.html  │
  │ ├─ videos   │              │  └─ robots.txt  │
  │ └─ images   │              └─────────────────┘
  └─────────────┘
```

## 🗂️ Directory Structure Explained

### `/src`
**Main application code**

- `App.tsx` — Root component with routing logic
- `main.tsx` — React DOM entry point
- `index.css` — Global styles (CSS Grid, animations, colors)

### `/src/components`
**React components organized by developer**

```
components/
├─ BlackPart.tsx          ← Developer 1's main export
├─ WhitePart.tsx          ← Developer 2's main export
├─ black/                 ← Developer 1's components
│  ├─ Hero.tsx
│  ├─ Card.tsx
│  └─ index.ts            ← Barrel export
├─ white/                 ← Developer 2's components
│  ├─ Sidebar.tsx
│  ├─ Form.tsx
│  └─ index.ts            ← Barrel export
└─ shared/                ← Both devs use these
   ├─ Layout.tsx
   ├─ Navigation.tsx
   └─ Footer.tsx
```

### `/src/pages`
**Full-page components for each route**

```
pages/
├─ HomePage.tsx
├─ AboutPage.tsx
├─ BusinessesPage.tsx
├─ LeadershipPage.tsx
├─ NewsPage.tsx
├─ CareersPage.tsx
└─ ContactPage.tsx
```

### `/src/hooks`
**Custom React hooks**

```
hooks/
├─ useReveal.ts          ← Animation on scroll
├─ useCounter.ts         ← Number animation
└─ useColumnGradient.ts  ← Background motion
```

### `/assets`
**Static files**

```
assets/
├─ fonts/                ← Doto, Geist fonts
├─ hero-bg.mp4           ← Video backgrounds
├─ hero-bg-1.mp4         ← Alternate video
└─ style.css             ← Legacy (now in src/index.css)
```

---

## 🔄 Data Flow

### Component to Component

```
App.tsx (Router)
    ↓
[Determine current page from URL hash]
    ↓
Render appropriate Page component
    ↓
Page imports BlackPart + WhitePart
    ↓
BlackPart/WhitePart render their subcomponents
    ↓
Subcomponents render UI with event handlers
```

### State Management (Current)

**Local component state only:**
```tsx
const [count, setCount] = useState(0)
const [isOpen, setIsOpen] = useState(false)
```

**Later (with backend):**
```
API Response → Context/Store → Components
     ↓
  Zustand or React Context
```

---

## 🎨 Styling Strategy

### Global Styles (`src/index.css`)

**Purpose:** Define colors, fonts, animations, responsive breakpoints

**Key Variables:**
```css
:root {
  --k: #000;              /* Dark color */
  --w: #fff;              /* White/light */
  --hl-k: #2a2a2a;        /* Dark highlight */
  --hl-w: #d6d6d6;        /* Light highlight */
  --red: #e5231b;         /* Accent color */
  --ease: cubic-bezier(); /* Animation timing */
  --g: 24px;              /* Gap/spacing unit */
}
```

### Utility Classes

**Dark/Light Variants:**
```css
.dark { background: var(--k); color: rgba(255,255,255,.6); }
.light { background: var(--w); color: #6b6b6b; }
```

**Animations:**
```css
.rv { opacity: 0; transform: translateY(8px); }
.rv.in { opacity: 1; transform: none; }  /* Active after scroll */
```

**Grid Layout:**
```css
.wrap {
  display: grid;
  grid-template-columns: repeat(12, 1fr);  /* 12-column grid */
  column-gap: var(--g);
}
```

### Component-Specific Styles

**Use inline styles for unique styling:**
```tsx
<section style={{
  paddingTop: 120,
  minHeight: '100dvh',
  position: 'relative'
}}>
  {/* Component content */}
</section>
```

**Or CSS classes for reusable patterns:**
```tsx
<div className="row rv">  {/* row + reveal animation */}
  Content
</div>
```

---

## 🎬 Animation Strategy

### Scroll-Triggered Animations

**How it works:**
1. Element has `.rv` class (reveal)
2. `useReveal` hook observes intersections
3. When visible, adds `.in` class
4. CSS transition triggers

```tsx
const useReveal = () => {
  // Observe .rv elements
  // Add .in when in view
  // CSS does the animation
}
```

**Result:**
```css
.rv { opacity: 0; transform: translateY(8px); }
.rv.in { opacity: 1; transform: none; }
```

### Performance Optimizations

- **Intersection Observer** — Only animate what's visible
- **requestAnimationFrame** — Smooth 60fps animations
- **CSS transitions** — GPU-accelerated
- **prefers-reduced-motion** — Respect accessibility settings

---

## 🛣️ Routing

### Client-Side Routing

**Using hash-based routes** (no backend needed):

```tsx
const ROUTES: Record<string, [string, () => React.ReactElement]> = {
  '/': ['Home', HomePage],
  '/about': ['About', AboutPage],
  '/businesses': ['Businesses', BusinessesPage],
  // ... more routes
}

// URL: http://localhost:5174/#/about
// App renders: AboutPage component
```

### Navigation

```tsx
// Link to route
<a href="#/about">About</a>

// Programmatic navigation
window.location.hash = '#/businesses'
```

---

## 📱 Responsive Design

### Breakpoints

```css
@media (max-width: 1000px) {
  /* Tablet and below */
}

@media (max-width: 800px) {
  /* Mobile phones */
  /* Adjust grid, spacing, font sizes */
}
```

### Mobile-First Approach

1. Design for mobile first
2. Add complexity for larger screens
3. Test on real devices

```tsx
// Responsive styles
<div style={{
  fontSize: 'clamp(16px, 4vw, 32px)',  // Responsive font
  padding: 'var(--g)'                   // Uses --g variable
}}>
  Responsive content
</div>
```

---

## 🚀 Build & Performance

### Vite Build Process

```
Source (src/)
    ↓
TypeScript Compilation
    ↓
React JSX Transform
    ↓
Bundling (Rollup)
    ↓
Minification
    ↓
dist/ (Production-ready)
```

### Output

```bash
npm run build

# Creates:
# dist/index.html          ← Main entry
# dist/assets/main.*.js    ← Bundled code (minified)
# dist/assets/style.*.css  ← Bundled styles (minified)
```

### Performance Tips

1. **Lazy load images** → `loading="lazy"`
2. **Code splitting** → Separate components
3. **Tree shaking** → Unused code removed automatically
4. **Asset optimization** → Vite handles this

---

## 🔐 Future: Backend Integration

### When Adding Auth + API

```
React App
    ↓
API Calls (fetch/axios)
    ↓
Backend (Node.js/Python/etc)
    ↓
Database (Postgres/MongoDB/etc)
    ↓
Hive/Hadoop (Big data layer)
```

### State Management Flow

```
User Action
    ↓
API Call to backend
    ↓
Response → Zustand Store / Context
    ↓
Components consume state
    ↓
UI updates
```

---

## 🎯 Development vs Production

### Development (`npm run dev`)
- Hot Module Replacement (HMR) enabled
- Source maps for debugging
- No minification
- Instant feedback

### Production (`npm run build`)
- Minified code
- Tree-shaken (unused code removed)
- Optimized images/assets
- Ready to deploy

---

## 📋 Summary Table

| Aspect | Current | Future |
|--------|---------|--------|
| **Routing** | Hash-based client-side | Hash or URL-based |
| **State** | Local component state | Zustand/Context store |
| **Data** | Static data in JS | API calls to backend |
| **Auth** | None | JWT tokens |
| **Database** | None | Postgres/MongoDB → Hive |
| **API** | None | REST or GraphQL |

---

## 🤔 Key Decisions

1. **Why Vite over Create React App?**
   - Faster dev server
   - Instant HMR
   - Better for large projects
   - Cleaner build output

2. **Why TypeScript?**
   - Catch errors before runtime
   - Better IDE support
   - Self-documenting code

3. **Why CSS-in-JS with utility classes?**
   - Easy to understand
   - No build step needed
   - Consistent with existing styles
   - Easy for new developers

4. **Why hash routing?**
   - No backend server needed initially
   - Easy for static hosting (Netlify, Vercel)
   - Can migrate to URL routing later

---

**Next Steps:** See [DEVELOPER.md](./DEVELOPER.md) for setup and [COMPONENTS.md](./COMPONENTS.md) for component patterns.
