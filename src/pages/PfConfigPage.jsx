import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import { fetchPfConfig, updatePfRate } from '../services/pfConfigApi'
import { hasRole } from '../utils/roles'
import { canViewPage } from '../utils/permissions'
import '../styles/pf-config-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

function getQueryParams() {
  const params = new URLSearchParams(window.location.search)
  return {
    companyId: params.get('companyId') || params.get('cid') || '',
  }
}

function syncQueryParams(companyId) {
  const url = new URL(window.location.href)
  if (companyId) url.searchParams.set('companyId', companyId)
  else url.searchParams.delete('companyId')
  const next = `${url.pathname}${url.search}`
  window.history.replaceState(window.history.state, '', next)
}

function formatDisplayDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function todayInputValue() {
  return new Date().toISOString().slice(0, 10)
}

export default function PfConfigPage({ user }) {
  const canAccess = canViewPage(user, 'pf_config')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => getQueryParams().companyId)
  const [rate, setRate] = useState('5')
  const [effectiveDate, setEffectiveDate] = useState(todayInputValue)
  const [notes, setNotes] = useState('')

  const loadPfConfig = useCallback(async (companyId) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchPfConfig({
        companyId: companyId || undefined,
      })
      setData(result)
      setSelectedCompanyId(String(result.companyId))
      syncQueryParams(String(result.companyId))
      setRate(String(result.currentRate ?? 5))
      setEffectiveDate(todayInputValue())
      setNotes('')
    } catch (err) {
      setError(err.message || 'Failed to load PF settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const { companyId } = getQueryParams()
    loadPfConfig(companyId)
  }, [canAccess, loadPfConfig])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleCompanyChange(event) {
    const cid = event.target.value
    setSelectedCompanyId(cid)
    syncQueryParams(cid)
    loadPfConfig(cid)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!data?.canManage) return

    const parsedRate = Number(rate)
    if (Number.isNaN(parsedRate) || parsedRate < 0 || parsedRate > 100) {
      showToast('Rate must be between 0 and 100%.', 'error')
      return
    }

    setSaving(true)
    try {
      const result = await updatePfRate({
        companyId: hasRole(user?.role, 'superadmin') ? Number(selectedCompanyId) : undefined,
        rate: parsedRate,
        effectiveDate,
        notes: notes.trim() || undefined,
      })
      setData(result)
      setRate(String(result.currentRate ?? parsedRate))
      setNotes('')
      showToast(`PF rate set to ${parsedRate}% effective from ${formatDisplayDate(effectiveDate)}.`)
    } catch (err) {
      showToast(err.message || 'Failed to save PF rate.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to view PF settings.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading PF settings...</div>
  }

  if (error && !data) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>{error}</p>
      </div>
    )
  }

  const history = data?.history ?? []
  const showUpgradeMessage = data?.needsUpgrade || history.length === 0

  return (
    <div className="pf-config-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3">
        <div>
          <h2>Provident Fund Settings</h2>
          <p className="text-muted text-sm mt-1">Configure and track PF deduction rates per company</p>
        </div>
      </div>

      {hasRole(user?.role, 'superadmin') && data?.companies?.length > 0 && (
        <div className="company-selector">
          <span className="company-selector-label">
            <i className="fa-solid fa-building" style={{ marginRight: 5 }} />
            Company:
          </span>
          <select
            className="form-select"
            value={selectedCompanyId}
            onChange={handleCompanyChange}
          >
            {data.companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="pf-layout">
        <div>
          <div className="card current-rate-card">
            <div className="current-rate-label">Current PF Rate</div>
            <div className="current-rate-value">
              {Number(data?.currentRate ?? 5).toFixed(2)}
              <span>%</span>
            </div>
            <div className="current-rate-sub">of Basic Salary</div>
            {data?.currentEffectiveDate && (
              <div className="current-rate-effective">
                Effective from {formatDisplayDate(data.currentEffectiveDate)}
              </div>
            )}
          </div>

          {data?.canManage && (
            <div className="card update-form-card">
              <div className="update-form-title">
                <i className="fa-solid fa-pen" />
                Update PF Rate
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">
                    New Rate (%) <span className="req">*</span>
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    step="0.01"
                    min="0"
                    max="100"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    required
                  />
                  <div className="form-hint">e.g. 5 for 5% of basic salary</div>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Effective Date <span className="req">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <input
                    type="text"
                    className="form-control"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Revised as per policy update"
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
                  <i className="fa-solid fa-floppy-disk" />
                  {saving ? ' Saving...' : ' Save Rate'}
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="card history-card">
          <div className="history-header">
            <i className="fa-solid fa-clock-rotate-left" />
            Rate Change History
          </div>
          {history.length > 0 ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Effective Date</th>
                    <th>Rate</th>
                    <th>Changed By</th>
                    <th>Notes</th>
                    <th>Recorded</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id} className={item.isCurrent ? 'history-row-current' : ''}>
                      <td className="history-date">{formatDisplayDate(item.effectiveDate)}</td>
                      <td>
                        <strong className="history-rate">{Number(item.rate).toFixed(2)}%</strong>
                        {item.isCurrent && (
                          <span className="badge badge-green badge-current">Current</span>
                        )}
                      </td>
                      <td className="history-changed-by">{item.changedByName || 'System'}</td>
                      <td className="history-notes">{item.notes || '—'}</td>
                      <td className="history-recorded">{formatDisplayDate(item.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="history-empty">
              <i className="fa-solid fa-percent" />
              {showUpgradeMessage ? (
                <div>
                  No history yet. Please run <strong>upgrade_v2_2.sql</strong> first.
                </div>
              ) : (
                <div>No rate changes recorded yet.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
