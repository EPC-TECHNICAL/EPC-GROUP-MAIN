// Sample data for the compile-time demo build (VITE_DEMO_MODE=true). Never bundled into production builds.
import type { Employee, Product, Site, SiteEvent } from '../lib/types'

const DAY = 86_400_000
const now = Date.now()
const ago = (ms: number) => new Date(now - ms).toISOString()

export const demoSites: Site[] = [
  { id: 'epc-website-form', name: 'EPC website form', slug: 'epc-website', domain: 'epcgroup.example', key_prefix: 'built-in', active: true, modules: [], last_seen_at: ago(38 * 60_000), created_at: ago(120 * DAY) },
  { id: 's-capital', name: 'EPC Capital', slug: 'epc-capital', domain: 'capital.epcgroup.example', key_prefix: 'epc_live_k3F9aQ', active: true, modules: [], last_seen_at: ago(12 * 60_000), created_at: ago(90 * DAY) },
  { id: 's-realty', name: 'EPC Realty', slug: 'epc-realty', domain: 'realty.epcgroup.example', key_prefix: 'epc_live_Zp81xW', active: true, modules: [], last_seen_at: ago(3 * 3600_000), created_at: ago(84 * DAY) },
  { id: 's-farms', name: 'EPC Farms', slug: 'epc-farms', domain: 'farms.epcgroup.example', key_prefix: 'epc_live_Bw5cJ8', active: true, modules: ['products'], last_seen_at: ago(18 * 60_000), created_at: ago(66 * DAY) },
  { id: 's-foods', name: 'EPC Foods', slug: 'epc-foods', domain: 'foods.epcgroup.example', key_prefix: 'epc_live_m7TgR2', active: true, modules: ['products'], last_seen_at: ago(26 * 60_000), created_at: ago(70 * DAY) },
  { id: 's-infra', name: 'EPC Infrastructure', slug: 'epc-infra', domain: 'infra.epcgroup.example', key_prefix: 'epc_live_Qd4nB6', active: true, modules: [], last_seen_at: ago(2 * DAY), created_at: ago(60 * DAY) },
  { id: 's-tech', name: 'EPC Technology', slug: 'epc-technology', domain: 'tech.epcgroup.example', key_prefix: 'epc_live_hY20vL', active: false, modules: [], last_seen_at: ago(9 * DAY), created_at: ago(40 * DAY) },
]

type Tpl = [SiteEvent['type'], string, string, string, string]
const templates: Record<string, Tpl[]> = {
  'epc-website-form': [
    ['contact', 'Enquiry from Nisha Fernandes', 'Interested in your hospitality portfolio. Can someone call me this week?', 'Nisha Fernandes', 'nisha.f@mailbox.example'],
    ['contact', 'Enquiry from Dilip Chauhan', 'We import machinery and need a logistics partner for Mundra port.', 'Dilip Chauhan', 'dilip@chauhanimports.example'],
    ['contact', 'Enquiry from Meera Iyer', 'We are planning a cold-chain warehouse near Surat and would like to discuss a partnership.', 'Meera Iyer', 'meera.iyer@northgate.example'],
    ['contact', 'Enquiry from Karan Bhatia', 'Looking for details on your export services for agricultural goods to the Gulf.', 'Karan Bhatia', 'karan@bhatiaagro.example'],
  ],
  's-capital': [
    ['query', 'KYC document upload issue', 'The upload page rejects my PAN card scan. Is there a size limit?', 'Rekha Subramanian', 'rekha.s@mailbox.example'],
    ['query', 'Redemption timeline', 'How many working days does a redemption take after the request?', 'Yash Agarwal', 'yash.a@mailbox.example'],
    ['query', 'Investor deck request', 'Could you share the latest investor deck and the FY26 portfolio summary?', 'Anil Deshmukh', 'anil.d@lakshmifund.example'],
    ['alert', 'Unusual login attempts blocked', '14 failed sign-in attempts from one address in 5 minutes. The address has been rate limited.', '', ''],
  ],
  's-realty': [
    ['query', 'Floor plan for Tower C', 'Please send the 3 BHK floor plan and the current price sheet.', 'Kavita Pillai', 'kavita.p@mailbox.example'],
    ['signup', 'Channel partner registration', 'Broker registration submitted, RERA number attached.', 'Mahesh Gaikwad', 'mahesh@gaikwadrealty.example'],
    ['query', 'Site visit request, Andheri East', 'We would like to book a site visit for Saturday for two people.', 'Farah Sheikh', 'farah.sheikh@mailbox.example'],
    ['order', 'Booking deposit received', 'Unit B-1204 booking deposit received via bank transfer.', 'Rohan Naik', 'rohan.naik@mailbox.example'],
  ],
  's-foods': [
    ['query', 'Sample request, ready-to-cook range', 'Can you ship a sample pack to our Bengaluru office?', 'Anjali Rao', 'anjali.rao@mailbox.example'],
    ['order', 'Bulk order, 40 cartons', 'Requesting a quote for 40 cartons of packaged millet, delivery to Pune.', 'Sunita Kulkarni', 'purchase@kulkarnimart.example'],
    ['query', 'Distributor enquiry', 'We run six stores in Nashik and want to become a regional distributor.', 'Vikram Pawar', 'vikram@pawarretail.example'],
  ],
  's-infra': [
    ['alert', 'Bid deadline in 48 hours', 'The Vapi bypass tender closes in 48 hours and one document is still pending.', '', ''],
    ['query', 'Tender document clarification', 'Section 4.2 of the tender mentions two timelines. Which one applies?', 'S. Raghavan', 'raghavan@civilworks.example'],
    ['signup', 'New vendor registration', 'Vendor registration submitted for steel fabrication, Vadodara.', 'Imran Qureshi', 'imran@qfabricators.example'],
  ],
  's-tech': [
    ['query', 'Demo request', 'Our team of 25 would like a walkthrough of the platform next week.', 'Pooja Menon', 'pooja.menon@brightlogix.example'],
  ],
}

