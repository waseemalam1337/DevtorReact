import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import { fetchCompanyPolicy, saveCompanyPolicy } from '../services/companyPolicyApi'
import { canViewPage } from '../utils/permissions'
import '../styles/company-policy-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

const TARDY_TYPE_OPTIONS = [
  { value: 'warning', label: 'Warning Only' },
  { value: 'deduction', label: 'Deduction Only' },
  { value: 'both', label: 'Warning + Deduction' },
]

const RULE_ACTION_OPTIONS = [
  { value: 'warning', label: 'Issue Warning Only' },
  { value: 'half_day_deduction', label: 'Deduct Half Day Salary' },
  { value: 'full_day_deduction', label: 'Deduct Full Day Salary' },
  { value: 'deduction', label: 'Deduct (per unit setting)' },
]

const DEDUCTION_UNIT_OPTIONS = [
  { value: 'fixed', label: 'Fixed Amount per Occurrence' },
  { value: 'hourly', label: 'Hourly Rate × Minutes Late' },
  { value: 'half_day', label: 'Half Day Salary Deduction' },
  { value: 'full_day', label: 'Full Day Salary Deduction' },
]

const TABS = [
  { id: 'policy', label: '⚙️ Policy Rules' },
  { id: 'violations', label: '🚨 Violations' },
  { id: 'summary', label: '📊 Monthly Summary' },
]

function getTabFromQuery() {
  const tab = new URLSearchParams(window.location.search).get('tab')
  return TABS.some((t) => t.id === tab) ? tab : 'policy'
}

