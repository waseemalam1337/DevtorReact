export function formatDate(dateValue, options = {}) {
  if (!dateValue) return '—'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return String(dateValue)

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...options,
  })
}

export function formatWeekdayDate(dateValue) {
  if (!dateValue) return '—'
  const date = new Date(dateValue)
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

/** PHP: strtoupper(substr($company['name'], 0, 2)) */
export function getCompanyAbbrev(name) {
  if (!name) return 'CO'
  return name.trim().substring(0, 2).toUpperCase()
}

export function formatMoney(value) {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatMonthYear(month, year) {
  const date = new Date(year, month - 1, 1)
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

export function capitalize(value) {
  if (!value) return ''
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
