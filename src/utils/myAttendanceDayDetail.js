import { diffSec, fmtTime } from './attendanceTimeline'

function pad(n) {
  return String(n).padStart(2, '0')
}

export function fmtSec(sec) {
  sec = Math.round(sec)
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h > 0) return `${h}h ${pad(m)}m ${pad(s)}s`
  if (m > 0) return `${m}m ${pad(s)}s`
  return `${s}s`
}

function tsOf(dt) {
  if (!dt) return 0
  const normalized = dt.includes('T') ? dt : dt.replace(' ', 'T')
  return new Date(normalized).getTime() / 1000
}

const DEDUCTIBLE_BREAKS = ['lunch', 'short', 'prayer', 'other']

const BREAK_TYPE_COLORS = {
  lunch: '#2563eb',
  prayer: '#0d9488',
  short: '#d97706',
  other: '#6b7280',
}

const BREAK_BADGE_CLASS = {
  lunch: 'badge-blue',
  prayer: 'badge-teal',
  short: 'badge-amber',
  other: 'badge-gray',
}

export function buildEmployeeDayDetailItems(detail) {
  if (!detail?.clockInAt) return { sessions: [], manualBreaks: [], items: [] }

  const breaks = (detail.breaks ?? []).map((b) => ({
    id: b.id,
    break_type: b.breakType,
    break_start: b.breakStartAt,
    break_end: b.breakEndAt,
    admin_note: b.adminNote,
    source: b.source,
  }))

  const awayBreaks = breaks.filter((b) => b.break_type === 'away' && b.break_end)
  const manualBreaks = breaks.filter((b) => !['away', 'added_punch'].includes(b.break_type) && b.break_end)
  const addedPunches = breaks.filter((b) => b.break_type === 'added_punch' && b.break_end)

  const forcedEntries = (detail.forcedClockouts ?? []).map((fc) => ({
    break_start: fc.forcedAt,
    admin_note: `FORCED_CLOCKOUT: ${fc.reason ?? ''}`,
    forced_by_name: fc.forcedByName ?? '',
  }))

  const sessions = []
  let sessionStart = detail.clockInAt
  awayBreaks.forEach((aw, i) => {
    sessions.push({ from: sessionStart, to: aw.break_start, num: i + 1 })
    sessionStart = aw.break_end
  })
  sessions.push({
    from: sessionStart,
    to: detail.clockOutAt || null,
    num: awayBreaks.length + 1,
  })

  const items = []
  sessions.forEach((s) => items.push({ kind: 'session', data: s }))
  addedPunches.forEach((ap, i) => items.push({ kind: 'added', data: ap, idx: i }))
  manualBreaks.forEach((b) => items.push({ kind: 'break', data: b }))
  forcedEntries.forEach((fe) => items.push({ kind: 'forced', data: fe }))

  items.sort((a, b) => {
    const ta = a.kind === 'session' ? a.data.from : a.data.break_start
    const tb = b.kind === 'session' ? b.data.from : b.data.break_start
    return String(ta).localeCompare(String(tb))
  })

  return { sessions, manualBreaks, addedPunches, forcedEntries, items }
}

export function computeModalNetSeconds(detail) {
  if (!detail?.clockInAt) return 0

  const { sessions, addedPunches, manualBreaks } = buildEmployeeDayDetailItems(detail)
  const isActive = detail.isActive
  const now = Date.now() / 1000

  let workSec = 0
  sessions.forEach((s) => {
    const fromTs = tsOf(s.from)
    const toTs = s.to ? tsOf(s.to) : (isActive ? now : 0)
    if (toTs > fromTs) workSec += toTs - fromTs
  })

  addedPunches.forEach((ap) => {
    const apFrom = tsOf(ap.break_start)
    const apTo = tsOf(ap.break_end)
    const overlaps = sessions.some((s) => {
      const fromTs = tsOf(s.from)
      const toTs = s.to ? tsOf(s.to) : (isActive ? now : 0)
      return apFrom < toTs && apTo > fromTs
    })
    if (!overlaps) workSec += Math.max(0, apTo - apFrom)
  })

  const manualBreakSec = manualBreaks.reduce(
    (sum, b) => sum + Math.max(0, tsOf(b.break_end) - tsOf(b.break_start)),
    0,
  )

  return Math.max(0, workSec - manualBreakSec)
}

export function getBreakTypeColor(type) {
  return BREAK_TYPE_COLORS[type] ?? '#6b7280'
}

export function getBreakBadgeClass(type) {
  return BREAK_BADGE_CLASS[type] ?? 'badge-gray'
}

export function isDeductibleBreak(type) {
  return DEDUCTIBLE_BREAKS.includes(type)
}

export function formatDetailTime(dt) {
  return fmtTime(dt)
}

export function sessionDurationSec(session, matchedForced, isActive) {
  if (matchedForced) {
    return Math.max(0, tsOf(matchedForced.break_start) - tsOf(session.from))
  }
  if (!session.to) return isActive ? null : 0
  return diffSec(session.from, session.to)
}

export function findMatchedForced(session, forcedEntries) {
  if (session.to) return null
  return forcedEntries.find((fe) => tsOf(fe.break_start) >= tsOf(session.from)) ?? null
}

export function ucFirst(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
}
