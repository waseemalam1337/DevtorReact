import { getInitials } from '../utils/roles'

export default function Topbar({ pageTitle, user, onToggleSidebar }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <i className="fa-solid fa-bars" aria-hidden="true" />
        </button>
        <h1 className="page-title">{pageTitle}</h1>
      </div>

      <div className="topbar-right">
        <div className="topbar-user">
          <div className="avatar-sm">{getInitials(user.name)}</div>
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-role">{user.companyName ?? 'System'}</div>
          </div>
        </div>
      </div>
    </header>
  )
}
