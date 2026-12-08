# 🚀 START HERE — Developer Guide for Collaboration

Welcome! This project has been completely refactored for **easy collaboration between two developers**.

---

## 📌 What Was Done

### ✅ Converted from minified esbuild to readable Vite setup
- **Before:** `app.source.tsx` (minified, 15KB compressed)
- **After:** `src/App.tsx` (readable, 500+ lines with comments)
- **Benefit:** Easy to understand, debug, and extend

### ✅ Created clear separation for two developers
- **Developer 1:** Works on `src/components/BlackPart.tsx` and `src/components/black/`
- **Developer 2:** Works on `src/components/WhitePart.tsx` and `src/components/white/`
- **Benefit:** No merge conflicts, independent development

### ✅ Added comprehensive documentation
- `README.md` — Project overview
- `DEVELOPER.md` — Detailed setup & Git workflow
- `ARCHITECTURE.md` — Technical design decisions
- `COMPONENTS.md` — Component patterns & examples
- `QUICKSTART.md` — 5-minute quick start

### ✅ Created automated setup script
- `./setup.sh` — One-command setup for new developers
- Checks Node.js, npm, git
- Installs dependencies
- Configures Git
- Creates your branch automatically

### ✅ Enhanced code readability
- Detailed JSDoc comments throughout
- Clear component structure
- Easy-to-follow patterns
- Styled inline components for reference

---

## 🎯 For Developer 1 (Black Part)

### Your Files
```
src/components/
├─ BlackPart.tsx           ← Your main file (edit this)
└─ black/                  ← Your components folder
   ├─ Hero.tsx             (create these)
   ├─ Card.tsx
   └─ index.ts
```

### Your Branch
```bash
git checkout dev1-black-part
# or created automatically by setup.sh
```

### Your Workflow
1. Create components in `src/components/black/`
2. Import and render them in `BlackPart.tsx`
3. Use CSS classes from `src/index.css`
4. Test with `npm run dev`
5. Commit: `git commit -m "feat: Add component"`
6. Push: `git push origin dev1-black-part`

---

## 🎯 For Developer 2 (White Part)

### Your Files
```
src/components/
├─ WhitePart.tsx           ← Your main file (edit this)
└─ white/                  ← Your components folder
   ├─ Sidebar.tsx          (create these)
   ├─ Form.tsx
   └─ index.ts
```

### Your Branch
```bash
git checkout dev2-white-part
# or created automatically by setup.sh
```

### Your Workflow
1. Create components in `src/components/white/`
2. Import and render them in `WhitePart.tsx`
3. Use CSS classes from `src/index.css`
4. Test with `npm run dev`
5. Commit: `git commit -m "feat: Add component"`
6. Push: `git push origin dev2-white-part`

---

## 🏃 Quick Start (5 Minutes)

### First Time Only
```bash
# Navigate to project
cd /Users/hemantdaruricloud.com/Desktop/site_2

# Run setup (interactive)
./setup.sh
# → Installs deps, configures git, creates your branch
```

### Every Time You Code
```bash
# Start dev server
npm run dev
# → Opens http://localhost:5174 automatically

# Edit your component files
# → Browser reloads automatically (hot module replacement)

# Commit when done
git add src/components/
git commit -m "feat: Add your component"
git push origin dev1-black-part   # or dev2-white-part
```

---

## 📚 Documentation Map

**Choose your starting point:**

| You want to... | Read this |
|---|---|
| Understand the project | `README.md` |
| Get coding in 5 minutes | `QUICKSTART.md` |
| Detailed setup & Git | `DEVELOPER.md` |
| Learn component patterns | `COMPONENTS.md` |
| Understand architecture | `ARCHITECTURE.md` |
| See code examples | `src/App.tsx` (has inline comments) |

---

## 🛠️ Project Structure

```
site_2/
├─ src/
│  ├─ App.tsx                        ← Main router (read-only structure)
│  ├─ main.tsx                       ← React entry
│  ├─ index.css                      ← Global styles & animations
│  └─ components/
│     ├─ BlackPart.tsx               ← Dev 1: Edit this
│     ├─ WhitePart.tsx               ← Dev 2: Edit this
│     ├─ black/                      ← Dev 1: Create here
│     │  ├─ Hero.tsx
│     │  ├─ Card.tsx
│     │  └─ index.ts
│     ├─ white/                      ← Dev 2: Create here
│     │  ├─ Sidebar.tsx
│     │  ├─ Form.tsx
│     │  └─ index.ts
│     └─ shared/                     ← Both can use
│        ├─ Layout.tsx
│        └─ Navigation.tsx
│
├─ assets/
│  ├─ hero-bg.mp4                    ← Videos
│  ├─ fonts/                         ← Custom fonts
│  └─ ...
│
├─ index.html                        ← Don't edit
├─ vite.config.ts                    ← Don't edit
├─ tsconfig.json                     ← Don't edit
├─ package.json                      ← Don't edit
│
├─ START_HERE.md                     ← This file
├─ README.md                         ← Project overview
├─ QUICKSTART.md                     ← 5-min quick start
├─ DEVELOPER.md                      ← Detailed guide
├─ ARCHITECTURE.md                   ← Technical design
├─ COMPONENTS.md                     ← Component patterns
└─ setup.sh                          ← One-command setup
```

