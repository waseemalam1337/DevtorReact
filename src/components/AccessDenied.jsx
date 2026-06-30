export default function AccessDenied({ message, onNavigate }) {
  return (
    <div className="card" style={{ padding: 32, maxWidth: 520, margin: '24px auto' }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <i
          className="fa-solid fa-lock"
          style={{ fontSize: 28, color: 'var(--gray-400)', marginTop: 4 }}
          aria-hidden="true"
        />
        <div>
          <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>Access Denied</h2>
          <p style={{ margin: 0, color: 'var(--gray-600)', lineHeight: 1.5 }}>
            {message || 'You do not have permission to view this page.'}
          </p>
          {onNavigate && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: 16 }}
              onClick={() => onNavigate('dashboard')}
            >
              <i className="fa-solid fa-gauge-high" aria-hidden="true" />
              Go to Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
