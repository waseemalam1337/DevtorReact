export default function AdminModal({ open, onClose, title, children, footer, maxWidth = 580 }) {
  if (!open) return null

  return (
    <div
      className="att-modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="presentation"
    >
      <div className="att-modal admin-modal" style={{ maxWidth }} onClick={(e) => e.stopPropagation()}>
        <div className="emp-modal-header">
          <div className="emp-modal-title">{title}</div>
          <button type="button" className="emp-modal-close" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>
        {children}
        {footer && <div className="emp-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}
