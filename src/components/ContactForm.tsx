import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { ContactFormManager } from '../utils/hashMapExamples'
import '../styles/ContactForm.css'

// Initialize Supabase client
declare global {
  interface ImportMetaEnv {
    VITE_SUPABASE_URL: string
    VITE_SUPABASE_KEY: string
  }
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string) || ''
const supabaseKey = (import.meta.env.VITE_SUPABASE_KEY as string) || ''

const supabase = createClient(
  supabaseUrl || '',
  supabaseKey || ''
)

// Initialize form manager with HashMap caching & validation
const formManager = new ContactFormManager()

interface FormState {
  name: string
  email: string
  company: string
  phone: string
  message: string
}

interface FormErrors {
  [key: string]: string | undefined
}

export function ContactForm() {
  const [formData, setFormData] = useState<FormState>({
    name: '',
    email: '',
    company: '',
    phone: '',
    message: ''
  })

  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')

  /**
   * Handle input change with real-time validation
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target

    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Real-time validation
    const fieldError = formManager.validateField(name, value)
    if (fieldError.valid) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    } else if (fieldError.error) {
      setErrors(prev => ({
        ...prev,
        [name]: fieldError.error
      }))
    }
  }

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setErrors({})

    try {
      // 1️⃣ Validate using HashMap validator
      const validation = formManager.handleFormSubmit(formData) as any

      if (!validation.success) {
        setErrors(validation.errors || {})
        setLoading(false)
        return
      }

      // 2️⃣ Insert into Supabase
      const { error: supabaseError } = await supabase
        .from('contact_submissions')
        .insert([
          {
            name: formData.name,
            email: formData.email,
            company: formData.company || null,
            phone: formData.phone || null,
            message: formData.message,
            status: 'new'
          }
        ])

      if (supabaseError) {
        console.error('Supabase error:', supabaseError)
        setErrors({
          submit: 'Failed to submit form. Please try again.'
        })
        setLoading(false)
        return
      }

      // 3️⃣ Success!
      setSuccess(true)
      setSuccessMessage('Thank you! We received your message and will get back to you soon.')

      // Clear form
      setFormData({
        name: '',
        email: '',
        company: '',
        phone: '',
        message: ''
      })

      // Reset success message after 5 seconds
      setTimeout(() => {
        setSuccess(false)
        setSuccessMessage('')
      }, 5000)

    } catch (error) {
      console.error('Form submission error:', error)
      setErrors({
        submit: 'An unexpected error occurred. Please try again.'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="contact-form-container">
      <div className="contact-form-wrapper">
        <h2>Get in Touch</h2>
        <p className="contact-form-subtitle">
          Have a question or interested in our services? We'd love to hear from you.
        </p>

        {success && (
          <div className="form-success-message">
            <span className="success-icon">✅</span>
            {successMessage}
          </div>
        )}

        {errors.submit && (
          <div className="form-error-message">
            <span className="error-icon">❌</span>
            {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="contact-form">
          {/* Name Field */}
          <div className="form-group">
            <label htmlFor="name">Name *</label>
            <input
              id="name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Your name"
              className={errors.name ? 'input-error' : ''}
              required
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          {/* Email Field */}
          <div className="form-group">
            <label htmlFor="email">Email *</label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="your@email.com"
              className={errors.email ? 'input-error' : ''}
              required
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          {/* Company Field */}
          <div className="form-group">
            <label htmlFor="company">Company</label>
            <input
              id="company"
              type="text"
              name="company"
              value={formData.company}
              onChange={handleChange}
              placeholder="Your company (optional)"
              className={errors.company ? 'input-error' : ''}
            />
            {errors.company && <span className="field-error">{errors.company}</span>}
          </div>

          {/* Phone Field */}
          <div className="form-group">
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+1 (555) 000-0000"
              className={errors.phone ? 'input-error' : ''}
            />
            {errors.phone && <span className="field-error">{errors.phone}</span>}
          </div>

          {/* Message Field */}
          <div className="form-group">
            <label htmlFor="message">Message *</label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us about your inquiry..."
              rows={5}
              className={errors.message ? 'input-error' : ''}
              required
            />
            {errors.message && <span className="field-error">{errors.message}</span>}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="submit-button"
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Sending...
              </>
            ) : (
              'Send Message'
            )}
          </button>
        </form>

        <p className="form-note">
          We typically respond within 24 hours. Thank you for reaching out!
        </p>
      </div>
    </div>
  )
}

export default ContactForm
