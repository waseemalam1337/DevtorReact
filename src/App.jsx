import { useCallback, useEffect, useState } from 'react'
import AppLayout from './layouts/AppLayout'
import LoginPage from './pages/LoginPage'
import AppContent from './components/AppContent'
import PayslipPrintPage from './pages/PayslipPrintPage'
import { fetchCurrentUser, logout } from './services/authApi'
import { clearRoleLabelsCache, loadRoleLabels } from './utils/roleLabels'
import { clearAuth, getAuthTokens, saveUser } from './utils/authStorage'
import { getPageFromPath, getRouteParams, syncUrl } from './utils/appRouting'
import { getPageTitle } from './utils/pageTitles'
import { canViewPage } from './utils/permissions'

function App() {
  const [user, setUser] = useState(null)
  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [activePage, setActivePage] = useState(() => getPageFromPath(window.location.pathname))

  const navigate = useCallback((pageId, params = {}) => {
    setActivePage(pageId)
    syncUrl(pageId, { params })
  }, [])

  useEffect(() => {
    function handlePopState(event) {
      const pageId = event.state?.pageId ?? getPageFromPath(window.location.pathname)
      setActivePage(pageId)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    async function restoreSession() {
      if (!getAuthTokens()) {
        setIsBootstrapping(false)
        return
      }

      try {
        const currentUser = await fetchCurrentUser()
        saveUser(currentUser)
        setUser(currentUser)
        await loadRoleLabels({ companyId: currentUser.companyId })
        const pageFromUrl = getPageFromPath(window.location.pathname)
        const page = canViewPage(currentUser, pageFromUrl) ? pageFromUrl : 'dashboard'
        setActivePage(page)
        syncUrl(page, {
          replace: true,
          params: getRouteParams(window.location.pathname),
        })
      } catch {
        clearAuth()
        clearRoleLabelsCache()
        setUser(null)
      } finally {
        setIsBootstrapping(false)
      }
    }

    restoreSession()
  }, [])

  async function handleLogout() {
    try {
      await logout()
    } finally {
      clearRoleLabelsCache()
      setUser(null)
      setActivePage('dashboard')
      syncUrl('dashboard', { replace: true })
    }
  }

  async function handleLoginSuccess(currentUser) {
    setUser(currentUser)
    await loadRoleLabels({ force: true, companyId: currentUser.companyId })
    const pageFromUrl = getPageFromPath(window.location.pathname)
    const page = canViewPage(currentUser, pageFromUrl) ? pageFromUrl : 'dashboard'
    setActivePage(page)
    syncUrl(page, {
      replace: true,
      params: getRouteParams(window.location.pathname),
    })
  }

  async function refreshUser() {
    const currentUser = await fetchCurrentUser()
    saveUser(currentUser)
    setUser(currentUser)
    return currentUser
  }

  if (isBootstrapping) {
    return null
  }

  if (user) {
    if (activePage === 'payslip_view') {
      const { payrollId } = getRouteParams(window.location.pathname)
      return <PayslipPrintPage payrollId={payrollId} />
    }

    return (
      <AppLayout
        user={user}
        activePage={activePage}
        pageTitle={getPageTitle(activePage)}
        onNavigate={navigate}
        onLogout={handleLogout}
      >
        <AppContent
          user={user}
          activePage={activePage}
          onNavigate={navigate}
          onUserRefresh={refreshUser}
        />
      </AppLayout>
    )
  }

  return <LoginPage onLoginSuccess={handleLoginSuccess} />
}

export default App
