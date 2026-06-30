import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import {
  createFbrPayment,
  deleteFbrPayment,
  fetchFbrPaymentsPage,
  updateFbrPayment,
} from '../services/fbrPaymentsApi'
import { formatMoney } from '../utils/formatters'
import { canViewPage } from '../utils/permissions'
import '../styles/fbr-payments-page.css'
import '../styles/dashboard.css'
import '../styles/time-requests-admin-page.css'
import '../styles/company-settings-page.css'

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
]

const STATUS_BADGE = {
  paid: 'badge-green',
  pending: 'badge-amber',
  partial: 'badge-blue',
}

const EMPTY_FORM = {
  paymentDate: new Date().toISOString().slice(0, 10),
  amount: '',
  periodMonth: new Date().getMonth() + 1,
  periodYear: new Date().getFullYear(),
  paymentRef: '',
  bankName: '',
  notes: '',
  status: 'paid',
}

function getFiltersFromQuery() {
  const params = new URLSearchParams(window.location.search)
  const year = Number(params.get('year'))
  const month = Number(params.get('month'))
  const now = new Date()
  return {
    year: year >= 2000 && year <= 2100 ? year : now.getFullYear(),
    month: month >= 1 && month <= 12 ? month : 0,
  }
}

function syncFiltersQuery(year, month) {
  const url = new URL(window.location.href)
  url.searchParams.set('year', String(year))
  if (month) url.searchParams.set('month', String(month))
  else url.searchParams.delete('month')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function formatDisplayDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function PaymentFormFields({ form, setForm }) {
  return (
    <>
      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">Payment Date <span className="req">*</span></label>
          <input type="date" className="form-control" required value={form.paymentDate} onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Amount (PKR) <span className="req">*</span></label>
          <input type="number" className="form-control" step="0.01" min="1" required value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Tax Period Month <span className="req">*</span></label>
          <select className="form-select" required value={form.periodMonth} onChange={(e) => setForm((p) => ({ ...p, periodMonth: Number(e.target.value) }))}>
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Tax Period Year <span className="req">*</span></label>
          <select className="form-select" required value={form.periodYear} onChange={(e) => setForm((p) => ({ ...p, periodYear: Number(e.target.value) }))}>
            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">PSID / CPR Number</label>
          <input type="text" className="form-control" placeholder="e.g. 12345678" value={form.paymentRef} onChange={(e) => setForm((p) => ({ ...p, paymentRef: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Bank Name</label>
          <input type="text" className="form-control" placeholder="e.g. HBL, UBL" value={form.bankName} onChange={(e) => setForm((p) => ({ ...p, bankName: e.target.value }))} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Status</label>
        <select className="form-select" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="pending">Pending</option>
        </select>
      </div>
      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea className="form-control" rows={2} placeholder="Any additional notes..." value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
      </div>
    </>
  )
}

function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="tr-modal-header" style={{ background: 'var(--primary)', color: '#fff' }}>
          <div className="tr-modal-header-row">
            <div className="tr-modal-title">{title}</div>
            <button type="button" className="tr-modal-close" onClick={onClose} aria-label="Close">&times;</button>
          </div>
        </div>
        {children}
        {footer}
      </div>
    </div>
  )
}

export default function FbrPaymentsPage({ user }) {
  const canAccess = canViewPage(user, 'fbr_payments')
  const initial = getFiltersFromQuery()
  const [filterYear, setFilterYear] = useState(initial.year)
  const [filterMonth, setFilterMonth] = useState(initial.month)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [editPayment, setEditPayment] = useState(null)
  const [addForm, setAddForm] = useState(EMPTY_FORM)

  const load = useCallback(async (year, month) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchFbrPaymentsPage({ year, month: month || undefined })
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load FBR payments.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const filters = getFiltersFromQuery()
    setFilterYear(filters.year)
    setFilterMonth(filters.month)
    load(filters.year, filters.month)
  }, [canAccess, load])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function applyFilters(year, month) {
    setFilterYear(year)
    setFilterMonth(month)
    syncFiltersQuery(year, month)
    load(year, month)
  }

  function buildPayload(form) {
    return {
      paymentDate: form.paymentDate,
      periodMonth: Number(form.periodMonth),
      periodYear: Number(form.periodYear),
      amount: Number(form.amount),
      paymentRef: form.paymentRef || null,
      bankName: form.bankName || null,
      notes: form.notes || null,
      status: form.status,
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await createFbrPayment(buildPayload(addForm))
      showToast(result.message)
      setShowAdd(false)
      setAddForm(EMPTY_FORM)
      await load(filterYear, filterMonth)
    } catch (err) {
      showToast(err.message || 'Failed to save payment.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!editPayment) return
    setSaving(true)
    try {
      const result = await updateFbrPayment(editPayment.id, buildPayload(editPayment))
      showToast(result.message)
      setEditPayment(null)
      await load(filterYear, filterMonth)
    } catch (err) {
      showToast(err.message || 'Failed to update payment.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this payment record?')) return
    try {
      const result = await deleteFbrPayment(id)
      showToast(result.message, 'warning')
      await load(filterYear, filterMonth)
    } catch (err) {
      showToast(err.message || 'Failed to delete payment.', 'error')
    }
  }

  if (!canAccess) {
    return <div className="card" style={{ padding: 24 }}><p>You do not have permission to view FBR tax payments.</p></div>
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading FBR tax payments...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const summary = data?.summary ?? {}
  const payments = data?.payments ?? []
  const monthly = data?.monthlyOverview ?? []
  const balancePositive = (summary.balance ?? 0) >= 0

  return (
    <div className="fbr-payments-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>
            <i className="fa-solid fa-landmark" style={{ color: 'var(--primary)', marginRight: 8 }} />
            FBR Tax Payments
          </h2>
          <p className="text-muted text-sm mt-1">Track income tax payments submitted to FBR</p>
        </div>
        {data?.canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <i className="fa-solid fa-plus" /> Add Payment
          </button>
        )}
      </div>

      <div className="stats-grid mb-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-icon green"><i className="fa-solid fa-circle-check" /></div>
          <div className="stat-label">Total Paid {filterYear}</div>
          <div className="stat-value" style={{ fontSize: 17 }}>{formatMoney(summary.totalPaid)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><i className="fa-solid fa-receipt" /></div>
          <div className="stat-label">Total Recorded</div>
          <div className="stat-value" style={{ fontSize: 17 }}>{formatMoney(summary.totalRecorded)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon teal"><i className="fa-solid fa-building-columns" /></div>
          <div className="stat-label">Payroll Tax {filterYear}</div>
          <div className="stat-value" style={{ fontSize: 17 }}>{formatMoney(summary.payrollTaxTotal)}</div>
        </div>
        <div className="stat-card">
          <div className={`stat-icon ${balancePositive ? 'green' : 'red'}`}><i className="fa-solid fa-scale-balanced" /></div>
          <div className="stat-label">Balance</div>
          <div className="stat-value" style={{ fontSize: 17, color: balancePositive ? 'var(--success)' : 'var(--danger)' }}>
            {formatMoney(summary.balance)}
          </div>
        </div>
      </div>

      <div className="card mb-3">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title">Monthly Overview — {filterYear}</div>
          <select
            className="form-select"
            style={{ width: 'auto' }}
            value={filterYear}
            onChange={(e) => applyFilters(Number(e.target.value), 0)}
          >
            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <div style={{ padding: '16px 20px' }}>
          <div className="fbr-month-card">
            {monthly.map((m) => (
              <div
                key={m.month}
                className={`fbr-card ${m.cardClass}`}
                onClick={() => applyFilters(filterYear, m.month)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters(filterYear, m.month)}
              >
                <div className="fbr-card-title">{m.monthLabel}</div>
                <div className="fbr-card-line">Payroll Tax: {formatMoney(m.payrollTax)}</div>
                <div className="fbr-card-line" style={{ color: m.fbrPaid > 0 ? 'var(--success)' : 'var(--gray-400)' }}>
                  Paid to FBR: {formatMoney(m.fbrPaid)}
                </div>
                {m.payrollTax > 0 && (
                  <div className="fbr-card-diff" style={{ color: m.difference >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {m.difference >= 0 ? '✓ Paid' : `⚠ PKR ${Math.abs(m.difference).toLocaleString()} due`}
                  </div>
                )}
                {!m.hasRecord && <div className="fbr-card-line" style={{ marginTop: 4 }}>No record</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title">Payment Records</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filterMonth || ''}
              onChange={(e) => applyFilters(filterYear, Number(e.target.value))}
            >
              <option value="">All Months</option>
              {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
            {filterMonth > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => applyFilters(filterYear, 0)}>Clear</button>
            )}
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Payment Date</th>
                <th>Period</th>
                <th>Amount</th>
                <th>Payment Ref (PSID/CPR)</th>
                <th>Bank</th>
                <th>Status</th>
                <th>Notes</th>
                <th>Added By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 500 }}>{formatDisplayDate(p.paymentDate)}</td>
                  <td>{p.periodLabel}</td>
                  <td className="amount-cell">{formatMoney(p.amount)}</td>
                  <td className="ref-cell">{p.paymentRef || '—'}</td>
                  <td style={{ fontSize: 13 }}>{p.bankName || '—'}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[p.status] ?? 'badge-gray'}`}>
                      {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                    </span>
                  </td>
                  <td className="notes-cell" title={p.notes || ''}>{p.notes || '—'}</td>
                  <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>{p.addedByName || '—'}</td>
                  <td>
                    {data?.canManage && (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => setEditPayment({
                            ...p,
                            paymentDate: String(p.paymentDate).slice(0, 10),
                            amount: String(p.amount),
                          })}
                        >
                          <i className="fa-solid fa-pen" />
                        </button>
                        <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDelete(p.id)}>
                          <i className="fa-solid fa-trash" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>
                    No payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add FBR Tax Payment"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="add-fbr-payment-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" /> Save Payment
            </button>
          </div>
        )}
      >
        <form id="add-fbr-payment-form" onSubmit={handleCreate}>
          <div className="tr-modal-body">
            <PaymentFormFields form={addForm} setForm={setAddForm} />
          </div>
        </form>
      </Modal>

      <Modal
        open={!!editPayment}
        onClose={() => setEditPayment(null)}
        title="Edit FBR Tax Payment"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setEditPayment(null)}>Cancel</button>
            <button type="submit" form="edit-fbr-payment-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" /> Update
            </button>
          </div>
        )}
      >
        {editPayment && (
          <form id="edit-fbr-payment-form" onSubmit={handleUpdate}>
            <div className="tr-modal-body">
              <PaymentFormFields form={editPayment} setForm={setEditPayment} />
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
