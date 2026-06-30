import { useEffect, useState } from 'react'
import LiveClock from '../components/LiveClock'
import StatusBadge from '../components/StatusBadge'
import { fetchDashboard } from '../services/dashboardApi'
import {
  capitalize,
  formatDate,
  formatMoney,
  formatMonthYear,
  formatWeekdayDate,
} from '../utils/formatters'
import { shouldShowDashboardClock } from '../utils/roles'
import '../styles/dashboard.css'

function StatCard({ icon, iconClass, label, value, sub }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${iconClass}`}>
        <i className={`fa-solid ${icon}`} aria-hidden="true" />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

function getWelcomeSubtitle(user, fallback) {
  const meta = [user.designation, user.departmentName].filter(Boolean).join(' · ')
  return meta || fallback || capitalize(user.role)
}

function WelcomeBar({
  user,
  todayAttendance,
  subtitle,
  showClock = true,
  onGoToAttendance,
}) {
  const meta = getWelcomeSubtitle(user, subtitle)
  const canClockIn = todayAttendance
    ? !todayAttendance.isClockedIn && !todayAttendance.isShiftDone
    : true

  return (
    <div className="welcome-bar">
      <div>
        <div className="welcome-kicker">Welcome back</div>
        <div className="welcome-name">{user.name}</div>
        <div className="welcome-meta">{meta}</div>
      </div>
      {showClock && (
      <div className="welcome-right">
        <LiveClock />
        {todayAttendance?.isClockedIn && (
          <span className="welcome-pill">
            <i className="fa-solid fa-circle" style={{ color: '#4ade80', marginRight: 4, fontSize: 8 }} />
            Clocked in {todayAttendance.clockInTime}
          </span>
        )}
        {todayAttendance?.isShiftDone && (
          <span className="welcome-pill">
            <i className="fa-solid fa-clock" style={{ marginRight: 4 }} />
            Shift done · {todayAttendance.hoursWorked} worked
          </span>
        )}
        {canClockIn && onGoToAttendance && (
          <button
            type="button"
            className="welcome-pill welcome-pill-btn"
            onClick={onGoToAttendance}
          >
            <i className="fa-solid fa-fingerprint" style={{ marginRight: 4 }} />
            Clock in now
          </button>
        )}
      </div>
      )}
    </div>
  )
}

function AttendanceTable({ rows, showEmployee = false }) {
  const colSpan = showEmployee ? 6 : 5

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {showEmployee && <th>Employee</th>}
            <th>Date</th>
            <th>In</th>
            <th>Out</th>
            <th>Hours</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={colSpan} className="empty-state">
                No records yet.
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={`${row.date}-${index}`}>
                {showEmployee && (
                  <td>
                    <strong>{row.employeeName}</strong>
                    {row.designation && (
                      <>
                        <br />
                        <span className="text-muted text-sm">{row.designation}</span>
                      </>
                    )}
                  </td>
                )}
                <td>{formatWeekdayDate(row.date)}</td>
                <td>{row.clockIn ?? '—'}</td>
                <td>{row.clockOut ?? '—'}</td>
                <td>{row.hours ?? '—'}</td>
                <td>
                  <StatusBadge status={row.status} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

function LeaveList({ leaves, showEmployee = false }) {
  if (!leaves.length) {
    return <p className="text-muted text-sm" style={{ padding: '12px 0' }}>No leave requests yet.</p>
  }

  return leaves.map((leave) => (
    <div key={leave.id} className="list-row">
      <div>
        <div className="list-row-title">
          {showEmployee ? leave.employeeName : `${capitalize(leave.leaveType)} Leave`}
        </div>
        <div className="list-row-sub">
          {showEmployee && `${capitalize(leave.leaveType)} · `}
          {formatDate(leave.fromDate)} – {formatDate(leave.toDate)} · {leave.totalDays} day
          {leave.totalDays > 1 ? 's' : ''}
        </div>
      </div>
      <StatusBadge status={leave.status} />
    </div>
  ))
}

function PayslipCard({ payslip }) {
  if (!payslip) return null

  return (
    <div className="card mb-2">
      <div className="card-header">
        <div>
          <div className="card-title">Latest Payslip</div>
          <div className="card-subtitle">{formatMonthYear(payslip.month, payslip.year)}</div>
        </div>
        <button type="button" className="btn btn-outline btn-sm">
          <i className="fa-solid fa-file-pdf" aria-hidden="true" /> View
        </button>
      </div>
      <div className="payslip-summary-grid">
        <div className="payslip-summary-item">
          <div className="payslip-summary-value">{formatMoney(payslip.grossSalary)}</div>
          <div className="payslip-summary-label">Gross</div>
        </div>
        <div className="payslip-summary-item">
          <div className="payslip-summary-value danger">{formatMoney(payslip.incomeTax)}</div>
          <div className="payslip-summary-label">Tax</div>
        </div>
        <div className="payslip-summary-item">
          <div className="payslip-summary-value primary">{formatMoney(payslip.netSalary)}</div>
          <div className="payslip-summary-label">Net Take-Home</div>
        </div>
      </div>
      <div className="payslip-status">
        Status: <StatusBadge status={payslip.status} />
      </div>
    </div>
  )
}

function EmployeeDashboard({ user, data, onNavigate }) {
  const showClock = shouldShowDashboardClock(user.role)

  return (
    <>
      <WelcomeBar
        user={user}
        todayAttendance={data.todayAttendance}
        onGoToAttendance={() => onNavigate?.('my_attendance')}
        showClock={showClock}
      />

      <div className="stats-grid">
        <StatCard
          icon="fa-user-check"
          iconClass="green"
          label="Present This Month"
          value={data.presentDays}
          sub={`${data.absentDays} absent · ${data.leaveDays} on leave`}
        />
        <StatCard
          icon="fa-clock"
          iconClass="blue"
          label="Hours This Month"
          value={`${data.totalHours}h`}
          sub="Lunch breaks excluded"
        />
        <StatCard
          icon="fa-umbrella-beach"
          iconClass="amber"
          label="Annual Leave Left"
          value={data.annualLeaveLeft}
          sub={`of ${data.annualLeaveQuota} days total`}
        />
        <StatCard
          icon="fa-hospital"
          iconClass="teal"
          label="Sick Leave Left"
          value={data.sickLeaveLeft}
          sub={`of ${data.sickLeaveQuota} days total`}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">My Attendance</div>
              <div className="card-subtitle">Last 7 records</div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate?.('attendance_calendar')}
            >
              View All
            </button>
          </div>
          <AttendanceTable rows={data.recentAttendance} />
        </div>

        <div>
          <PayslipCard payslip={data.latestPayslip} />
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">My Leaves</div>
                <div className="card-subtitle">Recent requests</div>
              </div>
              <button type="button" className="btn btn-primary btn-sm">
                <i className="fa-solid fa-plus" aria-hidden="true" /> Apply
              </button>
            </div>
            <LeaveList leaves={data.recentLeaves} />
            {data.openDisputes > 0 && (
              <div className="dispute-alert">
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                You have {data.openDisputes} open dispute{data.openDisputes > 1 ? 's' : ''}.
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

function AdminDashboard({ user, data, onNavigate }) {
  const showClock = shouldShowDashboardClock(user.role)

  return (
    <>
      <WelcomeBar
        user={user}
        subtitle={data.companyName ?? user.companyName ?? 'System overview'}
        showClock={showClock}
      />

      <div className="stats-grid">
        <StatCard icon="fa-users" iconClass="blue" label="Total Employees" value={data.totalEmployees} />
        <StatCard
          icon="fa-user-check"
          iconClass="green"
          label="Present Today"
          value={data.presentToday}
          sub={`${data.attendanceRatePercent}% attendance rate`}
        />
        <StatCard
          icon="fa-calendar-xmark"
          iconClass="amber"
          label="Pending Leaves"
          value={data.pendingLeaves}
          sub="Awaiting approval"
        />
        <StatCard
          icon="fa-triangle-exclamation"
          iconClass="red"
          label="Open Disputes"
          value={data.openDisputes}
          sub="Need resolution"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Recent Attendance</div>
              <div className="card-subtitle">Last 7 days</div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate?.('attendance_calendar')}
            >
              View All
            </button>
          </div>
          <AttendanceTable rows={data.recentAttendance} showEmployee />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Leave Requests</div>
              <div className="card-subtitle">Recent requests</div>
            </div>
            <button type="button" className="btn btn-outline btn-sm">View All</button>
          </div>
          <LeaveList leaves={data.recentLeaves} showEmployee />
        </div>
      </div>
    </>
  )
}

export default function DashboardPage({ user, activePage = 'dashboard', onNavigate }) {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(activePage === 'dashboard')
  const [error, setError] = useState('')

  useEffect(() => {
    if (activePage !== 'dashboard') return undefined

    let cancelled = false

    async function loadDashboard() {
      setLoading(true)
      setError('')

      try {
        const data = await fetchDashboard()
        if (!cancelled) setDashboard(data)
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load dashboard.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      cancelled = true
    }
  }, [activePage])

  if (activePage !== 'dashboard') {
    return (
      <div className="coming-soon">
        <h2>{activePage.replace(/_/g, ' ')}</h2>
        <p>This module will be connected to the API in the next step.</p>
      </div>
    )
  }

  const showClock = shouldShowDashboardClock(user.role)

  if (loading) {
    return (
      <>
        <WelcomeBar user={user} subtitle={getWelcomeSubtitle(user)} showClock={showClock} />
        <div className="empty-state" style={{ padding: 48 }}>Loading dashboard...</div>
      </>
    )
  }

  if (error) {
    return (
      <>
        <WelcomeBar user={user} subtitle={getWelcomeSubtitle(user)} showClock={showClock} />
        <div className="error-banner">{error}</div>
      </>
    )
  }

  if (dashboard?.type === 'employee' && dashboard.employee) {
    return (
      <EmployeeDashboard
        user={user}
        data={dashboard.employee}
        onNavigate={onNavigate}
      />
    )
  }

  if (dashboard?.admin) {
    return <AdminDashboard user={user} data={dashboard.admin} onNavigate={onNavigate} />
  }

  return <div className="empty-state">No dashboard data available.</div>
}
