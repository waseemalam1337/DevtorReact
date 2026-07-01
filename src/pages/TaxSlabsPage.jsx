import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import {
  addTaxSlab,
  defaultFiscalYearLabel,
  deleteTaxSlab,
  deleteTaxSlabsFiscalYear,
  downloadTaxSlabsSampleCsv,
  fetchTaxSlabsPage,
  uploadTaxSlabsCsv,
} from '../services/taxSlabsApi'
import { formatMoney } from '../utils/formatters'
import { canViewPage } from '../utils/permissions'
import '../styles/time-requests-admin-page.css'
import '../styles/company-settings-page.css'
import '../styles/fbr-payments-page.css'

function getFyFromQuery() {
  return new URLSearchParams(window.location.search).get('fy') || ''
}

function syncFyQuery(fy) {
  const url = new URL(window.location.href)
  if (fy) url.searchParams.set('fy', fy)
  else url.searchParams.delete('fy')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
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

function formatIncome(value) {
  if (value === null || value === undefined) return null
  return formatMoney(value)
}

export default function TaxSlabsPage({ user }) {
  const canAccess = canViewPage(user, 'tax_slabs')
  const [selectedFy, setSelectedFy] = useState(getFyFromQuery())
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [uploadFy, setUploadFy] = useState(defaultFiscalYearLabel())
  const [uploadFile, setUploadFile] = useState(null)
  const [addForm, setAddForm] = useState({
    fiscalYear: '',
    minIncome: '',
    maxIncome: '',
    fixedTax: '0',
    rate: '0',
  })

  const load = useCallback(async (fy) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchTaxSlabsPage(fy || undefined)
      setData(result)
      setSelectedFy(result.selectedFiscalYear)
      syncFyQuery(result.selectedFiscalYear)
      setAddForm((prev) => ({ ...prev, fiscalYear: result.selectedFiscalYear }))
    } catch (err) {
      setError(err.message || 'Failed to load tax slabs.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    load(getFyFromQuery())
  }, [canAccess, load])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function selectFy(fy) {
    setSelectedFy(fy)
    syncFyQuery(fy)
    load(fy)
  }

  async function handleUpload(e) {
    e.preventDefault()
    if (!uploadFile) {
      showToast('Please select a CSV file.', 'error')
      return
    }
    setSaving(true)
    try {
      const result = await uploadTaxSlabsCsv(uploadFy, uploadFile)
      showToast(result.message)
      setShowUpload(false)
      setUploadFile(null)
      await load(uploadFy)
    } catch (err) {
      showToast(err.message || 'Failed to upload CSV.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await addTaxSlab({
        fiscalYear: addForm.fiscalYear,
        minIncome: Number(addForm.minIncome),
        maxIncome: addForm.maxIncome !== '' ? Number(addForm.maxIncome) : null,
        fixedTax: Number(addForm.fixedTax),
        rate: Number(addForm.rate),
      })
      showToast(result.message)
      setShowAdd(false)
      await load(addForm.fiscalYear)
    } catch (err) {
      showToast(err.message || 'Failed to add slab.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteSlab(id) {
    if (!window.confirm('Delete this slab?')) return
    try {
      const result = await deleteTaxSlab(id)
      showToast(result.message, 'warning')
      await load(selectedFy)
    } catch (err) {
      showToast(err.message || 'Failed to delete slab.', 'error')
    }
  }

  async function handleDeleteYear() {
    if (!window.confirm(`Delete all FY ${selectedFy} slabs?`)) return
    try {
      const result = await deleteTaxSlabsFiscalYear(selectedFy)
      showToast(result.message, 'warning')
      await load('')
    } catch (err) {
      showToast(err.message || 'Failed to delete fiscal year.', 'error')
    }
  }

  if (!canAccess) {
    return <div className="card" style={{ padding: 24 }}><p>You do not have permission to view tax slabs.</p></div>
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading tax slabs...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const slabs = data?.slabs ?? []
  const fiscalYears = data?.fiscalYears ?? []
  const fyList = fiscalYears.length
    ? fiscalYears
    : (selectedFy ? [selectedFy] : [])

  return (
    <div className="time-requests-admin-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>Tax Slabs</h2>
          <p className="text-muted text-sm mt-1">Manage FBR income tax slabs per fiscal year for payroll calculations</p>
        </div>
        {data?.tableReady && data?.canManage && (
          <button type="button" className="btn btn-primary" onClick={() => { setUploadFy(defaultFiscalYearLabel()); setShowUpload(true) }}>
            <i className="fa-solid fa-upload" /> Upload CSV
          </button>
        )}
      </div>

      {!data?.tableReady && (
        <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 'var(--radius-lg)', padding: '16px 20px', display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 20 }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ color: '#f59e0b', fontSize: 20, flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 600, color: '#b45309' }}>Database setup required</div>
            <div style={{ fontSize: 13, color: '#92400e', marginTop: 2 }}>
              The <code>tax_slabs</code> table is missing. Please run <strong>upgrade_v1_9.sql</strong> in phpMyAdmin.
            </div>
          </div>
        </div>
      )}

      {data?.tableReady && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--gray-600)' }}>Fiscal Year:</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {fyList.map((fy) => (
                <button
                  key={fy}
                  type="button"
                  className={`btn btn-sm ${fy === selectedFy ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => selectFy(fy)}
                >
                  {fy}
                </button>
              ))}
              {data?.canManage && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAdd(true)}>
                  <i className="fa-solid fa-plus" /> Add Slab
                </button>
              )}
            </div>
            {slabs.length > 0 && data?.canManage && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginLeft: 'auto', color: 'var(--danger)', borderColor: 'var(--danger)' }}
                onClick={handleDeleteYear}
              >
                <i className="fa-solid fa-trash" /> Delete FY {selectedFy}
              </button>
            )}
          </div>

          {slabs.length > 0 ? (
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--gray-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>FY {selectedFy} — {slabs.length} Slabs</div>
                <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>Annual income brackets (PKR)</div>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Min Annual Income</th>
                      <th>Max Annual Income</th>
                      <th>Fixed Tax</th>
                      <th>Rate on Excess</th>
                      {data?.canManage && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {slabs.map((slab, index) => (
                      <tr key={slab.id}>
                        <td style={{ color: 'var(--gray-400)', fontSize: 12 }}>{index + 1}</td>
                        <td>{formatIncome(slab.minIncome)}</td>
                        <td>
                          {slab.maxIncome != null
                            ? formatIncome(slab.maxIncome)
                            : <span className="text-muted text-sm">No limit</span>}
                        </td>
                        <td>{formatIncome(slab.fixedTax)}</td>
                        <td>{slab.displayRate}%</td>
                        {data?.canManage && (
                          <td>
                            <button type="button" className="btn btn-outline btn-xs" style={{ color: 'var(--danger)' }} onClick={() => handleDeleteSlab(slab.id)}>
                              <i className="fa-solid fa-trash" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)', marginBottom: 20 }}>
              <i className="fa-solid fa-landmark" style={{ fontSize: 32, display: 'block', marginBottom: 12 }} />
              No slabs for FY {selectedFy}. Upload a CSV or add manually.
            </div>
          )}

          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 8 }}>
              <i className="fa-solid fa-file-csv" style={{ color: 'var(--primary)', marginRight: 6 }} />
              CSV Format
            </div>
            <p style={{ fontSize: 13, color: 'var(--gray-600)', marginBottom: 8 }}>
              4 columns + header row. Income = annual PKR. Rate = plain % (e.g. 12.5 for 12.5%).
            </p>
            <div style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius)', padding: '10px 14px', fontFamily: 'var(--mono)', fontSize: 12, lineHeight: 1.9 }}>
              min_income,max_income,fixed_tax,rate<br />
              0,600000,0,0<br />
              600001,1200000,0,2.5<br />
              1200001,2400000,15000,12.5<br />
              2400001,3600000,165000,20<br />
              3600001,6000000,405000,25<br />
              6000001,,1005000,35
            </div>
            <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 6 }}>
              Leave <code>max_income</code> blank for the top bracket (no upper limit).
            </div>
            <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 10 }} onClick={() => downloadTaxSlabsSampleCsv().catch((err) => showToast(err.message, 'error'))}>
              <i className="fa-solid fa-download" /> Download Sample CSV
            </button>
          </div>
        </>
      )}

      <Modal
        open={showUpload}
        onClose={() => setShowUpload(false)}
        title="Upload Tax Slabs CSV"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowUpload(false)}>Cancel</button>
            <button type="submit" form="upload-tax-slabs-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-upload" /> Upload & Replace
            </button>
          </div>
        )}
      >
        <form id="upload-tax-slabs-form" onSubmit={handleUpload}>
          <div className="tr-modal-body">
            <div className="form-group">
              <label className="form-label">Fiscal Year <span className="req">*</span></label>
              <input type="text" className="form-control" required value={uploadFy} onChange={(e) => setUploadFy(e.target.value)} placeholder="e.g. 2025-26" />
              <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 3 }}>Existing slabs for this year will be replaced.</div>
            </div>
            <div className="form-group">
              <label className="form-label">CSV File <span className="req">*</span></label>
              <input type="file" accept=".csv" className="form-control" required onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)} />
            </div>
            <div style={{ background: 'var(--primary-light)', borderRadius: 'var(--radius)', padding: '10px 14px', fontSize: 12.5, color: 'var(--primary)' }}>
              <strong>Columns:</strong> min_income, max_income, fixed_tax, rate · Rate = plain % (e.g. 12.5)
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Tax Slab"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="add-tax-slab-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-plus" /> Add Slab
            </button>
          </div>
        )}
      >
        <form id="add-tax-slab-form" onSubmit={handleAdd}>
          <div className="tr-modal-body">
            <div className="form-grid-2">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Fiscal Year <span className="req">*</span></label>
                <input type="text" className="form-control" required value={addForm.fiscalYear} onChange={(e) => setAddForm((p) => ({ ...p, fiscalYear: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Min Income (PKR) <span className="req">*</span></label>
                <input type="number" className="form-control" required placeholder="0" value={addForm.minIncome} onChange={(e) => setAddForm((p) => ({ ...p, minIncome: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Income (PKR)</label>
                <input type="number" className="form-control" placeholder="Blank = no limit" value={addForm.maxIncome} onChange={(e) => setAddForm((p) => ({ ...p, maxIncome: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Fixed Tax (PKR) <span className="req">*</span></label>
                <input type="number" className="form-control" required value={addForm.fixedTax} onChange={(e) => setAddForm((p) => ({ ...p, fixedTax: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Rate % <span className="req">*</span></label>
                <input type="number" step="0.01" className="form-control" required value={addForm.rate} onChange={(e) => setAddForm((p) => ({ ...p, rate: e.target.value }))} />
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
