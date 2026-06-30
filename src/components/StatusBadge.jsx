const STATUS_CLASSES = {
  present: 'badge-green',
  absent: 'badge-red',
  half_day: 'badge-amber',
  on_leave: 'badge-blue',
  pending: 'badge-amber',
  approved: 'badge-green',
  rejected: 'badge-red',
  paid: 'badge-green',
  open: 'badge-amber',
}

export default function StatusBadge({ status }) {
  const label = status
    ? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Unknown'

  return (
    <span className={`badge ${STATUS_CLASSES[status] ?? 'badge-gray'}`}>
      {label}
    </span>
  )
}
