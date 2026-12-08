/**
 * BlackPart Component
 *
 * Developer 1's Design System & Components
 *
 * This is the main container for all black-themed components and UI elements.
 * Organize your subcomponents in src/components/black/ directory.
 *
 * @component
 * @example
 * ```tsx
 * <BlackPart />
 * ```
 *
 * Directory structure:
 * src/components/black/
 * ├─ Hero.tsx           (hero section with animation)
 * ├─ Card.tsx           (reusable card component)
 * ├─ Navigation.tsx     (navigation bar)
 * └─ index.ts           (barrel export for easy importing)
 */

import React from 'react'

// ============================================================================
// INSTRUCTIONS FOR DEVELOPER 1 (BLACK PART)
// ============================================================================
//
// 1. Create your components in src/components/black/ directory
// 2. Import them here in BlackPart.tsx
// 3. Render them in the JSX below
// 4. Use CSS classes from src/index.css for consistent styling
// 5. Add comments like this to explain component purpose
// 6. Test on mobile and desktop
// 7. Push to your branch: git push origin dev1-black-part
//
// ============================================================================

export function BlackPart(): JSX.Element {
  return (
    <div className="black-part-container">
      {/*
        ═════════════════════════════════════════════════════════════════
        YOUR COMPONENTS GO HERE
        ═════════════════════════════════════════════════════════════════

        Replace this section with your actual components.

        Example:

        import { Hero } from './black/Hero'
        import { Card } from './black/Card'

        return (
          <>
            <Hero title="Welcome" subtitle="Your subtitle here" />
            <section className="dark">
              <div className="wrap">
                <h2>Your Section</h2>
                <Card title="Component 1" />
                <Card title="Component 2" />
              </div>
            </section>
          </>
        )
      */}

      <section className="dark" style={{ padding: '96px 0', minHeight: '100vh' }}>
        <div className="wrap">
          <div style={{ gridColumn: '1/-1', textAlign: 'center' }}>
            <p className="mono" style={{ marginBottom: '24px' }}>
              <span className="dot" />
              Developer 1 — Black Part
            </p>
            <h1 className="rv">Create Your Components Here</h1>
            <p
              className="c-body rv"
              style={{
                gridColumn: '7/12',
                marginTop: '48px',
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              This is a placeholder for the black design system. Replace it with your own
              components. Check DEVELOPER.md for detailed instructions.
            </p>

            <div
              className="c-body rv"
              style={{
                gridColumn: '1/-1',
                marginTop: '48px',
                display: 'flex',
                justifyContent: 'center',
                gap: '16px',
              }}
            >
              <a href="#/about" className="btn">
                <span className="dot" style={{ margin: 0 }} />
                See Other Pages
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="btn">
                <span className="dot" style={{ margin: 0 }} />
                View Docs
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Additional sections for your components */}
      {/* Add more of your black-themed sections below */}
    </div>
  )
}

export default BlackPart
