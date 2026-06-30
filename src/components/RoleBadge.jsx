import { getRoleBadgeClass, getRoleLabel } from '../utils/roleLabels'

export default function RoleBadge({ role }) {
  const key = role ?? 'employee'
  return (
    <span className={`badge ${getRoleBadgeClass(key)}`}>
      {getRoleLabel(key)}
    </span>
  )
}
