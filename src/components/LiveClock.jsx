import { useEffect, useState } from 'react'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function pad(value) {
  return String(value).padStart(2, '0')
}

function formatTime(date) {
  return date.toLocaleTimeString('en-PK', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function formatDate(date) {
  return `${WEEKDAYS[date.getDay()]}, ${pad(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export default function LiveClock({ showDate = true }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    function tick() {
      setNow(new Date())
    }

    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <>
      <div className="live-clock" id="live-clock">{formatTime(now)}</div>
      {showDate && <div className="live-date">{formatDate(now)}</div>}
    </>
  )
}