function syncTabQuery(tab) {
  const url = new URL(window.location.href)
  if (tab && tab !== 'policy') url.searchParams.set('tab', tab)
  else url.searchParams.delete('tab')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function formatDisplayDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatMonthYear() {
  return new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

function formatCurrency(amount) {
  if (!amount || amount <= 0) return '—'
  return `PKR ${Number(amount).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function countColor(count) {
  if (count >= 6) return 'danger'
  if (count >= 3) return 'warning'
  return 'neutral'
}

function ToggleSwitch({ checked, onChange, label, className = '' }) {
  return (
    <label className={`toggle-switch ${className}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" />
      {label && <span className={typeof label === 'string' && label.length > 20 ? 'toggle-label-md' : 'toggle-label-sm'}>{label}</span>}
    </label>
  )
}

function RuleRow({ rule, onChange, onRemove }) {
  return (
    <div className="rule-row">
      <div className="rule-count-wrap">
        <span className="rule-count-label">At</span>
        <input
          type="number"
          className="form-control"
          value={rule.count}
          min="1"
          placeholder="#"
          onChange={(e) => onChange({ ...rule, count: Number(e.target.value) || 0 })}
        />
        <span className="rule-count-label">times</span>
      </div>
      <select
        className="form-select"
        value={rule.action}
        onChange={(e) => onChange({ ...rule, action: e.target.value })}
      >
        {RULE_ACTION_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <input
        type="text"
        className="form-control"
        value={rule.label}
        placeholder="Label e.g. 1st Warning"
        onChange={(e) => onChange({ ...rule, label: e.target.value })}
      />
      <button type="button" className="rule-remove-btn" onClick={onRemove} aria-label="Remove rule">×</button>
    </div>
  )
}

function policyFromResponse(data) {
  const p = data?.policy ?? {}
  return {
    tardyEnabled: p.tardyEnabled ?? true,
    tardyGraceMinutes: p.tardyGraceMinutes ?? 15,
    tardyType: p.tardyType ?? 'warning',
    leaveEarlyEnabled: p.leaveEarlyEnabled ?? true,
    leaveEarlyMinutes: p.leaveEarlyMinutes ?? 15,
    leaveEarlyType: p.leaveEarlyType ?? 'warning',
    deductionUnit: p.deductionUnit ?? 'fixed',
    deductionFixedAmount: p.deductionFixedAmount ?? 0,
    deductionHourlyRate: p.deductionHourlyRate ?? 0,
    tardyRules: (p.tardyRules ?? []).map((r) => ({ ...r })),
    leaveEarlyRules: (p.leaveEarlyRules ?? []).map((r) => ({ ...r })),
    halfDayHours: p.halfDayHours ?? 4,
    fullDayHours: p.fullDayHours ?? 7,
    overtimeEnabled: p.overtimeEnabled ?? false,
    overtimeAfterMinutes: p.overtimeAfterMinutes ?? 30,
    overtimeRate: p.overtimeRate ?? 1.5,
    shortLeaveEnabled: p.shortLeaveEnabled ?? true,
    shortLeaveMaxHours: p.shortLeaveMaxHours ?? 2,
    shortLeavePerMonth: p.shortLeavePerMonth ?? 2,
    notifyEmployeeTardy: p.notifyEmployeeTardy ?? true,
    notifyHrTardy: p.notifyHrTardy ?? true,
  }
}

export default function CompanyPolicyPage({ user }) {
  const canAccess = canViewPage(user, 'company_policy')
  const [data, setData] = useState(null)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState(getTabFromQuery)

  const loadPolicy = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchCompanyPolicy()
      setData(result)
      setForm(policyFromResponse(result))
    } catch (err) {
      setError(err.message || 'Failed to load company policy.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    loadPolicy()
  }, [canAccess, loadPolicy])

  const violationCount = data?.violations?.length ?? 0

  const tabs = useMemo(() => TABS.map((tab) => ({
    ...tab,
    label: tab.id === 'violations' ? `🚨 Violations (${violationCount})` : tab.label,
  })), [violationCount])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleTabChange(tab) {
    setActiveTab(tab)
    syncTabQuery(tab)
  }

  function updateForm(patch) {
    setForm((prev) => ({ ...prev, ...patch }))
  }

  function addRule(type) {
    const key = type === 'tardy' ? 'tardyRules' : 'leaveEarlyRules'
    updateForm({
      [key]: [...form[key], { count: 1, action: 'warning', label: '' }],
    })
  }

  function updateRule(type, index, rule) {
    const key = type === 'tardy' ? 'tardyRules' : 'leaveEarlyRules'
    const rules = [...form[key]]
    rules[index] = rule
    updateForm({ [key]: rules })
  }

  function removeRule(type, index) {
    const key = type === 'tardy' ? 'tardyRules' : 'leaveEarlyRules'
    updateForm({ [key]: form[key].filter((_, i) => i !== index) })
  }

  async function handleSave(event) {
    event.preventDefault()
    if (!data?.canManage || !form) return

    setSaving(true)
    try {
      const result = await saveCompanyPolicy(form)
      setData(result)
      setForm(policyFromResponse(result))
      showToast('Company policy saved successfully.')
    } catch (err) {
      showToast(err.message || 'Failed to save company policy.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to view company policy.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading company policy...</div>
  }

  if (error && !data) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>{error}</p>
      </div>
    )
  }

  if (!form) return null

  const showFixedDeduction = form.deductionUnit === 'fixed'
  const showHourlyDeduction = form.deductionUnit === 'hourly'

  return (
    <div className="company-policy-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3">
        <div>
          <h2>Company Attendance Policy</h2>
          <p className="text-muted text-sm mt-1">Configure tardy, leave early, deductions and escalation rules</p>
        </div>
      </div>

      {data?.needsUpgrade && (
        <div className="upgrade-banner">
          <strong>⚠ Run upgrade_v2_6.sql</strong> to enable company policy management.
        </div>
      )}

      <div className="policy-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`policy-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => handleTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'policy' && (
        <form onSubmit={handleSave}>
          <div className="policy-section">
            <div className="policy-section-header">
              <i className="fa-solid fa-clock" style={{ color: 'var(--warning)' }} />
              <div className="policy-section-title">Tardy (Late Arrival) Policy</div>
              <ToggleSwitch
                className="header-toggle"
                checked={form.tardyEnabled}
                onChange={(v) => updateForm({ tardyEnabled: v })}
                label="Enabled"
              />
            </div>
            <div className="policy-section-body">
              <div className="policy-grid" style={{ marginBottom: 16 }}>
                <div className="form-group">
                  <label className="form-label">Grace Period (minutes)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.tardyGraceMinutes}
                    min="0"
                    max="120"
                    onChange={(e) => updateForm({ tardyGraceMinutes: Number(e.target.value) })}
                  />
                  <div className="field-hint">Employee is not marked tardy within this window</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Action Type</label>
                  <select
                    className="form-select"
                    value={form.tardyType}
                    onChange={(e) => updateForm({ tardyType: e.target.value })}
                  >
                    {TARDY_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="escalation-title">Escalation Rules — Monthly Tardy Count</div>
              <div className="escalation-hint">Define what action to take when an employee reaches a tardy count threshold in a month</div>
              {form.tardyRules.map((rule, index) => (
                <RuleRow
                  key={`tardy-${index}`}
                  rule={rule}
                  onChange={(r) => updateRule('tardy', index, r)}
                  onRemove={() => removeRule('tardy', index)}
                />
              ))}
              <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 6 }} onClick={() => addRule('tardy')}>
                <i className="fa-solid fa-plus" /> Add Rule
              </button>
            </div>
          </div>

          <div className="policy-section">
            <div className="policy-section-header">
              <i className="fa-solid fa-person-walking-arrow-right" style={{ color: 'var(--primary)' }} />
              <div className="policy-section-title">Leave Early Policy</div>
              <ToggleSwitch
                className="header-toggle"
                checked={form.leaveEarlyEnabled}
                onChange={(v) => updateForm({ leaveEarlyEnabled: v })}
                label="Enabled"
              />
            </div>
            <div className="policy-section-body">
              <div className="policy-grid" style={{ marginBottom: 16 }}>
                <div className="form-group">
                  <label className="form-label">Leave Early Threshold (minutes)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.leaveEarlyMinutes}
                    min="1"
                    max="120"
                    onChange={(e) => updateForm({ leaveEarlyMinutes: Number(e.target.value) })}
                  />
                  <div className="field-hint">Clocking out this many minutes before shift end counts as LE</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Action Type</label>
                  <select
                    className="form-select"
                    value={form.leaveEarlyType}
                    onChange={(e) => updateForm({ leaveEarlyType: e.target.value })}
                  >
                    {TARDY_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="escalation-title">Escalation Rules — Monthly Leave Early Count</div>
              {form.leaveEarlyRules.map((rule, index) => (
                <RuleRow
                  key={`le-${index}`}
                  rule={rule}
                  onChange={(r) => updateRule('le', index, r)}
                  onRemove={() => removeRule('le', index)}
                />
              ))}
              <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 6 }} onClick={() => addRule('le')}>
                <i className="fa-solid fa-plus" /> Add Rule
              </button>
            </div>
          </div>

          <div className="policy-section">
            <div className="policy-section-header">
              <i className="fa-solid fa-money-bill-wave" style={{ color: 'var(--danger)' }} />
              <div className="policy-section-title">Deduction Settings</div>
            </div>
            <div className="policy-section-body">
              <div className="policy-grid" style={{ marginBottom: 16 }}>
                <div className="form-group">
                  <label className="form-label">Deduction Unit</label>
                  <select
                    className="form-select"
                    value={form.deductionUnit}
                    onChange={(e) => updateForm({ deductionUnit: e.target.value })}
                  >
                    {DEDUCTION_UNIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                {showFixedDeduction && (
                  <div className="form-group">
                    <label className="form-label">Fixed Amount (PKR)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={form.deductionFixedAmount}
                      min="0"
                      step="0.01"
                      onChange={(e) => updateForm({ deductionFixedAmount: Number(e.target.value) })}
                    />
                  </div>
                )}
                {showHourlyDeduction && (
                  <div className="form-group">
                    <label className="form-label">Hourly Rate (PKR)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={form.deductionHourlyRate}
                      min="0"
                      step="0.01"
                      onChange={(e) => updateForm({ deductionHourlyRate: Number(e.target.value) })}
                    />
                  </div>
                )}
              </div>
              <div className="policy-grid-2">
                <div className="form-group">
                  <label className="form-label">Half Day — Minimum Hours</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.halfDayHours}
                    min="0"
                    max="12"
                    step="0.5"
                    onChange={(e) => updateForm({ halfDayHours: Number(e.target.value) })}
                  />
                  <div className="field-hint">Below this is absent; at or above is half day</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Full Day — Minimum Hours</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.fullDayHours}
                    min="0"
                    max="24"
                    step="0.5"
                    onChange={(e) => updateForm({ fullDayHours: Number(e.target.value) })}
                  />
                  <div className="field-hint">Hours needed to qualify as a full working day</div>
                </div>
              </div>
            </div>
          </div>

          <div className="policy-section">
            <div className="policy-section-header">
              <i className="fa-solid fa-hourglass-half" style={{ color: 'var(--success)' }} />
              <div className="policy-section-title">Overtime Policy</div>
              <ToggleSwitch
                className="header-toggle"
                checked={form.overtimeEnabled}
                onChange={(v) => updateForm({ overtimeEnabled: v })}
                label="Enabled"
              />
            </div>
            <div className="policy-section-body">
              <div className="policy-grid">
                <div className="form-group">
                  <label className="form-label">Count OT After (minutes past shift end)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.overtimeAfterMinutes}
                    min="0"
                    onChange={(e) => updateForm({ overtimeAfterMinutes: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">OT Rate Multiplier</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.overtimeRate}
                    min="1"
                    max="5"
                    step="0.1"
                    onChange={(e) => updateForm({ overtimeRate: Number(e.target.value) })}
                  />
                  <div className="field-hint">e.g. 1.5 = 1.5× normal hourly rate</div>
                </div>
              </div>
            </div>
          </div>

          <div className="policy-section">
            <div className="policy-section-header">
              <i className="fa-solid fa-calendar-minus" style={{ color: 'var(--primary)' }} />
              <div className="policy-section-title">Short Leave Policy</div>
              <ToggleSwitch
                className="header-toggle"
                checked={form.shortLeaveEnabled}
                onChange={(v) => updateForm({ shortLeaveEnabled: v })}
                label="Enabled"
              />
            </div>
            <div className="policy-section-body">
              <div className="policy-grid-2">
                <div className="form-group">
                  <label className="form-label">Max Duration (hours per short leave)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.shortLeaveMaxHours}
                    min="0.5"
                    max="4"
                    step="0.5"
                    onChange={(e) => updateForm({ shortLeaveMaxHours: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Allowed per Month</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.shortLeavePerMonth}
                    min="0"
                    max="10"
                    onChange={(e) => updateForm({ shortLeavePerMonth: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="policy-section">
            <div className="policy-section-header">
              <i className="fa-solid fa-bell" style={{ color: 'var(--primary)' }} />
              <div className="policy-section-title">Notifications</div>
            </div>
            <div className="policy-section-body">
              <div className="notifications-list">
                <ToggleSwitch
                  checked={form.notifyEmployeeTardy}
                  onChange={(v) => updateForm({ notifyEmployeeTardy: v })}
                  label="Notify employee when marked tardy or leave early"
                />
                <ToggleSwitch
                  checked={form.notifyHrTardy}
                  onChange={(v) => updateForm({ notifyHrTardy: v })}
                  label="Send daily tardy/LE summary to HR Manager"
                />
              </div>
            </div>
          </div>

          {data?.canManage && (
            <div className="save-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <i className="fa-solid fa-floppy-disk" />
                {saving ? ' Saving...' : ' Save Policy'}
              </button>
            </div>
          )}
        </form>
      )}

      {activeTab === 'violations' && (
        violationCount === 0 ? (
          <div className="card empty-state">
            <i className="fa-solid fa-shield-check success" />
            No violations recorded this month.
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="violations-card-header">
              Violations — {formatMonthYear()} ({violationCount} total)
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Minutes</th>
                    <th>Action</th>
                    <th>Deduction</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {data.violations.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{v.employeeName}</div>
                        <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>
                          {v.employeeNo || ''}{v.employeeNo && v.departmentName ? ' · ' : ''}{v.departmentName || ''}
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{formatDisplayDate(v.violationDate)}</td>
                      <td>
                        <span className={`violation-badge ${v.violationType === 'tardy' ? 'v-tardy' : 'v-le'}`}>
                          {v.violationType === 'tardy' ? '⏰ Tardy' : '🚪 Leave Early'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>{v.minutes} min</td>
                      <td>
                        <span className={`badge ${
                          v.actionTaken === 'warning' ? 'badge-amber'
                            : v.actionTaken === 'deduction' ? 'badge-red' : 'badge-gray'
                        }`}
                        >
                          {v.actionTaken ? v.actionTaken.charAt(0).toUpperCase() + v.actionTaken.slice(1) : '—'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--danger)' }}>
                        {formatCurrency(v.deductionAmount)}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--gray-500)', maxWidth: 150 }}>{v.notes || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {activeTab === 'summary' && (
        (data?.monthlySummary?.length ?? 0) === 0 ? (
          <div className="card empty-state">
            <i className="fa-solid fa-chart-bar" />
            No data for {formatMonthYear()}.
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="summary-card-header">Monthly Summary — {formatMonthYear()}</div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Tardy Count</th>
                    <th>Leave Early Count</th>
                    <th>Total Deductions</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.monthlySummary.map((row) => (
                    <tr key={row.userId}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{row.employeeName}</div>
                        <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>
                          {row.employeeNo || ''}{row.employeeNo && row.departmentName ? ' · ' : ''}{row.departmentName || ''}
                        </div>
                      </td>
                      <td>
                        <span className={`summary-count ${countColor(row.tardyCount)}`}>{row.tardyCount}</span>
                        {row.tardyRuleLabel && <div className="summary-rule-label">{row.tardyRuleLabel}</div>}
                      </td>
                      <td>
                        <span className={`summary-count ${countColor(row.leaveEarlyCount)}`}>{row.leaveEarlyCount}</span>
                        {row.leaveEarlyRuleLabel && <div className="summary-rule-label">{row.leaveEarlyRuleLabel}</div>}
                      </td>
                      <td style={{ fontFamily: 'var(--mono)', color: row.totalDeductions > 0 ? 'var(--danger)' : 'var(--gray-400)' }}>
                        {formatCurrency(row.totalDeductions)}
                      </td>
                      <td>
                        {row.status === 'action_required' && <span className="badge badge-red">Action Required</span>}
                        {row.status === 'warning' && <span className="badge badge-amber">Warning Issued</span>}
                        {row.status === 'good' && <span className="badge badge-green">Good Standing</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  )
}
