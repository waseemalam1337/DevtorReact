import { useEffect, useRef, useState } from 'react'

function pad(value) {
  return String(Math.max(0, value)).padStart(2, '0')
}

function parseSessionStart(value) {
  if (!value) return null

  const normalized = value.includes('T') ? value : value.replace(' ', 'T')
  const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/)
  if (match) {
    const [, year, month, day, hour, minute, second] = match.map(Number)
    const ms = new Date(year, month - 1, day, hour, minute, second).getTime()
    return Number.isNaN(ms) ? null : ms
  }

  const parsed = new Date(normalized).getTime()
  return Number.isNaN(parsed) ? null : parsed
}

function computeElapsedSeconds(completedSeconds, sessionStartAt, manualBreakSeconds = 0, includeBreakDeduction = false) {
  const completed = Math.max(0, Number(completedSeconds) || 0)
  const startMs = parseSessionStart(sessionStartAt)
  if (!startMs) return completed

  const nowSec = Date.now() / 1000
  const startSec = startMs / 1000
  let currentSec = Math.max(0, nowSec - startSec)
  if (includeBreakDeduction) {
    currentSec = Math.max(0, currentSec - (Number(manualBreakSeconds) || 0))
  }

  return Math.max(0, Math.floor(completed + currentSec))
}

function formatHms(totalSec) {
  const safe = Math.max(0, Math.floor(totalSec))
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  const s = safe % 60
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

function formatDuration(totalSec) {
  const safe = Math.max(0, Math.round(totalSec))
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  const s = safe % 60
  if (h > 0) return `${h}h ${pad(m)}m ${pad(s)}s`
  if (m > 0) return `${m}m ${pad(s)}s`
  return `${s}s`
}

export function ElapsedClock({ completedSeconds = 0, sessionStartAt, manualBreakSeconds = 0 }) {
  const dataRef = useRef({ completedSeconds, sessionStartAt, manualBreakSeconds })
  dataRef.current = { completedSeconds, sessionStartAt, manualBreakSeconds }

  const [elapsed, setElapsed] = useState(() => formatHms(
    computeElapsedSeconds(completedSeconds, sessionStartAt, manualBreakSeconds, false),
  ))

  useEffect(() => {
    function tick() {
      const { completedSeconds: c, sessionStartAt: s, manualBreakSeconds: b } = dataRef.current
      setElapsed(formatHms(computeElapsedSeconds(c, s, b, false)))
    }

    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [completedSeconds, sessionStartAt, manualBreakSeconds])

  return <div className="my-att-elapsed-timer">{elapsed}</div>
}

export function LiveNetHours({
  completedSeconds = 0,
  sessionStartAt,
  manualBreakSeconds = 0,
  fallback,
}) {
  const dataRef = useRef({ completedSeconds, sessionStartAt, manualBreakSeconds, fallback })
  dataRef.current = { completedSeconds, sessionStartAt, manualBreakSeconds, fallback }

  const [label, setLabel] = useState(() => {
    if (!sessionStartAt) return fallback ?? '0h 0m'
    return `${formatDuration(computeElapsedSeconds(completedSeconds, sessionStartAt, manualBreakSeconds, true))} (live)`
  })

  useEffect(() => {
    function tick() {
      const { completedSeconds: c, sessionStartAt: s, manualBreakSeconds: b, fallback: fb } = dataRef.current
      if (!s) {
        setLabel(fb ?? '0h 0m')
        return
      }
      setLabel(`${formatDuration(computeElapsedSeconds(c, s, b, true))} (live)`)
    }

    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [completedSeconds, sessionStartAt, manualBreakSeconds, fallback])

  return <span className="my-att-live-net">{label}</span>
}
