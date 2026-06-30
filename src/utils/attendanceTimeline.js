function pad(n) {
  return String(n).padStart(2, '0')
}

export function fmtTime(dt) {
  if (!dt) return '—'
  const d = new Date(dt.includes('T') ? dt : dt.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return '—'
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function diffSec(a, b) {
  if (!a || !b) return 0
  const start = new Date(a.includes('T') ? a : a.replace(' ', 'T')).getTime()
  const end = new Date(b.includes('T') ? b : b.replace(' ', 'T')).getTime()
  return Math.max(0, Math.round((end - start) / 1000))
}

export function fmtDur(sec) {
  sec = Math.floor(sec)
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h > 0) return `${h}h ${pad(m)}m`
  if (m > 0) return `${m}m ${pad(s)}s`
  return `${pad(s)}s`
}

function ucFirst(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
}

const DEDUCTIBLE_BREAKS = ['lunch', 'short', 'prayer', 'other']

export function buildTimelineEvents(detail) {
  const att = {
    clock_in: detail.clockInAt,
    clock_out: detail.clockOutAt,
  }
  const breaks = (detail.breaks ?? []).map((b) => ({
    id: b.id,
    break_type: b.breakType,
    break_start: b.breakStartAt,
    break_end: b.breakEndAt,
    admin_note: b.adminNote,
    source: b.source,
    added_by_name: b.addedByName,
    created_at: b.createdAt,
  }))
  const forcedEntries = (detail.forcedClockouts ?? []).map((fc) => ({
    break_start: fc.forcedAt,
    admin_note: `FORCED_CLOCKOUT: ${fc.reason ?? ''}`,
    added_by_name: fc.forcedByName ?? '',
    created_at: fc.createdAt ?? '',
  }))

  if (!att.clock_in) return []

  const awayBreaks = breaks.filter((b) => b.break_type === 'away' && b.break_end)
  const manualBreaks = breaks.filter((b) => !['away', 'added_punch'].includes(b.break_type) && b.break_end)
  const addedPunches = breaks.filter((b) => b.break_type === 'added_punch' && b.break_end)

  const workSessions = []
  let sStart = att.clock_in
  awayBreaks.forEach((ab, i) => {
    workSessions.push({ type: 'work', from: sStart, to: ab.break_start, num: i + 1 })
    workSessions.push({ type: 'away', from: ab.break_start, to: ab.break_end })
    sStart = ab.break_end
  })
  workSessions.push({ type: 'work', from: sStart, to: att.clock_out || null, num: awayBreaks.length + 1 })

  const allEvents = [...workSessions]

  manualBreaks.forEach((br) => {
    allEvents.push({
      type: 'brk',
      id: br.id,
      from: br.break_start,
      to: br.break_end,
      btype: br.break_type,
      isAdmin: br.source === 'admin',
      note: br.admin_note || '',
    })
  })

  forcedEntries.forEach((fe) => {
    allEvents.push({ type: 'forced', from: fe.break_start, fe })
  })

  const sessionWindows = workSessions
    .filter((s) => s.type === 'work' && s.to)
    .map((s) => [s.from, s.to])

  addedPunches.forEach((ap, i) => {
    const isOutside = !sessionWindows.some(([ws, we]) => ap.break_start < we && ap.break_end > ws)
    allEvents.push({
      type: 'added',
      from: ap.break_start,
      to: ap.break_end,
      ap,
      idx: i,
      isOutside,
    })
  })

  allEvents.sort((a, b) => (a.from || '').localeCompare(b.from || ''))

  return allEvents.map((seg) => {
    if (seg.type === 'added') {
      const ap = seg.ap
      const sec = diffSec(ap.break_start, ap.break_end)
      const note = ap.admin_note || ''
      const displayNote = note.startsWith('FORCED_CLOCKOUT:')
        ? note.replace('FORCED_CLOCKOUT:', '').trim()
        : note
      const ts = ap.created_at
        ? new Date(ap.created_at.includes('T') ? ap.created_at : ap.created_at.replace(' ', 'T')).toLocaleString()
        : ''
      return { ...seg, sec, displayNote, ts }
    }

    if (seg.type === 'work') {
      const matchedForced = !seg.to
        ? forcedEntries.find((fe) => (fe.break_start || '') >= seg.from)
        : null
      const isForced = !!matchedForced
      const displayTo = isForced ? matchedForced.break_start : seg.to
      const isActive = !displayTo
      const sec = displayTo ? diffSec(seg.from, displayTo) : 0
      return { ...seg, isForced, displayTo, isActive, sec, matchedForced }
    }

    if (seg.type === 'away') {
      return { ...seg, sec: diffSec(seg.from, seg.to) }
    }

    if (seg.type === 'forced') {
      const fe = seg.fe
      const note = (fe.admin_note || '').replace('FORCED_CLOCKOUT:', '').trim()
      const ts = fe.created_at
        ? new Date(fe.created_at.includes('T') ? fe.created_at : fe.created_at.replace(' ', 'T')).toLocaleString()
        : ''
      return { ...seg, note, ts }
    }

    if (seg.type === 'brk') {
      const isDeductible = DEDUCTIBLE_BREAKS.includes(seg.btype)
      return { ...seg, sec: diffSec(seg.from, seg.to), isDeductible, label: ucFirst(seg.btype) }
    }

    return seg
  })
}

export function formatNetWorked(detail) {
  if (!detail) return '—'
  if (detail.isActive && detail.clockInAt) {
    return null
  }
  if (detail.hours) return detail.hours
  if (!detail.totalHours || detail.totalHours <= 0) return '—'
  const totalSec = Math.round(detail.totalHours * 3600)
  return fmtDur(totalSec)
}

export function calcActiveNetSeconds(detail) {
  if (!detail?.isActive || !detail.clockInAt) return 0

  const breaks = detail.breaks ?? []
  const awayBreaks = breaks.filter((b) => b.breakType === 'away' && b.breakEndAt)
  const addedPunches = breaks.filter((b) => b.breakType === 'added_punch' && b.breakEndAt)
  const manualBreaks = breaks.filter((b) => !['away', 'added_punch'].includes(b.breakType) && b.breakEndAt)

  const cinTs = new Date(detail.clockInAt.includes('T') ? detail.clockInAt : detail.clockInAt.replace(' ', 'T')).getTime() / 1000
  const sessions = []
  let sStart = cinTs
  awayBreaks.forEach((aw) => {
    const awS = new Date(aw.breakStartAt.includes('T') ? aw.breakStartAt : aw.breakStartAt.replace(' ', 'T')).getTime() / 1000
    const awE = new Date(aw.breakEndAt.includes('T') ? aw.breakEndAt : aw.breakEndAt.replace(' ', 'T')).getTime() / 1000
    sessions.push({ from: sStart, to: awS })
    sStart = awE
  })
  const activeSessionStart = sStart

  let completedSec = sessions.reduce((sum, sess) => sum + Math.max(0, sess.to - sess.from), 0)

  addedPunches.forEach((ap) => {
    const apS = new Date(ap.breakStartAt.includes('T') ? ap.breakStartAt : ap.breakStartAt.replace(' ', 'T')).getTime() / 1000
    const apE = new Date(ap.breakEndAt.includes('T') ? ap.breakEndAt : ap.breakEndAt.replace(' ', 'T')).getTime() / 1000
    const overlaps = sessions.some((sess) => apS < sess.to && apE > sess.from) || apS >= activeSessionStart
    if (!overlaps) completedSec += Math.max(0, apE - apS)
  })

  const completedManualSec = manualBreaks.reduce((sum, b) => {
    const bS = new Date(b.breakStartAt.includes('T') ? b.breakStartAt : b.breakStartAt.replace(' ', 'T')).getTime() / 1000
    const bE = new Date(b.breakEndAt.includes('T') ? b.breakEndAt : b.breakEndAt.replace(' ', 'T')).getTime() / 1000
    return bE <= activeSessionStart ? sum + Math.max(0, bE - bS) : sum
  }, 0)

  const curManualSec = manualBreaks.reduce((sum, b) => {
    const bS = new Date(b.breakStartAt.includes('T') ? b.breakStartAt : b.breakStartAt.replace(' ', 'T')).getTime() / 1000
    const bE = new Date(b.breakEndAt.includes('T') ? b.breakEndAt : b.breakEndAt.replace(' ', 'T')).getTime() / 1000
    return bS >= activeSessionStart ? sum + Math.max(0, bE - bS) : sum
  }, 0)

  completedSec = Math.max(0, completedSec - completedManualSec)
  const now = Date.now() / 1000
  const curNet = Math.max(0, now - activeSessionStart - curManualSec)
  return Math.max(0, completedSec + curNet)
}
