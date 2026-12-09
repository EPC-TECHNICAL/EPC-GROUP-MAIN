import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, RefreshCw, Search } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import '../styles/Admin.css'

type Status = 'new' | 'read' | 'responded' | 'archived'
type Submission = {
  id: string
  name: string
  company: string | null
  email: string
  phone: string | null
  message: string
  status: Status
  created_at: string
}

const statuses: Status[] = ['new', 'read', 'responded', 'archived']
const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

export function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      if (!supabase) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }
      try {
        const all: Submission[] = []
        const pageSize = 500
        for (let offset = 0; ; offset += pageSize) {
          const { data, error: fetchError } = await supabase
            .from('contact_submissions')
            .select('id,name,company,email,phone,message,status,created_at')
            .order('created_at', { ascending: false })
            .range(offset, offset + pageSize - 1)
          if (fetchError) throw fetchError
          const page = (data ?? []) as Submission[]
          all.push(...page)
          if (page.length < pageSize) break
        }
        if (active) setSubmissions(all)
      } catch {
        if (active) setError('Responses could not be loaded. Check the Supabase table and admin access policy, then try Refresh.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [refreshKey])

  const visible = useMemo(() => submissions.filter(item => {
    if (filter !== 'all' && item.status !== filter) return false
    const term = query.trim().toLowerCase()
    return !term || [item.name, item.company, item.email, item.phone, item.message]
      .some(value => value?.toLowerCase().includes(term))
  }), [submissions, filter, query])

  const selected = submissions.find(item => item.id === selectedId) ?? null
  const newCount = submissions.filter(item => item.status === 'new').length

  async function updateStatus(status: Status) {
    if (!supabase || !selected || updating) return
    setUpdating(true)
    setError('')
    const { error: updateError } = await supabase
      .from('contact_submissions')
      .update({ status })
      .eq('id', selected.id)
    if (updateError) {
      setError('Status could not be updated. Please try again.')
    } else {
      setSubmissions(items => items.map(item => item.id === selected.id ? { ...item, status } : item))
    }
    setUpdating(false)
  }

  return <div className="admin-dashboard">
    <header className="admin-topbar">
      <div className="admin-topbar__brand"><a href="/" aria-label="EPC Group home"><img src="/images/epc-logo.png" alt="EPC Group" /></a><span>Responses</span></div>
      <div className="admin-topbar__actions"><button type="button" onClick={() => setRefreshKey(key => key + 1)} disabled={loading}><RefreshCw size={16} /> Refresh</button><button type="button" onClick={onLogout}>Sign out</button></div>
    </header>
    <main className="admin-workspace">
      <div className="admin-intro"><div><p className="admin-kicker">EPC Group / Admin</p><h1>Contact responses</h1><p>Enquiries submitted through the website form.</p></div><div className="admin-count"><strong>{submissions.length}</strong><span>Total responses</span></div><div className="admin-count"><strong>{newCount}</strong><span>New</span></div></div>
      <div className="admin-toolbar"><label className="admin-search"><Search size={18} /><span className="sr-only">Search responses</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name, email, company or message" /></label><label className="admin-filter">Status <select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All</option>{statuses.map(status => <option key={status} value={status}>{status}</option>)}</select></label></div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      <div className={`admin-inbox ${selected ? 'admin-inbox--selected' : ''}`}>
        <section className="admin-inbox__list" aria-label="Contact responses">
          <div className="admin-list-heading"><span>{loading ? 'Loading responses…' : `${visible.length} ${visible.length === 1 ? 'response' : 'responses'}`}</span><span>Newest first</span></div>
          {!loading && visible.length === 0 && <p className="admin-empty">{submissions.length === 0 ? 'No enquiries have arrived yet.' : 'No responses match your search.'}</p>}
          {visible.map(item => <button type="button" key={item.id} className={`admin-response ${item.id === selectedId ? 'admin-response--active' : ''}`} onClick={() => setSelectedId(item.id)} aria-pressed={item.id === selectedId}>
            <span className="admin-response__top"><strong>{item.name}</strong><time dateTime={item.created_at}>{dateFormat.format(new Date(item.created_at))}</time></span>
            <span className="admin-response__meta">{item.company || item.email}</span>
            <span className="admin-response__preview">{item.message}</span>
            <span className={`admin-status admin-status--${item.status}`}>{item.status}</span>
          </button>)}
        </section>
        <section className="admin-inbox__detail" aria-label="Selected response">
          {selected ? <div className="admin-detail"><button type="button" className="admin-back" onClick={() => setSelectedId(null)}><ArrowLeft size={16} /> All responses</button><div className="admin-detail__heading"><div><p className="admin-kicker">Enquiry received {dateFormat.format(new Date(selected.created_at))}</p><h2>{selected.name}</h2><p>{selected.company || 'Individual enquiry'}</p></div><span className={`admin-status admin-status--${selected.status}`}>{selected.status}</span></div>
            <div className="admin-detail__fields"><div><span>Email</span><a href={`mailto:${selected.email}`}>{selected.email} <ArrowUpRight size={15} /></a></div>{selected.phone && <div><span>Phone</span><a href={`tel:${selected.phone}`}>{selected.phone} <ArrowUpRight size={15} /></a></div>}</div>
            <div className="admin-detail__message"><h3>Message</h3><p>{selected.message}</p></div>
            <div className="admin-detail__status"><h3>Set status</h3><div>{statuses.map(status => <button type="button" key={status} className={selected.status === status ? 'is-active' : ''} onClick={() => updateStatus(status)} disabled={updating} aria-pressed={selected.status === status}>{status}</button>)}</div></div>
          </div> : <div className="admin-detail-placeholder"><p>Select a response to read the full message and update its status.</p></div>}
        </section>
      </div>
    </main>
  </div>
}

export default AdminDashboard
