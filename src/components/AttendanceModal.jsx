export default function AttendanceModal({ open, onClose, children, maxWidth = 460 }) {
  if (!open) return null

  return (
    <div
      className="att-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="presentation"
    >
      <div className="att-modal" style={{ maxWidth }} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}
