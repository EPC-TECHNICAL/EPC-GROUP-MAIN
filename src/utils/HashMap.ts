/**
 * HashMap - Generic key-value data structure with utility methods
 * Lightweight wrapper around Map with additional features
 */

export class HashMap<K, V> {
  private storage: Map<K, V>
  private maxSize: number | null

  constructor(maxSize: number | null = null) {
    this.storage = new Map()
    this.maxSize = maxSize
  }

  // Basic operations
  set(key: K, value: V): this {
    if (this.maxSize && this.storage.size >= this.maxSize && !this.storage.has(key)) {
      const firstKey = this.storage.keys().next().value
      if (firstKey !== undefined) {
        this.storage.delete(firstKey)
      }
    }
    this.storage.set(key, value)
    return this
  }

  get(key: K): V | undefined {
    return this.storage.get(key)
  }

  has(key: K): boolean {
    return this.storage.has(key)
  }

  delete(key: K): boolean {
    return this.storage.delete(key)
  }

  clear(): void {
    this.storage.clear()
  }

  // Query operations
  size(): number {
    return this.storage.size
  }

  keys(): K[] {
    return Array.from(this.storage.keys())
  }

  values(): V[] {
    return Array.from(this.storage.values())
  }

  entries(): [K, V][] {
    return Array.from(this.storage.entries())
  }

  // Utility operations
  forEach(callback: (value: V, key: K) => void): void {
    this.storage.forEach((value, key) => callback(value, key))
  }

  mapValues<T>(callback: (value: V, key: K) => T): T[] {
    return Array.from(this.storage.entries()).map(([key, value]) => callback(value, key))
  }

  filter(callback: (value: V, key: K) => boolean): HashMap<K, V> {
    const filtered = new HashMap<K, V>(this.maxSize)
    this.storage.forEach((value, key) => {
      if (callback(value, key)) {
        filtered.set(key, value)
      }
    })
    return filtered
  }

  // Convert to object (for JSON serialization)
  toObject(): Record<string, V> {
    const obj: Record<string, V> = {}
    this.storage.forEach((value, key) => {
      obj[String(key)] = value
    })
    return obj
  }

  // Load from object
  static fromObject<V>(obj: Record<string, V>): HashMap<string, V> {
    const hashMap = new HashMap<string, V>()
    Object.entries(obj).forEach(([key, value]) => {
      hashMap.set(key, value)
    })
    return hashMap
  }
}

// Type-safe specialized HashMaps

/**
 * SubmissionCache - Stores contact form submissions in memory
 */
export class SubmissionCache {
  private cache: HashMap<string, SubmissionData>

  constructor(maxSize: number = 1000) {
    this.cache = new HashMap(maxSize)
  }

  add(email: string, data: SubmissionData): void {
    this.cache.set(email, {
      ...data,
      timestamp: new Date()
    })
  }

  get(email: string): SubmissionData | undefined {
    return this.cache.get(email)
  }

  getAll(): SubmissionData[] {
    return this.cache.values()
  }

  remove(email: string): boolean {
    return this.cache.delete(email)
  }

  exists(email: string): boolean {
    return this.cache.has(email)
  }

  clear(): void {
    this.cache.clear()
  }

  size(): number {
    return this.cache.size()
  }

  // Get submissions from last N hours
  getRecent(hours: number): SubmissionData[] {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000)
    return this.cache
      .values()
      .filter(submission => submission.timestamp > cutoff)
  }

  // Export to JSON for backup
  toJSON(): string {
    return JSON.stringify(this.cache.entries())
  }
}

/**
 * ValidationRules - Stores field validation schemas
 */
export interface ValidationRule {
  required?: boolean
  type?: 'email' | 'phone' | 'text' | 'number' | 'url'
  minLength?: number
  maxLength?: number
  pattern?: RegExp
  custom?: (value: any) => boolean | string
}

export class ValidationRules {
  private rules: HashMap<string, ValidationRule>

  constructor() {
    this.rules = new HashMap()
  }

  // Set validation rule for a field
  setRule(fieldName: string, rule: ValidationRule): this {
    this.rules.set(fieldName, rule)
    return this
  }

  // Get validation rule for a field
  getRule(fieldName: string): ValidationRule | undefined {
    return this.rules.get(fieldName)
  }

  // Validate a single field
  validateField(fieldName: string, value: any): { valid: boolean; error?: string } {
    const rule = this.getRule(fieldName)
    if (!rule) return { valid: true }

    // Check required
    if (rule.required && (value === null || value === undefined || value === '')) {
      return { valid: false, error: `${fieldName} is required` }
    }

    if (value === null || value === undefined || value === '') {
      return { valid: true }
    }

    // Check type
    if (rule.type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(String(value))) {
        return { valid: false, error: `${fieldName} must be a valid email` }
      }
    }

    if (rule.type === 'phone') {
      const phoneRegex = /^\+?[1-9]\d{1,14}$/
      if (!phoneRegex.test(String(value).replace(/\D/g, ''))) {
        return { valid: false, error: `${fieldName} must be a valid phone number` }
      }
    }

    if (rule.type === 'url') {
      try {
        new URL(String(value))
      } catch {
        return { valid: false, error: `${fieldName} must be a valid URL` }
      }
    }

    // Check length
    if (rule.minLength && String(value).length < rule.minLength) {
      return { valid: false, error: `${fieldName} must be at least ${rule.minLength} characters` }
    }

    if (rule.maxLength && String(value).length > rule.maxLength) {
      return { valid: false, error: `${fieldName} must be at most ${rule.maxLength} characters` }
    }

    // Check pattern
    if (rule.pattern && !rule.pattern.test(String(value))) {
      return { valid: false, error: `${fieldName} format is invalid` }
    }

    // Check custom validator
    if (rule.custom) {
      const result = rule.custom(value)
      if (result !== true) {
        return { valid: false, error: typeof result === 'string' ? result : `${fieldName} is invalid` }
      }
    }

    return { valid: true }
  }

  // Validate all fields in an object
  validateObject(data: Record<string, any>): { valid: boolean; errors: Record<string, string> } {
    const errors: Record<string, string> = {}

    Object.entries(data).forEach(([fieldName, value]) => {
      const result = this.validateField(fieldName, value)
      if (!result.valid && result.error) {
        errors[fieldName] = result.error
      }
    })

    return {
      valid: Object.keys(errors).length === 0,
      errors
    }
  }

  // Get all rules
  getAllRules(): Record<string, ValidationRule> {
    return this.rules.toObject()
  }
}

// Type definitions
export interface SubmissionData {
  name: string
  email: string
  company?: string
  phone?: string
  message: string
  timestamp: Date
}
