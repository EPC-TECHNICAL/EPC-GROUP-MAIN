import { supabase } from './supabase.js'
import type { Employee, EmployeeInput, Product, ProductInput, SendMailInput, Site } from './types'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

/** Calls a Vercel /api function with the signed-in admin's Supabase JWT. */
async function call<T>(path: string, method: string, body?: unknown): Promise<T> {
  if (!supabase) throw new ApiError('Supabase is not configured.', 0)
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new ApiError('Your session has expired. Please sign in again.', 401)
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError((json as { error?: string }).error || `Request failed (${res.status})`, res.status)
  return json as T
}

const realApi = {
  listEmployees: () => call<{ employees: Employee[] }>('/api/employees', 'GET').then(r => r.employees),
  createEmployee: (input: EmployeeInput) => call<{ employee: Employee }>('/api/employees', 'POST', input).then(r => r.employee),
  updateEmployee: (id: string, input: Partial<EmployeeInput>) =>
    call<{ employee: Employee }>('/api/employees', 'PATCH', { id, ...input }).then(r => r.employee),
  deleteEmployee: (id: string) => call<{ ok: true }>('/api/employees', 'DELETE', { id }),

  sendMail: (input: SendMailInput) => call<{ ok: true; id: string }>('/api/send-mail', 'POST', input),

  /** Product catalog. Admin CRUD via /api/products; websites read the published ones via /api/catalog. */
  listProducts: (siteId?: string) =>
    call<{ products: Product[] }>(`/api/products${siteId ? `?site_id=${encodeURIComponent(siteId)}` : ''}`, 'GET').then(r => r.products),
  createProduct: (input: ProductInput) => call<{ product: Product }>('/api/products', 'POST', input).then(r => r.product),
  updateProduct: (id: string, input: Partial<ProductInput>) =>
    call<{ product: Product }>('/api/products', 'PATCH', { id, ...input }).then(r => r.product),
  deleteProduct: (id: string) => call<{ ok: true }>('/api/products', 'DELETE', { id }),
  /** Enable or disable a module (e.g. 'products') on a website. */
  setSiteModules: (id: string, modules: string[]) => call<{ ok: true }>('/api/sites', 'PATCH', { id, modules }),

  /** Returns the new site plus its API key. The key is shown ONCE and never stored in plain text. */
  createSite: (input: { name: string; slug: string; domain?: string }) =>
    call<{ site: Site; apiKey: string }>('/api/sites', 'POST', input),
  rotateSiteKey: (id: string) => call<{ apiKey: string }>('/api/sites', 'PATCH', { id, rotate: true }),
  setSiteActive: (id: string, active: boolean) => call<{ ok: true }>('/api/sites', 'PATCH', { id, active }),
  deleteSite: (id: string) => call<{ ok: true }>('/api/sites', 'DELETE', { id }),
}

// VITE_DEMO_MODE is a build-time constant. The demo branch is lazy-loaded, so production builds contain no demo code or data.
const demo = () => import('../demo/mockApi').then(m => m.demoApi)
const demoProxy: typeof realApi = {
  listEmployees: () => demo().then(d => d.listEmployees()),
  createEmployee: input => demo().then(d => d.createEmployee(input)),
  updateEmployee: (id, input) => demo().then(d => d.updateEmployee(id, input)),
  deleteEmployee: id => demo().then(d => d.deleteEmployee(id)),
  sendMail: input => demo().then(d => d.sendMail(input)),
  listProducts: siteId => demo().then(d => d.listProducts(siteId)),
  createProduct: input => demo().then(d => d.createProduct(input)),
  updateProduct: (id, input) => demo().then(d => d.updateProduct(id, input)),
  deleteProduct: id => demo().then(d => d.deleteProduct(id)),
  setSiteModules: (id, modules) => demo().then(d => d.setSiteModules(id, modules)),
  createSite: input => demo().then(d => d.createSite(input)),
  rotateSiteKey: id => demo().then(d => d.rotateSiteKey(id)),
  setSiteActive: (id, active) => demo().then(d => d.setSiteActive(id, active)),
  deleteSite: id => demo().then(d => d.deleteSite(id)),
}
export const api: typeof realApi = import.meta.env.VITE_DEMO_MODE === 'true' ? demoProxy : realApi
