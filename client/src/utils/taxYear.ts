/** UK tax year runs 6 April → 5 April */

export function getTaxYearStart(from = new Date()): Date {
  const year =
    from.getMonth() > 3 || (from.getMonth() === 3 && from.getDate() >= 6)
      ? from.getFullYear()
      : from.getFullYear() - 1
  return new Date(year, 3, 6) // April 6
}

export function getPrevTaxYearRange(): { start: Date; end: Date } {
  const thisStart = getTaxYearStart()
  const prevStart = new Date(thisStart)
  prevStart.setFullYear(prevStart.getFullYear() - 1)
  const prevEnd = new Date(thisStart)
  prevEnd.setDate(prevEnd.getDate() - 1)
  return { start: prevStart, end: prevEnd }
}

export function getTaxYearLabel(from = new Date()): string {
  const start = getTaxYearStart(from)
  return `${start.getFullYear()}/${String(start.getFullYear() + 1).slice(2)}`
}

export const ISA_ANNUAL_ALLOWANCE = 20_000