---

## 💡 Key Points

### ✅ DO
- Create components in your folder (`black/` or `white/`)
- Import and render them in your main file (`BlackPart.tsx` or `WhitePart.tsx`)
- Use CSS classes: `.dark`, `.light`, `.btn`, `.rv`, `.mono`, etc.
- Add JSDoc comments for props
- Use TypeScript interfaces
- Test on mobile: Press F12 → mobile icon
- Push to your own branch regularly

### ❌ DON'T
- Edit `src/App.tsx` root structure
- Edit `vite.config.ts`, `tsconfig.json`, `package.json`
- Use `any` type in TypeScript
- Hardcode colors (use CSS variables)
- Leave `console.log` in production code

---

## 🔄 Git Workflow

### Daily Development
```bash
# Start
git checkout dev1-black-part  # or dev2-white-part

# Make changes
npm run dev
# ... code ...

# Commit
git add src/components/
git commit -m "feat: Add component"

# Push
git push origin dev1-black-part  # or dev2-white-part
```

### Merge (Team Lead Only)
```bash
# When both developers are done
git checkout main
git merge dev1-black-part
git merge dev2-white-part
git push origin main
```

---

## 🚀 Available Commands

```bash
npm run dev              # Start dev server with hot reload
npm run build            # Create production build
npm run preview          # Preview production build
npx tsc --noEmit         # Check TypeScript errors
```

---

## 🎓 Component Pattern

Every component should follow this pattern:

```tsx
// 1. JSDoc comment describing the component
/**
 * Hero - Main hero section
 * 
 * @component
 * @example
 * ```tsx
 * <Hero title="Welcome" subtitle="Get started today" />
 * ```
 */

// 2. Interface for props
interface HeroProps {
  /** Main title text */
  title: string
  /** Optional subtitle */
  subtitle?: string
  /** Callback when CTA clicked */
  onAction?: () => void
}

// 3. Function component with clear logic
export function Hero({
  title,
  subtitle,
  onAction,
}: HeroProps): JSX.Element {
  return (
    <section className="dark" style={{ padding: '96px 0' }}>
      <div className="wrap">
        <h1 className="rv">{title}</h1>
        {subtitle && <p className="c-body rv">{subtitle}</p>}
        {onAction && (
          <button className="btn" onClick={onAction}>
            Get Started
          </button>
        )}
      </div>
    </section>
  )
}

// 4. Export for easy importing
export default Hero
```

---

## 📞 Troubleshooting

### "npm: command not found"
Install Node.js from https://nodejs.org

### "Port 5174 already in use"
```bash
npm run dev -- --port 3000
```

### "Module not found" error
Check import paths. Example:
```tsx
// ✓ Correct
import { Hero } from './black/Hero'

// ✗ Wrong
import { Hero } from './Hero'
```

### "TypeScript error: Type is not assignable"
Make sure your props match the interface:
```tsx
interface Props {
  onClick: () => void
}

// ✓ Must pass onClick
<YourComponent onClick={handleClick} />

// ✗ Missing onClick
<YourComponent />
```

---

## 🎯 Ready to Start?

### For Developer 1 (Black Part):
```bash
./setup.sh
# → Choose option 1
# → Follow prompts
# → Start developing!
```

### For Developer 2 (White Part):
```bash
./setup.sh
# → Choose option 2
# → Follow prompts
# → Start developing!
```

Then read **[QUICKSTART.md](./QUICKSTART.md)** for the next steps.

---

## 📚 Documentation Index

| Document | For | Purpose |
|---|---|---|
| This file | Everyone | Overview and getting started |
| `README.md` | Everyone | Project info and features |
| `QUICKSTART.md` | New developers | 5-minute quick start |
| `DEVELOPER.md` | Developers | Detailed setup and Git workflow |
| `ARCHITECTURE.md` | Technical leads | Technical design and decisions |
| `COMPONENTS.md` | Developers | Component patterns and API |

---

## ✅ Final Checklist

Before sharing with Developer 2:

- ✅ Run `./setup.sh`
- ✅ Run `npm run dev`
- ✅ See app open in browser
- ✅ Read `QUICKSTART.md`
- ✅ Create first component
- ✅ See hot reload work
- ✅ Commit and push
- ✅ Share this with Developer 2!

---

**You're all set!** 🎉

Questions? Check the documentation files or comments in the code.

Happy coding! 🚀
