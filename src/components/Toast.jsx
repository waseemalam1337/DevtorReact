import { useEffect, useState } from 'react'
import '../styles/toast.css'

const ICONS = {
  success: 'fa-circle-check',
  error: 'fa-circle-xmark',
}

export default function Toast({ message, type = 'success', duration = 1000, onClose }) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const hideTimer = setTimeout(() => setLeaving(true), duration)
    const removeTimer = setTimeout(() => onClose?.(), duration + 300)

    return () => {
      clearTimeout(hideTimer)
      clearTimeout(removeTimer)
    }
  }, [message, type, duration, onClose])

  if (!message) return null

  return (
    <div
      className={`app-toast app-toast-${type}${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-live="polite"
    >
      <i className={`fa-solid ${ICONS[type] ?? ICONS.success}`} aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}
