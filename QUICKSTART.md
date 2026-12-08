# Quick Start — Get Coding in 5 Minutes

## For New Developer (Either Dev 1 or Dev 2)

### Step 1: Run Setup (Automatic)
```bash
cd /Users/hemantdaruricloud.com/Desktop/site_2
./setup.sh
```

This will:
- ✅ Check Node.js/npm
- ✅ Install dependencies
- ✅ Configure Git
- ✅ Create your branch (dev1-black or dev2-white)
- ✅ Create component directories

### Step 2: Start Development Server
```bash
npm run dev
```

Browser opens automatically to **http://localhost:5174**

### Step 3: Create Your First Component

#### If you're Developer 1 (Black Part):
```bash
# Create component file
touch src/components/black/Hero.tsx

# Edit it
cat > src/components/black/Hero.tsx << 'EOF'
import React from 'react'

export function Hero() {
  return (
    <section className="dark" style={{ padding: '96px 0' }}>
      <div className="wrap">
        <h1 className="rv">Your Black Component</h1>
      </div>
    </section>
  )
}
EOF

# Then edit src/components/BlackPart.tsx:
# - Delete the placeholder content
# - Import your Hero: import { Hero } from './black/Hero'
# - Add it to JSX: <Hero />
```

#### If you're Developer 2 (White Part):
```bash
# Create component file
touch src/components/white/Sidebar.tsx

# Edit it
cat > src/components/white/Sidebar.tsx << 'EOF'
import React from 'react'

export function Sidebar() {
  return (
    <aside className="light" style={{ padding: '24px' }}>
      <h2>Your White Component</h2>
    </aside>
  )
}
EOF

# Then edit src/components/WhitePart.tsx:
# - Delete the placeholder content
# - Import your Sidebar: import { Sidebar } from './white/Sidebar'
# - Add it to JSX: <Sidebar />
```

### Step 4: See Changes Instantly

The browser auto-reloads! No need to refresh.

### Step 5: Commit Your Work
```bash
# Stage files
git add src/components/

# Commit with message
git commit -m "feat: Add Hero component"

# Push to your branch
git push origin dev1-black-part   # or dev2-white-part
```

---

## Available Commands

```bash
npm run dev          # Start dev server (auto-opens in browser)
npm run build        # Create production build
npm run preview      # Preview production build
npx tsc --noEmit    # Check TypeScript errors
```

---

## Project Structure

```
Your Workspace:
├─ src/components/
│  ├─ BlackPart.tsx       (Dev 1's main file)
│  ├─ WhitePart.tsx       (Dev 2's main file)
│  ├─ black/              (Dev 1's components)
│  │  ├─ Hero.tsx
│  │  ├─ Card.tsx
│  │  └─ index.ts
│  └─ white/              (Dev 2's components)
│     ├─ Sidebar.tsx
│     ├─ Form.tsx
│     └─ index.ts
└─ src/
   ├─ App.tsx             (Main router - don't edit structure)
   ├─ main.tsx
   └─ index.css           (Global styles)
```

---

## Styling Your Component

### Use CSS Classes (Easiest)

```tsx
<section className="dark">
  <h1 className="rv">Title (reveals on scroll)</h1>
  <p className="c-body rv">Body text</p>
  <button className="btn">Click me</button>
</section>
```

**Available classes:**
- `.dark` / `.light` — Background variants
- `.mono` — Monospace text
- `.btn` — Button styling
- `.rv` — Fade in animation
- `.c-body` — Body text styling
- `.wrap` — Container

### Or Use Inline Styles

```tsx
<div style={{
  padding: '24px',
  backgroundColor: '#000',
  color: '#fff',
}}>
  Custom styled content
</div>
```

---

## Component Template

Copy and paste this for new components:

```tsx
import React, { ReactNode } from 'react'

interface YourComponentProps {
  /** Component title */
  title?: string
  /** Child content */
  children?: ReactNode
}

export function YourComponent({
  title = 'Default',
  children,
}: YourComponentProps) {
  return (
    <div className="row rv">
      {title && <h3 className="n">{title}</h3>}
      {children}
    </div>
  )
}
```

---

## Testing

### Mobile View
Press `F12` → Click mobile icon → Resize browser

### TypeScript Errors
```bash
npx tsc --noEmit
```

### Build Test
```bash
npm run build
```

---

## Troubleshooting

### "Port 5174 already in use"
```bash
npm run dev -- --port 3000
```

### "Module not found" error
```bash
# Check your import paths are correct
# ✓ src/components/black/Hero.tsx
# ✗ src/black/Hero.tsx
```

### Changes not showing
```bash
# Hard refresh: Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (Mac)
# Or restart dev server: npm run dev
```

---

## Need Help?

📖 **Documentation:**
- `README.md` — Project overview
- `DEVELOPER.md` — Detailed setup & Git workflow
- `ARCHITECTURE.md` — Technical design
- `COMPONENTS.md` — Component patterns & examples

👨‍💻 **Code Questions:**
- Check comments in `src/App.tsx`
- Look at existing components for patterns
- See examples in `COMPONENTS.md`

---

## Next Steps

1. ✅ Run `./setup.sh`
2. ✅ Run `npm run dev`
3. ✅ Create first component in `black/` or `white/` folder
4. ✅ Import and render in `BlackPart.tsx` or `WhitePart.tsx`
5. ✅ See changes instantly
6. ✅ Git commit: `git commit -m "feat: Add component"`
7. ✅ Git push: `git push origin your-branch`

---

## Pro Tips

- 💡 Use `className="rv"` for scroll animations
- 💡 Use CSS variables: `var(--red)`, `var(--k)`, `var(--w)`
- 💡 Mobile first: design for phone, then enhance for desktop
- 💡 Check `src/index.css` for all available classes
- 💡 Use TypeScript for type safety
- 💡 Add JSDoc comments for props

---

**You're ready!** 🚀

Run `./setup.sh` and start coding.
