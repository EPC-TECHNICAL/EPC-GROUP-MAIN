/**
 * WhitePart Component
 *
 * Developer 2's Design System & Components
 *
 * This is the main container for all white-themed components and UI elements.
 * Organize your subcomponents in src/components/white/ directory.
 *
 * @component
 * @example
 * ```tsx
 * <WhitePart />
 * ```
 *
 * Directory structure:
 * src/components/white/
 * ├─ Sidebar.tsx        (sidebar navigation)
 * ├─ Form.tsx           (contact or data entry form)
 * ├─ Card.tsx           (reusable card component)
 * └─ index.ts           (barrel export for easy importing)
 */

import React from 'react'

// ============================================================================
// INSTRUCTIONS FOR DEVELOPER 2 (WHITE PART)
// ============================================================================
//
// 1. Create your components in src/components/white/ directory
// 2. Import them here in WhitePart.tsx
// 3. Render them in the JSX below
// 4. Use CSS classes from src/index.css for consistent styling
// 5. Add comments like this to explain component purpose
// 6. Test on mobile and desktop
// 7. Push to your branch: git push origin dev2-white-part
//
// ============================================================================

export function WhitePart(): JSX.Element {
  return (
    <div className="white-part-container">
      {/*
        ═════════════════════════════════════════════════════════════════
        YOUR COMPONENTS GO HERE
        ═════════════════════════════════════════════════════════════════

        Replace this section with your actual components.

        Example:

        import { Sidebar } from './white/Sidebar'
        import { Form } from './white/Form'

        return (
          <>
            <Sidebar />
            <section className="light">
              <div className="wrap">
                <h2>Your Section</h2>
                <Form title="Get Started" />
              </div>
            </section>
          </>
        )
      */}

      <section className="light" style={{ padding: '96px 0', minHeight: '100vh' }}>
        <div className="wrap">
          <div style={{ gridColumn: '1/-1', textAlign: 'center' }}>
            <p className="mono" style={{ marginBottom: '24px', color: '#6b6b6b' }}>
              <span className="dot" />
              Developer 2 — White Part
            </p>
            <h1 className="rv" style={{ color: '#000' }}>
              Build Your UI Here
            </h1>
            <p
              className="c-body rv"
              style={{
                gridColumn: '7/12',
                marginTop: '48px',
                marginLeft: 'auto',
                marginRight: 'auto',
                color: '#6b6b6b',
              }}
            >
              This is a placeholder for the white design system. Replace it with your own
              components. Check DEVELOPER.md for detailed instructions and best practices.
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
              <a href="#/contact" className="btn">
                <span className="dot" style={{ margin: 0 }} />
                Get Started
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="btn">
                <span className="dot" style={{ margin: 0 }} />
                Learn More
              </a>
            </div>
          </div>

          {/* Quick reference for styling */}
          <div
            style={{
              gridColumn: '1/-1',
              marginTop: '96px',
              paddingTop: '48px',
              borderTop: '1px solid #d6d6d6',
            }}
          >
            <h3 style={{ color: '#000', marginBottom: '24px' }}>Quick Reference</h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '24px',
              }}
            >
              <div style={{ padding: '16px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                <p className="mono" style={{ marginBottom: '8px', color: '#000' }}>
                  Component Tips
                </p>
                <ul style={{ fontSize: '14px', lineHeight: '1.6', color: '#6b6b6b' }}>
                  <li>Use TypeScript interfaces for props</li>
                  <li>Add JSDoc comments</li>
                  <li>Import from barrel exports</li>
                  <li>Keep components focused</li>
                </ul>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                <p className="mono" style={{ marginBottom: '8px', color: '#000' }}>
                  File Structure
                </p>
                <ul style={{ fontSize: '14px', lineHeight: '1.6', color: '#6b6b6b' }}>
                  <li>src/components/white/</li>
                  <li>├─ YourComponent.tsx</li>
                  <li>├─ AnotherComponent.tsx</li>
                  <li>└─ index.ts</li>
                </ul>
              </div>
              <div style={{ padding: '16px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                <p className="mono" style={{ marginBottom: '8px', color: '#000' }}>
                  Next Steps
                </p>
                <ul style={{ fontSize: '14px', lineHeight: '1.6', color: '#6b6b6b' }}>
                  <li>Read DEVELOPER.md</li>
                  <li>Read COMPONENTS.md</li>
                  <li>Create your first component</li>
                  <li>Test and iterate</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Additional sections for your components */}
      {/* Add more of your white-themed sections below */}
    </div>
  )
}

export default WhitePart
