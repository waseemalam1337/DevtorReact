import { useEffect, useMemo, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import { fetchAttendanceDetail } from '../services/attendanceApi'
import { diffSec } from '../utils/attendanceTimeline'
import {
  buildEmployeeDayDetailItems,
  computeModalNetSeconds,
  findMatchedForced,
  fmtSec,
  formatDetailTime,
  getBreakBadgeClass,
  getBreakTypeColor,
  isDeductibleBreak,
  sessionDurationSec,
  ucFirst,
} from '../utils/myAttendanceDayDetail'

function SessionRow({ session, forcedEntries, isActive }) {
  const matchedForced = findMatchedForced(session, forcedEntries)
  const wasForced = Boolean(matchedForced)
  const duration = sessionDurationSec(session, matchedForced, isActive)

  return (
    <div className={`my-att-day-row${wasForced ? ' my-att-day-row-forced' : ''}`}>
      <div>
        <div className="my-att-day-row-title">
          Session {session.num}
          {wasForced && (
            <span className="my-att-day-forced-tag">
              <i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> HR forced
            </span>
          )}
        </div>
        <div className="my-att-day-row-times">
          {formatDetailTime(session.from)} →{' '}
          {session.to ? (
            formatDetailTime(session.to)
          ) : wasForced ? (
            <span className="my-att-day-forced-time">{formatDetailTime(matchedForced.break_start)}</span>
          ) : (
            <span className="text-success">Active</span>
          )}
        </div>
      </div>
      <span className={`my-att-day-row-dur${wasForced ? ' forced' : ''}`}>
        {duration === null ? 'Ongoing' : fmtSec(duration)}
      </span>
    </div>
  )
}

function ForcedRow({ entry }) {
  const note = (entry.admin_note || '').replace('FORCED_CLOCKOUT:', '').trim()
  return (
    <div className="my-att-day-forced-box">
      <div className="my-att-day-forced-box-title">
        <i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> Clock-Out Force-Set by HR/Admin
      </div>
      <div className="my-att-day-forced-box-time">Time set to {formatDetailTime(entry.break_start)}</div>
      {note && <div className="my-att-day-forced-box-note">&quot;{note}&quot;</div>}
    </div>
  )
}

function AddedPunchRow({ punch }) {
  const sec = diffSec(punch.break_start, punch.break_end)
  return (
    <div className="my-att-day-added-box">
      <div>
        <div className="my-att-day-added-title">
          Added Work Time{' '}
          <span className="my-att-day-hr-badge">HR</span>
        </div>
        <div className="my-att-day-row-times">
          {formatDetailTime(punch.break_start)} → {formatDetailTime(punch.break_end)}
        </div>
        {punch.admin_note && (
          <div className="my-att-day-added-note">&quot;{punch.admin_note}&quot;</div>
        )}
      </div>
      <span className="my-att-day-row-dur primary">{fmtSec(sec)}</span>
    </div>
  )
}

function BreakRow({ brk }) {
  const sec = diffSec(brk.break_start, brk.break_end)
  const color = getBreakTypeColor(brk.break_type)
  const isAdmin = brk.source === 'admin'
  const deductible = isDeductibleBreak(brk.break_type)

  return (
    <div className="my-att-day-break-box">
      <div>
        <div className="my-att-day-break-title" style={{ color }}>
          {ucFirst(brk.break_type)} Break
          {isAdmin && <span className="my-att-day-hr-badge">HR</span>}
          <span className={`my-att-day-deduct-tag${deductible ? ' deducted' : ''}`}>
            {deductible ? 'deducted' : 'not deducted'}
          </span>
        </div>
        <div className="my-att-day-row-times">
          {formatDetailTime(brk.break_start)} → {formatDetailTime(brk.break_end)}
        </div>
        {isAdmin && brk.admin_note && (
          <div className="my-att-day-break-note">&quot;{brk.admin_note}&quot;</div>
        )}
      </div>
      <span className="my-att-day-row-dur" style={{ color }}>{fmtSec(sec)}</span>
    </div>
  )
}

function BreaksDetailList({ breaks }) {
  if (!breaks.length) {
    return <div className="my-att-day-empty">No manual breaks recorded.</div>
  }

  return breaks.map((b) => {
    const sec = diffSec(b.break_start, b.break_end)
    const isAdmin = b.source === 'admin'
    return (
      <div key={b.id ?? `${b.break_start}-${b.break_type}`} className="my-att-day-breaks-list-row">
        <div>
          <span className={`badge ${getBreakBadgeClass(b.break_type)}`} style={{ marginRight: 6 }}>
            {ucFirst(b.break_type)}
          </span>
          {isAdmin && <span className="my-att-day-hr-badge sm">HR</span>}
          <span className="my-att-day-row-times inline">
            {formatDetailTime(b.break_start)} → {formatDetailTime(b.break_end)}
          </span>
          {b.admin_note && <div className="my-att-day-break-list-note">&quot;{b.admin_note}&quot;</div>}
        </div>
        <span className="my-att-day-row-dur">{fmtSec(sec)}</span>
      </div>
    )
  })
}

export default function MyAttendanceDayDetailModal({ attendanceId, open, onClose }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [breaksVisible, setBreaksVisible] = useState(false)
  const [liveNet, setLiveNet] = useState(null)

  const { items, manualBreaks, forcedEntries } = useMemo(
    () => (detail ? buildEmployeeDayDetailItems(detail) : { items: [], manualBreaks: [], forcedEntries: [] }),
    [detail],
  )

  let sessionCounter = 0

  useEffect(() => {
    if (!open || !attendanceId) return undefined

    setLoading(true)
    setError('')
    setBreaksVisible(false)

    fetchAttendanceDetail(attendanceId)
      .then(setDetail)
      .catch((err) => setError(err.message || 'Failed to load details.'))
      .finally(() => setLoading(false))
  }, [open, attendanceId])

  useEffect(() => {
    if (!open || !detail?.isActive) {
      setLiveNet(null)
      return undefined
    }

    const tick = () => setLiveNet(fmtSec(computeModalNetSeconds(detail)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [open, detail])

  const netWorked = detail?.isActive
    ? (liveNet ?? '—')
    : (detail?.hours && detail.hours !== '0h 0m' ? detail.hours : (
      detail?.totalHours > 0 ? fmtSec(Math.round(detail.totalHours * 3600)) : '—'
    ))

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={540}>
      <div className="att-modal-header">
        <div>
          <div className="att-modal-title">{detail?.dateLabel ?? 'Day Details'}</div>
          {detail?.subtitle && (
            <div className="att-modal-subtitle">{detail.subtitle}</div>
          )}
        </div>
        <button type="button" className="att-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      {loading && <div className="att-modal-body empty-state">Loading...</div>}
      {error && <div className="att-modal-body error-banner">{error}</div>}

      {detail && !loading && !error && (
        <div className="my-att-day-modal-body">
          <div className="my-att-day-summary">
            <div className="my-att-day-summary-cell">
              <div className="my-att-day-summary-label">First In</div>
              <div className="my-att-day-summary-value">{detail.firstIn ?? detail.clockIn ?? '—'}</div>
            </div>
            <div className="my-att-day-summary-cell">
              <div className="my-att-day-summary-label">Last Out</div>
              <div className="my-att-day-summary-value">
                {detail.isActive ? 'Active' : (detail.lastOut ?? detail.clockOut ?? '—')}
              </div>
            </div>
            <div className="my-att-day-summary-cell">
              <div className="my-att-day-summary-label">Net Worked</div>
              <div className="my-att-day-summary-value primary">{netWorked}</div>
            </div>
          </div>

          <div className="my-att-day-content">
            {forcedEntries.length > 0 && (
              <div className="my-att-day-forced-notice">
                ⚠ {forcedEntries.length} forced clock-out(s) recorded by HR/Admin for this day.
              </div>
            )}

            <div className="my-att-day-section-title">
              <i className="fa-solid fa-fingerprint" aria-hidden="true" /> Work Sessions
            </div>

            <div className="my-att-day-items">
              {items.length === 0 ? (
                <div className="my-att-day-empty">No sessions recorded.</div>
              ) : (
                items.map((item, index) => {
                  if (item.kind === 'session') {
                    sessionCounter += 1
                    return (
                      <SessionRow
                        key={`session-${item.data.num}-${index}`}
                        session={{ ...item.data, num: sessionCounter }}
                        forcedEntries={forcedEntries}
                        isActive={detail.isActive}
                      />
                    )
                  }
                  if (item.kind === 'forced') {
                    return <ForcedRow key={`forced-${index}`} entry={item.data} />
                  }
                  if (item.kind === 'added') {
                    return <AddedPunchRow key={`added-${item.idx}-${index}`} punch={item.data} />
                  }
                  if (item.kind === 'break') {
                    return <BreakRow key={`break-${item.data.id ?? index}`} brk={item.data} />
                  }
                  return null
                })
              )}
            </div>

            {breaksVisible && (
              <div className="my-att-day-breaks-section">
                <div className="my-att-day-section-title">
                  <i className="fa-solid fa-coffee" aria-hidden="true" /> Breaks Detail
                </div>
                <BreaksDetailList breaks={manualBreaks} />
              </div>
            )}

            <button
              type="button"
              className="btn btn-outline btn-sm my-att-day-breaks-toggle"
              onClick={() => setBreaksVisible((v) => !v)}
            >
              <i className={`fa-solid fa-chevron-${breaksVisible ? 'up' : 'down'}`} aria-hidden="true" />
              {breaksVisible ? ' Hide Breaks Detail' : ' Show Breaks Detail'}
            </button>
          </div>
        </div>
      )}
    </AttendanceModal>
  )
}