function rng(seed: number) { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296 }

export const demoEvents: SiteEvent[] = (() => {
  const r = rng(7)
  const list: SiteEvent[] = []
  let n = 0
  const cursor: Record<string, number> = {}
  const weights: [string, number][] = [['epc-website-form', 3], ['s-capital', 3], ['s-realty', 4], ['s-foods', 3], ['s-infra', 2], ['s-tech', 1]]
  for (let d = 13; d >= 0; d--) {
    const count = 2 + Math.floor(r() * 5) + (d < 3 ? 2 : 0)
    for (let i = 0; i < count; i++) {
      const total = weights.reduce((a, [, w]) => a + w, 0)
      let pick = r() * total
      const slug = weights.find(([, w]) => (pick -= w) < 0)![0]
      const siteId = slug
      cursor[slug] = (cursor[slug] ?? Math.floor(r() * 3)) + 1
      const tpl = templates[slug][cursor[slug] % templates[slug].length]
      const at = now - d * DAY - Math.floor(r() * 0.8 * DAY) - (d === 0 ? 0 : 0)
      if (at > now) continue
      const status = d === 0 && i % 2 === 0 ? 'new' : d < 2 ? (r() > 0.5 ? 'new' : 'seen') : r() > 0.35 ? 'done' : 'seen'
      list.push({
        id: `demo-${++n}`, site_id: siteId, type: tpl[0], title: tpl[1], body: tpl[2],
        from_name: tpl[3] || null, from_email: tpl[4] || null, payload: {}, status,
        created_at: new Date(at).toISOString(),
      })
    }
  }
  return list.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
})()

export const demoLive: Omit<SiteEvent, 'id' | 'created_at' | 'status'>[] = [
  { site_id: 's-realty', type: 'query', title: 'Site visit request, Powai', body: 'Can we visit the show flat tomorrow afternoon?', from_name: 'Neha Joshi', from_email: 'neha.joshi@mailbox.example', payload: {} },
  { site_id: 's-capital', type: 'query', title: 'Fund factsheet request', body: 'Please send the latest factsheet for the growth fund.', from_name: 'Dev Malhotra', from_email: 'dev.m@mailbox.example', payload: {} },
  { site_id: 's-foods', type: 'order', title: 'Reorder, 12 cartons', body: 'Repeat of last month order, same delivery address.', from_name: 'Sunita Kulkarni', from_email: 'purchase@kulkarnimart.example', payload: {} },
  { site_id: 'epc-website-form', type: 'contact', title: 'Enquiry from Arjun Rao', body: 'We would like to discuss a joint venture in hospitality.', from_name: 'Arjun Rao', from_email: 'arjun.rao@mailbox.example', payload: {} },
]

