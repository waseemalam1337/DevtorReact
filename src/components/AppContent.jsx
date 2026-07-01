import AttendanceCalendarPage from '../pages/AttendanceCalendarPage'
import AttendanceOverviewPage from '../pages/AttendanceOverviewPage'
import DashboardPage from '../pages/DashboardPage'
import EmployeeSalaryHistoryPage from '../pages/EmployeeSalaryHistoryPage'
import EmployeesPage from '../pages/EmployeesPage'
import DepartmentsPage from '../pages/DepartmentsPage'
import CompanySettingsPage from '../pages/CompanySettingsPage'
import RolePermissionsPage from '../pages/RolePermissionsPage'
import PfConfigPage from '../pages/PfConfigPage'
import CompanyPolicyPage from '../pages/CompanyPolicyPage'
import RolesPage from '../pages/RolesPage'
import TimeRequestsAdminPage from '../pages/TimeRequestsAdminPage'
import TimeRequestsPage from '../pages/TimeRequestsPage'
import ShiftsPage from '../pages/ShiftsPage'
import ShiftSchedulePage from '../pages/ShiftSchedulePage'
import LeavesAdminPage from '../pages/LeavesAdminPage'
import DisputesAdminPage from '../pages/DisputesAdminPage'
import PayrollPage from '../pages/PayrollPage'
import FbrPaymentsPage from '../pages/FbrPaymentsPage'
import TaxCertificatePage from '../pages/TaxCertificatePage'
import TaxSlabsPage from '../pages/TaxSlabsPage'
import HolidaysPage from '../pages/HolidaysPage'
import OrgHierarchyPage from '../pages/OrgHierarchyPage'
import CompaniesPage from '../pages/CompaniesPage'
import UserManagementPage from '../pages/UserManagementPage'
import ProfilePage from '../pages/ProfilePage'
import MyLeavesPage from '../pages/MyLeavesPage'
import MyDisputesPage from '../pages/MyDisputesPage'
import MyPayslipPage from '../pages/MyPayslipPage'
import MyAttendancePage from '../pages/MyAttendancePage'
import { getRouteParams } from '../utils/appRouting'
import { canViewPage } from '../utils/permissions'
import AccessDenied from './AccessDenied'

export default function AppContent({ user, activePage, onNavigate, onUserRefresh }) {
  if (!canViewPage(user, activePage)) {
    return (
      <AccessDenied
        message="You do not have permission to access this page. Contact your administrator if you need access."
        onNavigate={onNavigate}
      />
    )
  }

  if (activePage === 'my_attendance') {
    return <MyAttendancePage />
  }

  if (activePage === 'time_requests') {
    return <TimeRequestsPage />
  }

  if (activePage === 'my_leaves') {
    return <MyLeavesPage />
  }

  if (activePage === 'my_disputes') {
    return <MyDisputesPage />
  }

  if (activePage === 'my_payslip') {
    return <MyPayslipPage />
  }

  if (activePage === 'attendance_calendar') {
    return <AttendanceCalendarPage user={user} />
  }

  if (activePage === 'attendance_overview') {
    return <AttendanceOverviewPage user={user} onNavigate={onNavigate} />
  }

  if (activePage === 'employee_salary_history') {
    const { employeeId } = getRouteParams(window.location.pathname)
    return (
      <EmployeeSalaryHistoryPage
        user={user}
        employeeId={employeeId}
        onNavigate={onNavigate}
      />
    )
  }

  if (activePage === 'employees') {
    return <EmployeesPage user={user} onNavigate={onNavigate} />
  }

  if (activePage === 'employee_hierarchy') {
    return <OrgHierarchyPage user={user} />
  }

  if (activePage === 'companies') {
    return <CompaniesPage user={user} onNavigate={onNavigate} />
  }

  if (activePage === 'user_management') {
    return <UserManagementPage user={user} onNavigate={onNavigate} />
  }

  if (activePage === 'departments') {
    return <DepartmentsPage user={user} />
  }

  if (activePage === 'roles') {
    return <RolesPage user={user} onNavigate={onNavigate} />
  }

  if (activePage === 'company_settings') {
    return <CompanySettingsPage user={user} onUserRefresh={onUserRefresh} />
  }

  if (activePage === 'role_permissions') {
    return <RolePermissionsPage user={user} />
  }

  if (activePage === 'pf_config') {
    return <PfConfigPage user={user} />
  }

  if (activePage === 'company_policy') {
    return <CompanyPolicyPage user={user} />
  }

  if (activePage === 'time_requests_admin') {
    return <TimeRequestsAdminPage user={user} />
  }

  if (activePage === 'shifts') {
    return <ShiftsPage user={user} />
  }

  if (activePage === 'shift_schedule') {
    return <ShiftSchedulePage user={user} />
  }

  if (activePage === 'leaves_admin') {
    return <LeavesAdminPage user={user} />
  }

  if (activePage === 'disputes_admin') {
    return <DisputesAdminPage user={user} />
  }

  if (activePage === 'payroll') {
    return <PayrollPage user={user} />
  }

  if (activePage === 'fbr_payments') {
    return <FbrPaymentsPage user={user} />
  }

  if (activePage === 'tax_certificate') {
    return <TaxCertificatePage user={user} myMode={user?.role === 'employee'} />
  }

  if (activePage === 'tax_certificate_my') {
    return <TaxCertificatePage user={user} myMode />
  }

  if (activePage === 'tax_slabs') {
    return <TaxSlabsPage user={user} />
  }

  if (activePage === 'holidays') {
    return <HolidaysPage user={user} />
  }

  if (activePage === 'profile') {
    return <ProfilePage user={user} onUserRefresh={onUserRefresh} />
  }

  return (
    <DashboardPage
      user={user}
      activePage={activePage}
      onNavigate={onNavigate}
    />
  )
}
