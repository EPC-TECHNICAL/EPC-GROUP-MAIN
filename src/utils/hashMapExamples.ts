/**
 * HashMap Usage Examples - Contact Form Integration
 */

import { HashMap, SubmissionCache, ValidationRules } from './HashMap'

// ============================================================================
// Example 1: Submission Cache (In-memory storage before Supabase sync)
// ============================================================================

export function setupSubmissionCache() {
  const cache = new SubmissionCache(1000) // Max 1000 submissions

  return {
    cache,

    // Add a submission
    addSubmission: (name: string, email: string, message: string, company?: string) => {
      cache.add(email, {
        name,
        email,
        company,
        message,
        timestamp: new Date()
      })
    },

    // Get submission by email
    getSubmission: (email: string) => {
      return cache.get(email)
    },

    // Check if email already submitted
    isDuplicate: (email: string) => {
      return cache.exists(email)
    },

    // Get recent submissions (last 24 hours)
    getRecent: () => {
      return cache.getRecent(24)
    },

    // Sync to Supabase and clear cache
    syncToSupabase: async () => {
      const submissions = cache.getAll()
      // Insert to Supabase here
      console.log(`Syncing ${submissions.length} submissions to Supabase`)
      cache.clear()
    },

    // Get total submissions
    totalCount: () => cache.size()
  }
}

// ============================================================================
// Example 2: Form Validation Rules
// ============================================================================

export function setupContactFormValidation() {
  const validator = new ValidationRules()

  // Define rules for contact form fields (matches App.tsx ContactPage)
  validator
    .setRule('name', {
      required: true,
      minLength: 2,
      maxLength: 150,
      pattern: /^[a-zA-Z\s'-]+$/
    })
    .setRule('email', {
      required: true,
      type: 'email'
    })
    .setRule('company', {
      required: false,
      maxLength: 150
    })
    .setRule('phone', {
      required: false,
      type: 'phone'
    })
    .setRule('message', {
      required: true,
      minLength: 20,
      maxLength: 5000,
      custom: (value) => {
        // Check for spam patterns
        const spamWords = ['viagra', 'casino', 'lottery', 'bitcoin', 'crypto']
        const hasSpam = spamWords.some(word =>
          String(value).toLowerCase().includes(word)
        )
        return !hasSpam || 'Message contains spam/prohibited content'
      }
    })
    .setRule('bot-field', {
      required: false,
      custom: (value) => {
        // Honeypot field - should be empty
        return !value || 'Bot detection triggered'
      }
    })

  return validator
}

// ============================================================================
// Example 3: Generic HashMap Usage Patterns
// ============================================================================

export function hashMapPatterns() {
  // Create a simple HashMap
  const userMap = new HashMap<number, string>()

  // Set values
  userMap.set(1, 'Alice')
  userMap.set(2, 'Bob')
  userMap.set(3, 'Charlie')

  // Get value
  const name = userMap.get(2) // 'Bob'

  // Check existence
  const exists = userMap.has(1) // true

  // Get all keys
  const keys = userMap.keys() // [1, 2, 3]

  // Get all values
  const values = userMap.values() // ['Alice', 'Bob', 'Charlie']

  // Iterate
  userMap.forEach((value, key) => {
    console.log(`${key}: ${value}`)
  })

  // Map to new structure
  const uppercase = userMap.mapValues(name => name.toUpperCase())
  // ['ALICE', 'BOB', 'CHARLIE']

  // Filter
  const filtered = userMap.filter((value) => value.startsWith('A'))
  // Returns HashMap with only 'Alice'

  // Size
  const size = userMap.size() // 3

  // Clear all
  userMap.clear() // HashMap is now empty

  return { userMap, name, exists, keys, values, uppercase, filtered, size }
}

// ============================================================================
// Example 4: Integration with Contact Form Component
// ============================================================================

export class ContactFormManager {
  private submissionCache: SubmissionCache
  private validator: ValidationRules

  constructor() {
    this.submissionCache = new SubmissionCache(1000)
    this.validator = setupContactFormValidation()
  }

  handleFormSubmit(formData: {
    name: string
    email: string
    company?: string
    phone?: string
    message: string
  }) {
    // Step 1: Validate form data
    const validation = this.validator.validateObject(formData)
    if (!validation.valid) {
      return {
        success: false,
        errors: validation.errors
      }
    }

    // Step 2: Check for duplicates
    if (this.submissionCache.exists(formData.email)) {
      return {
        success: false,
        errors: { email: 'You have already submitted the form' }
      }
    }

    // Step 3: Cache submission locally
    this.submissionCache.add(formData.email, {
      ...formData,
      timestamp: new Date()
    })

    // Step 4: Sync to Supabase (async)
    // await this.syncToSupabase(formData)

    return {
      success: true,
      message: 'Form submitted successfully!',
      submission: this.submissionCache.get(formData.email)
    }
  }

  getSubmissionStats() {
    const recent = this.submissionCache.getRecent(24)
    const total = this.submissionCache.size()

    return {
      totalSubmissions: total,
      last24Hours: recent.length,
      submissions: recent
    }
  }

  validateField(fieldName: string, value: any) {
    return this.validator.validateField(fieldName, value)
  }
}
