import type { Employee, EmployeeInput, Product, ProductInput, SendMailInput, Site } from '../lib/types'
import { demoEmployees, demoProducts, demoSites } from './seed'

const wait = <T,>(v: T, ms = 380) => new Promise<T>(res => setTimeout(() => res(v), ms))
let employees: Employee[] = demoEmployees.map(e => ({ ...e }))
let products: Product[] = demoProducts.map(p => ({ ...p }))
let uid = 100
const fakeKey = () => `epc_live_demo${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`

export const demoApi = {
  listEmployees: () => wait(employees.map(e => ({ ...e }))),
  createEmployee: (input: EmployeeInput) => {
    const e: Employee = {
      id: `emp-${++uid}`, full_name: input.full_name, email: input.email, role_title: input.role_title ?? null,
      department: input.department ?? null, site_id: input.site_id ?? null, status: input.status ?? 'active',
      hired_on: input.hired_on ?? null, phone: input.phone ?? null, notes: input.notes ?? null, created_at: new Date().toISOString(),
    }
    employees = [e, ...employees]
    return wait(e)
  },
  updateEmployee: (id: string, input: Partial<EmployeeInput>) => {
    employees = employees.map(e => (e.id === id ? { ...e, ...input } as Employee : e))
    return wait(employees.find(e => e.id === id)!)
  },
  deleteEmployee: (id: string) => { employees = employees.filter(e => e.id !== id); return wait({ ok: true as const }) },
  sendMail: (_input: SendMailInput) => wait({ ok: true as const, id: `demo-mail-${++uid}` }, 900),
  createSite: (input: { name: string; slug: string; domain?: string }) => {
    const apiKey = fakeKey()
    const site: Site = { id: `s-${++uid}`, name: input.name, slug: input.slug, domain: input.domain ?? null, key_prefix: apiKey.slice(0, 14), active: true, modules: [], last_seen_at: null, created_at: new Date().toISOString() }
    demoSites.push(site)
    return wait({ site, apiKey })
  },
  rotateSiteKey: (_id: string) => wait({ apiKey: fakeKey() }),
  setSiteActive: (_id: string, _active: boolean) => wait({ ok: true as const }, 200),
  listProducts: (siteId?: string) => wait(products.filter(p => !siteId || p.site_id === siteId).sort((a, b) => a.sort - b.sort).map(p => ({ ...p }))),
  createProduct: (input: ProductInput) => {
    const now = new Date().toISOString()
    const p: Product = {
      id: `p-${++uid}`, site_id: input.site_id, name: input.name,
      slug: (input.slug || input.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      summary: input.summary ?? null, description: input.description ?? null, category: input.category ?? null,
      price: input.price ?? null, currency: input.currency ?? 'INR', unit: input.unit ?? null, stock: input.stock ?? null,
      status: input.status ?? 'draft', images: input.images ?? [], attributes: input.attributes ?? {}, sort: input.sort ?? 0, created_at: now, updated_at: now,
    }
    products = [p, ...products]
    return wait(p)
  },
  updateProduct: (id: string, input: Partial<ProductInput>) => {
    products = products.map(p => (p.id === id ? ({ ...p, ...input, updated_at: new Date().toISOString() } as Product) : p))
    return wait(products.find(p => p.id === id)!)
  },
  deleteProduct: (id: string) => { products = products.filter(p => p.id !== id); return wait({ ok: true as const }) },
  setSiteModules: (id: string, modules: string[]) => { const s = demoSites.find(x => x.id === id); if (s) s.modules = modules; return wait({ ok: true as const }, 200) },
  deleteSite: (_id: string) => wait({ ok: true as const }),
}