export const demoEmployees: Employee[] = [
  ['Aarti Deshpande', 'aarti.d', 'Head of Operations', 'Operations', 's-capital', 'active', '2019-04-08', '+91 98200 41873'],
  ['Rahul Menon', 'rahul.m', 'Senior Accountant', 'Finance', 's-capital', 'active', '2021-01-18', '+91 98334 20715'],
  ['Zainab Khan', 'zainab.k', 'Sales Manager', 'Sales', 's-realty', 'active', '2020-09-02', '+91 97691 33082'],
  ['Prakash Nair', 'prakash.n', 'Site Engineer', 'Engineering', 's-infra', 'on_leave', '2018-06-25', '+91 99306 54127'],
  ['Ishita Verma', 'ishita.v', 'Brand Lead', 'Marketing', 's-foods', 'active', '2022-03-14', '+91 98925 70361'],
  ['Mohan Pillai', 'mohan.p', 'Procurement Officer', 'Operations', 's-foods', 'active', '2017-11-06', '+91 98190 66245'],
  ['Tanvi Shah', 'tanvi.s', 'Product Engineer', 'Technology', 's-tech', 'active', '2023-07-10', '+91 99871 20493'],
  ['Gurpreet Singh', 'gurpreet.s', 'Project Manager', 'Engineering', 's-infra', 'active', '2019-12-02', '+91 98703 11586'],
  ['Lakshmi Rangan', 'lakshmi.r', 'HR Partner', 'People', null, 'active', '2020-02-17', '+91 98450 92218'],
  ['Farhan Ali', 'farhan.a', 'Legal Counsel', 'Legal', null, 'inactive', '2016-08-29', '+91 98211 47730'],
].map(([full_name, handle, role_title, department, site_id, status, hired_on, phone], i) => ({
  id: `emp-${i + 1}`, full_name: full_name as string, email: `${handle}@epcgroup.example`, role_title: role_title as string,
  department: department as string, site_id: site_id as string | null, status: status as Employee['status'],
  hired_on: hired_on as string, phone: phone as string, notes: i === 3 ? 'Back on 6 January.' : null, created_at: ago((i + 3) * 20 * DAY),
}))


// Sample catalog for EPC Farms and EPC Foods. Names, prices and stock are illustrative only.
const prod = (id: string, site_id: string, name: string, category: string, price: number | null, unit: string, stock: number | null, status: Product['status'], summary: string, attributes: Record<string, string>, image: string, sort: number, ageDays: number): Product => ({
  id, site_id, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), summary, description: summary, category, price, currency: 'INR', unit, stock, status,
  images: [image], attributes, sort, created_at: ago(ageDays * DAY), updated_at: ago(Math.max(0, ageDays - 2) * DAY),
})
export const demoProducts: Product[] = [
  prod('p-1', 's-farms', 'Kesar mango, Grade A', 'Fruit', 180, 'kg', 1240, 'published', 'Tree-ripened Kesar from our Talala orchards, packed within 24 hours of picking.', { Origin: 'Talala, Gujarat', Harvest: 'April to June', Pack: '5 kg box' }, '/images/farm-field.jpg', 1, 30),
  prod('p-2', 's-farms', 'Nagpur oranges', 'Fruit', 70, 'kg', 3200, 'published', 'Thin-skinned, juicy oranges sourced from partner farms around Nagpur.', { Origin: 'Nagpur, Maharashtra', Harvest: 'December to February', Pack: '10 kg crate' }, '/images/farm-landscape.jpg', 2, 26),
  prod('p-3', 's-farms', 'Cold-pressed groundnut oil', 'Oils', 340, 'litre', 480, 'published', 'Single-origin groundnut oil pressed at low temperature, bottled on site.', { Origin: 'Saurashtra', Pack: '1 litre glass bottle', 'Shelf life': '9 months' }, '/images/farm-field.jpg', 3, 21),
  prod('p-4', 's-farms', 'Organic turmeric, whole', 'Spices', 260, 'kg', 95, 'published', 'Sun-dried whole turmeric fingers, no polish and no colour added.', { Origin: 'Sangli, Maharashtra', Curcumin: 'Above 3 percent', Pack: '1 kg pouch' }, '/images/farm-landscape.jpg', 4, 18),
  prod('p-5', 's-farms', 'Wheat, sharbati', 'Grain', 48, 'kg', 18000, 'published', 'Clean, sortex-graded sharbati wheat for bulk buyers and millers.', { Origin: 'Sehore, Madhya Pradesh', Moisture: 'Below 12 percent', Pack: '50 kg bag' }, '/images/farm-field.jpg', 5, 14),
  prod('p-6', 's-farms', 'Pomegranate, Bhagwa', 'Fruit', 150, 'kg', 0, 'published', 'Deep red Bhagwa pomegranates. Next harvest opens in October.', { Origin: 'Solapur, Maharashtra', Pack: '3 kg box' }, '/images/farm-landscape.jpg', 6, 12),
  prod('p-7', 's-farms', 'Farm-gate jaggery blocks', 'Sweeteners', null, 'kg', null, 'draft', 'Chemical-free jaggery. Pricing to be confirmed with the Kolhapur unit.', { Origin: 'Kolhapur' }, '/images/farm-field.jpg', 7, 5),
  prod('p-8', 's-farms', 'Alphonso mango, export grade', 'Fruit', 620, 'dozen', 300, 'archived', 'Season closed. Will return in April.', { Origin: 'Ratnagiri', Pack: '12 piece box' }, '/images/farm-landscape.jpg', 8, 90),
  prod('p-9', 's-foods', 'Foxtail millet, packaged', 'Packaged foods', 120, 'pack', 860, 'published', 'Cleaned and polished foxtail millet in a 1 kg resealable pack.', { Pack: '1 kg', 'Shelf life': '12 months' }, '/images/farm-field.jpg', 1, 20),
]
