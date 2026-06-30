export function calcAnnualTax(annual) {
  if (annual <= 600000) return 0
  if (annual <= 1200000) return Math.round((annual - 600000) * 0.05)
  if (annual <= 2200000) return Math.round(30000 + (annual - 1200000) * 0.15)
  if (annual <= 3200000) return Math.round(180000 + (annual - 2200000) * 0.25)
  if (annual <= 4100000) return Math.round(430000 + (annual - 3200000) * 0.30)
  return Math.round(700000 + (annual - 4100000) * 0.35)
}

export function getSalaryPreview({
  basicSalary = 0,
  houseRentAllowance = 0,
  medicalAllowance = 0,
  transportAllowance = 0,
  otherAllowance = 0,
} = {}) {
  const basic = Number(basicSalary) || 0
  const hra = Number(houseRentAllowance) || 0
  const med = Number(medicalAllowance) || 0
  const trans = Number(transportAllowance) || 0
  const other = Number(otherAllowance) || 0
  const gross = basic + hra + med + trans + other
  const taxMon = Math.round(calcAnnualTax(gross * 12) / 12)
  const pf = Math.round(basic * 0.05)
  const net = gross - taxMon - pf

  return { gross, taxMon, pf, net }
}
