export type EventType = 'contact' | 'query' | 'order' | 'signup' | 'alert' | 'other'
export type EventStatus = 'new' | 'seen' | 'done'

export type Site = {
  id: string
  name: string
  slug: string
  domain: string | null
  key_prefix: string
  active: boolean
  /** Optional feature modules enabled for this website, e.g. ['products'] */
  modules: string[]
  last_seen_at: string | null
  created_at: string
}

export type SiteEvent = {
  id: string
  site_id: string
  type: EventType
  title: string
  body: string | null
  from_name: string | null
  from_email: string | null
  payload: Record<string, unknown>
  status: EventStatus
  created_at: string
}

export type EmployeeStatus = 'active' | 'on_leave' | 'inactive'

/** Shape returned by /api/employees. phone and notes arrive already decrypted. */
export type Employee = {
  id: string
  full_name: string
  email: string
  role_title: string | null
  department: string | null
  site_id: string | null
  status: EmployeeStatus
  hired_on: string | null
  phone: string | null
  notes: string | null
  created_at: string
}

export type EmployeeInput = {
  full_name: string
  email: string
  role_title?: string
  department?: string
  site_id?: string | null
  status?: EmployeeStatus
  hired_on?: string | null
  phone?: string
  notes?: string
}

export type OutboundMessage = {
  id: string
  to_email: string
  subject: string
  body: string
  status: 'sent' | 'failed'
  error: string | null
  created_at: string
}

export type SendMailInput = { to: string; subject: string; body: string }

export type ProductStatus = 'draft' | 'published' | 'archived'

/** One catalog item belonging to a website that has the 'products' module (e.g. EPC Farms). */
export type Product = {
  id: string
  site_id: string
  name: string
  slug: string
  summary: string | null
  description: string | null
  category: string | null
  /** Price in whole currency units (INR), null = "price on request" */
  price: number | null
  currency: string
  /** What the price is per: 'kg', 'dozen', 'box', 'acre'... */
  unit: string | null
  /** null = not tracked */
  stock: number | null
  status: ProductStatus
  /** Image URLs (first one is the cover). Max 6. */
  images: string[]
  /** Free-form key/value facts shown on the product page: Origin, Grade, Harvest... Max 12. */
  attributes: Record<string, string>
  sort: number
  created_at: string
  updated_at: string
}

export type ProductInput = {
  site_id: string
  name: string
  slug?: string
  summary?: string
  description?: string
  category?: string
  price?: number | null
  currency?: string
  unit?: string
  stock?: number | null
  status?: ProductStatus
  images?: string[]
  attributes?: Record<string, string>
  sort?: number
}

export type SectionId = 'overview' | 'inbox' | 'products' | 'employees' | 'mail' | 'sites'
