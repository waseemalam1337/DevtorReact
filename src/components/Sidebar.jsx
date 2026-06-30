import { getNavigationForUser } from '../config/navigation'
import { getRoleLabel } from '../utils/roleLabels'
import SidebarBrand from './SidebarBrand'

export default function Sidebar({
  user,
  activePage,
  isOpen,
  onNavigate,
  onLogout,
}) {
  const sections = getNavigationForUser(user)

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`} id="sidebar">
      <div className="sidebar-brand">
        <SidebarBrand user={user} />
        <div className="brand-role">{getRoleLabel(user.role)}</div>
      </div>

      <nav className="sidebar-nav">
        {sections.map((section) => (
          <div key={section.section}>
            <div className="nav-section">{section.section}</div>
            {section.items.map((item) => {
              const isLogout = item.id === 'logout'
              const isActive = !isLogout && (
                activePage === item.id
                || (item.id === 'employees' && activePage === 'employee_salary_history')
              )

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-link ${isActive ? 'active' : ''} ${isLogout ? 'nav-link-danger' : ''}`}
                  onClick={() => {
                    if (isLogout) {
                      onLogout()
                      return
                    }
                    onNavigate(item.id)
                  }}
                >
                  <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
                  {item.label}
                </button>
              )
            })}
          </div>
        ))}
      </nav>
    </aside>
  )
}
