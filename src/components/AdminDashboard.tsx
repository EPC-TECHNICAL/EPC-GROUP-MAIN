import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import '../styles/Admin.css'

const supabaseUrl = import.meta.env['VITE_SUPABASE_URL'] as unknown as string || ''
const supabaseKey = import.meta.env['VITE_SUPABASE_KEY'] as unknown as string || ''

let supabase: any = null
if (supabaseUrl && supabaseKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey)
  } catch (err) {
    console.error('Failed to initialize Supabase:', err)
  }
}

interface Submission {
  id: string
  name: string
  email: string
  company?: string
  phone?: string
  message: string
  status: string
  created_at: string
}

interface AdminDashboardProps {
  onLogout: () => void
}

export function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null)
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    fetchSubmissions()
  }, [filterStatus])

  const fetchSubmissions = async () => {
    setLoading(true)
    setError('')

    if (!supabase) {
      setError('Database not configured. Set environment variables.')
      setLoading(false)
      return
    }

    try {
      let query = supabase
        .from('contact_submissions')
        .select('*')
        .order('created_at', { ascending: false })

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus)
      }

      const { data, error: err } = await query

      if (err) {
        setError('Failed to load submissions')
        return
      }

      setSubmissions(data || [])
    } catch (err) {
      setError('An error occurred while fetching submissions')
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (id: string, newStatus: string) => {
    if (!supabase) {
      setError('Database not configured.')
      return
    }

    try {
      const { error } = await supabase
        .from('contact_submissions')
        .update({ status: newStatus })
        .eq('id', id)

      if (error) {
        setError('Failed to update status')
        return
      }

      setSubmissions(prev =>
        prev.map(s => (s.id === id ? { ...s, status: newStatus } : s))
      )

      if (selectedSubmission?.id === id) {
        setSelectedSubmission({ ...selectedSubmission, status: newStatus })
      }
    } catch (err) {
      setError('An error occurred while updating status')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'status-new'
      case 'read':
        return 'status-read'
      case 'responded':
        return 'status-responded'
      case 'archived':
        return 'status-archived'
      default:
        return 'status-new'
    }
  }

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div className="admin-header-bar">
        <div className="admin-header-left">
          <div className="admin-logo-small">
            <span className="dot" />
            EPC GROUP
          </div>
          <span className="admin-title">Admin Dashboard</span>
        </div>
        <button className="btn btn-secondary btn-small" onClick={onLogout}>
          <span className="dot" />
          Sign Out
        </button>
      </div>

      <div className="admin-container">
        {/* Sidebar - Submissions List */}
        <div className="admin-sidebar">
          <div className="sidebar-header">
            <h3 className="mono">Contact Submissions</h3>
            <span className="count">{submissions.length}</span>
          </div>

          {/* Filter */}
          <div className="filter-buttons">
            {['all', 'new', 'read', 'responded', 'archived'].map(status => (
              <button
                key={status}
                className={`filter-btn ${filterStatus === status ? 'active' : ''}`}
                onClick={() => setFilterStatus(status)}
              >
                <span className="mono">{status}</span>
              </button>
            ))}
          </div>

          {/* Error */}
          {error && <div className="error-banner">{error}</div>}

          {/* Loading */}
          {loading && <div className="loading-state">Loading submissions...</div>}

          {/* Submissions List */}
          {!loading && (
            <div className="submissions-list">
              {submissions.length === 0 ? (
                <div className="empty-state">No submissions yet</div>
              ) : (
                submissions.map(submission => (
                  <div
                    key={submission.id}
                    className={`submission-item ${selectedSubmission?.id === submission.id ? 'active' : ''}`}
                    onClick={() => setSelectedSubmission(submission)}
                  >
                    <div className="submission-info">
                      <p className="submission-name">{submission.name}</p>
                      <p className="submission-email mono">{submission.email}</p>
                      <p className="submission-preview">{submission.message.substring(0, 60)}...</p>
                    </div>
                    <div className={`status-badge ${getStatusColor(submission.status)}`}>
                      {submission.status}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Main - Submission Details */}
        <div className="admin-main">
          {selectedSubmission ? (
            <div className="submission-details">
              <div className="detail-header">
                <div>
                  <h2>{selectedSubmission.name}</h2>
                  <p className="mono submission-id">ID: {selectedSubmission.id.substring(0, 8)}...</p>
                </div>
                <div className={`status-badge large ${getStatusColor(selectedSubmission.status)}`}>
                  {selectedSubmission.status}
                </div>
              </div>

              <div className="detail-grid">
                <div className="detail-field">
                  <label className="mono">Email</label>
                  <p>{selectedSubmission.email}</p>
                </div>

                {selectedSubmission.company && (
                  <div className="detail-field">
                    <label className="mono">Company</label>
                    <p>{selectedSubmission.company}</p>
                  </div>
                )}

                {selectedSubmission.phone && (
                  <div className="detail-field">
                    <label className="mono">Phone</label>
                    <p>{selectedSubmission.phone}</p>
                  </div>
                )}

                <div className="detail-field">
                  <label className="mono">Submitted</label>
                  <p>{formatDate(selectedSubmission.created_at)}</p>
                </div>
              </div>

              <div className="detail-field full">
                <label className="mono">Message</label>
                <div className="message-box">{selectedSubmission.message}</div>
              </div>

              {/* Status Actions */}
              <div className="status-actions">
                <label className="mono">Change Status</label>
                <div className="action-buttons">
                  {['new', 'read', 'responded', 'archived'].map(status => (
                    <button
                      key={status}
                      className={`btn-status ${selectedSubmission.status === status ? 'active' : ''}`}
                      onClick={() => updateStatus(selectedSubmission.id, status)}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-detail-state">
              <p className="mono">Select a submission to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
