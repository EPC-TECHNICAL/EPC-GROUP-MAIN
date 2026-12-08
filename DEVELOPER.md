# Developer Guide — EPC Group Frontend

Complete guide for developers collaborating on this project.

## 🎯 For Developer 1 (Black Part)

### Your Workspace
```
src/
├─ components/
│  ├─ BlackPart.tsx           ← Main entry for your work
│  └─ black/                  ← Your subcomponents
│     ├─ Hero.tsx
│     ├─ Card.tsx
│     ├─ Navigation.tsx
│     └─ index.ts             ← Export all components
```

### Getting Started

1. **Clone/Navigate:**
   ```bash
   cd /Users/hemantdaruricloud.com/Desktop/site_2
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Start Development Server:**
   ```bash
   npm run dev
   # Opens http://localhost:5174
   ```

4. **Create Your First Component:**
   ```bash
   mkdir -p src/components/black
   touch src/components/black/Hero.tsx
   ```

5. **Edit `src/components/BlackPart.tsx`:**
   ```tsx
   import { Hero } from './black/Hero'
   
   export function BlackPart() {
     return (
       <div className="black-section">
         <Hero title="Welcome to Black Part" />
         {/* Add more components here */}
       </div>
     )
   }
   ```

### Component Structure Template

Create components following this pattern:

```tsx
// src/components/black/YourComponent.tsx

import React, { ReactNode } from 'react'

/**
 * YourComponent - Brief description
 * 
 * @component
 * @example
 * ```tsx
 * <YourComponent variant="dark" onClick={() => console.log('clicked')} />
 * ```
 */
interface YourComponentProps {
  /** Description of prop */
  variant?: 'dark' | 'light'
  /** Callback when clicked */
  onClick?: () => void
  /** Child elements */
  children?: ReactNode
}

export function YourComponent({
  variant = 'dark',
  onClick,
  children,
}: YourComponentProps) {
  return (
    <div className={`component ${variant}`} onClick={onClick}>
      {children || 'Default content'}
    </div>
  )
}

// Export for easy importing
export default YourComponent
```

### Styling Your Components

Use class names from `src/index.css`:

```tsx
// Use existing classes
<div className="dark">
  <h1 className="rv">Title (with reveal animation)</h1>
  <button className="btn">Click me</button>
</div>

// Or inline styles for custom styling
<div style={{
  backgroundColor: '#000',
  padding: '24px',
  borderRadius: '8px'
}}>
  Custom styled content
</div>
```

### Available CSS Classes

- `.dark` — Dark background variant
- `.light` — Light background variant
- `.mono` — Monospace font (uppercased)
- `.btn` — Button styling
- `.rv` — Reveal animation (fade in on scroll)
- `.wrap` — Container with max-width and grid
- `.row` — Grid row with animation
- `.stat` — Stat display (large numbers)

### Testing Your Work

```bash
# Dev server automatically reloads on save
npm run dev

# In browser DevTools (F12):
# - Inspect your component
# - Use React DevTools extension for state debugging
# - Check Console for any errors
```

---

## 🎯 For Developer 2 (White Part)

### Your Workspace
```
src/
├─ components/
│  ├─ WhitePart.tsx           ← Main entry for your work
│  └─ white/                  ← Your subcomponents
│     ├─ Sidebar.tsx
│     ├─ Card.tsx
│     ├─ Form.tsx
│     └─ index.ts             ← Export all components
```

### Getting Started (Same as Developer 1)

1. **Navigate to project:**
   ```bash
   cd /Users/hemantdaruricloud.com/Desktop/site_2
   ```

2. **Install (if not done):**
   ```bash
   npm install
   ```

3. **Start Dev Server:**
   ```bash
   npm run dev
   ```

4. **Create Your Workspace:**
   ```bash
   mkdir -p src/components/white
   touch src/components/white/Sidebar.tsx
   ```

5. **Edit `src/components/WhitePart.tsx`:**
   ```tsx
   import { Sidebar } from './white/Sidebar'
   
   export function WhitePart() {
     return (
       <aside className="white-section">
         <Sidebar />
         {/* Add more components here */}
       </aside>
     )
   }
   ```

### Same Component Patterns Apply
Follow the same **Component Structure Template** as Developer 1.

---

## 🔄 Git Workflow for Collaboration

### Setup (Do Once)

```bash
# Clone/navigate
cd /Users/hemantdaruricloud.com/Desktop/site_2

# Configure git
git config user.name "Your Name"
git config user.email "your@email.com"

