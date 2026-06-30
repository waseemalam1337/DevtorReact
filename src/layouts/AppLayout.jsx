import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import '../styles/app-layout.css'

export default function AppLayout({
  user,
  pageTitle = 'Dashboard',
  activePage = 'dashboard',
  onNavigate,
  onLogout,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function handleNavigate(pageId) {
    onNavigate(pageId)
    setSidebarOpen(false)
  }

  async function handleLogout() {
    setSidebarOpen(false)
    await onLogout()
  }

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        activePage={activePage}
        isOpen={sidebarOpen}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />

      <div className="main-wrapper" id="main-wrapper">
        <Topbar
          pageTitle={pageTitle}
          user={user}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
        />
        <main className="content">{children}</main>
      </div>

      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