# Initialize if not already (should be)
git init
```

### Daily Workflow

**Developer 1 (Black Part):**
```bash
# Create your branch
git checkout -b dev1-black-part

# Make changes, then commit
git add src/components/black/
git commit -m "feat: Add Hero component for black section"

# Push to your branch
git push origin dev1-black-part

# Keep updated with main
git fetch origin
git rebase origin/main
```

**Developer 2 (White Part):**
```bash
# Same pattern, different branch
git checkout -b dev2-white-part

git add src/components/white/
git commit -m "feat: Add Sidebar component for white section"

git push origin dev2-white-part

git fetch origin
git rebase origin/main
```

### Merging Your Work (Team Lead Only)

```bash
# On main branch
git checkout main

# Merge both features
git merge dev1-black-part
git merge dev2-white-part

# Push to main
git push origin main
```

### Commit Message Format

Follow this pattern for clarity:

```
feat:     Add new feature
fix:      Fix a bug
refactor: Restructure code
style:    Format/style changes
docs:     Documentation only
test:     Add/update tests
```

**Examples:**
```bash
git commit -m "feat: Add responsive Hero component"
git commit -m "fix: Correct animation timing on scroll"
git commit -m "refactor: Extract shared utilities to hooks"
```

---

## 🚀 Before Pushing Your Code

### Checklist

- [ ] Code is formatted consistently
- [ ] No console.log statements left behind
- [ ] TypeScript has no errors: `npx tsc --noEmit`
- [ ] Component works in both dark/light modes
- [ ] Responsive on mobile (resize browser to test)
- [ ] Animations respect `prefers-reduced-motion`
- [ ] All props are documented with JSDoc
- [ ] No unused imports

### Quick Checks

```bash
# Check TypeScript
npx tsc --noEmit

# Build test
npm run build

# Should create a 'dist' folder with no errors
```

---

## 📚 Code Style Guidelines

### File Naming
- Components: `PascalCase` → `Hero.tsx`
- Utilities: `camelCase` → `useScroll.ts`
- Styles: `kebab-case` → `card-styles.css`

### Component Naming
```tsx
// ✅ Good
export function HeroSection() { }

// ❌ Avoid
export function hero_section() { }
export const HeroSection = () => { }  // Use function syntax
```

### Props Interface
```tsx
// ✅ Good - Clear, documented
interface HeroProps {
  /** Display title */
  title: string
  /** Optional subtitle */
  subtitle?: string
  /** Callback on action */
  onAction?: () => void
}

// ❌ Avoid
function Hero(props: any) { }  // Don't use 'any'
```

### Comments

```tsx
// ✅ Good - Explains WHY
// Delay animation for staggered effect
const delay = index * 40

// ❌ Avoid - Just describes code
// Set delay variable
const delay = index * 40
```

---

## 🐛 Common Issues & Solutions

### "Port 5174 already in use"
```bash
# Kill the process
kill -9 $(lsof -t -i:5174)

# Or use different port
npm run dev -- --port 3000
```

### "Module not found" error
```bash
# Check import path is correct
# src/components/BlackPart.tsx   ← Correct
# src/BlackPart.tsx              ← Wrong

# Clear cache if still failing
rm -rf node_modules/.vite
npm run dev
```

### "TypeScript error: Type is not assignable"
```bash
# Check that props interface matches usage
// In component
interface Props {
  onClick: () => void
}

// In usage - must pass onClick
<YourComponent onClick={handleClick} />
```

### "Changes not showing up"
```bash
# Hard refresh browser
# Windows/Linux: Ctrl + Shift + R
# Mac: Cmd + Shift + R

# Or clear browser cache and restart dev server
npm run dev
```

---

## 🎓 Learning Resources

### React Patterns
- Hooks: `useState`, `useEffect`, `useRef`
- Component composition
- Props drilling vs Context

### TypeScript
- Interface vs Type
- Generic types
- JSDoc for JS types

### CSS
- CSS Grid (`.wrap` uses it)
- CSS Variables (`:root` in `index.css`)
- CSS Animations (`@keyframes`)

### Vite
- Hot Module Replacement (HMR)
- Asset handling
- Build optimization

---

## 📞 Questions?

1. Check **[COMPONENTS.md](./COMPONENTS.md)** for component API
2. Check **[ARCHITECTURE.md](./ARCHITECTURE.md)** for design decisions
3. Review inline code comments in `src/App.tsx`
4. Check existing components for patterns

---

## ✅ Ready?

1. Run `npm install`
2. Run `npm run dev`
3. Start editing your component file
4. See changes instantly with hot reload
5. Happy coding! 🚀
