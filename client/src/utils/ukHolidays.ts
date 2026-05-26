/**
 * UK Bank Holidays — England & Wales
 *
 * Generates bank holiday dates algorithmically.  Known one-off royal/special
 * occasions are hard-coded as overrides so the algorithm stays accurate for
 * years where parliament moved or added a bank holiday.
 *
 * Covered years: any year; special overrides baked in for 2020, 2022, 2023.
 */

/** Format a local Date as YYYY-MM-DD (avoids UTC-offset surprises) */
export function toLocalISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

/** Easter Sunday — Anonymous Gregorian algorithm */
function easterSunday(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m2 = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m2 + 114) / 31) - 1 // 0-indexed
  const day = ((h + l - 7 * m2 + 114) % 31) + 1
  return new Date(year, month, day)
}

/** First Monday of a given month (month is 0-indexed) */
function firstMondayOfMonth(year: number, month: number): Date {
  const d = new Date(year, month, 1)
  const dow = d.getDay()
  // (8 - dow) % 7 gives 0 when Monday, correct offset otherwise
  const offset = (8 - dow) % 7
  return new Date(year, month, 1 + offset)
}

/** Last Monday of a given month (month is 0-indexed) */
function lastMondayOfMonth(year: number, month: number): Date {
  const last = new Date(year, month + 1, 0) // last day of month
  const dow = last.getDay()
  const sub = dow === 0 ? 6 : dow - 1 // days back to reach Monday
  return new Date(year, month, last.getDate() - sub)
}

/**
 * Starting from `from`, find the next calendar day that is:
 *  - Not Saturday or Sunday
 *  - Not already in `taken`
 */
function nextWorkingDayFrom(from: Date, taken: Set<string>): Date {
  const d = new Date(from)
  for (;;) {
    const dow = d.getDay()
    if (dow !== 0 && dow !== 6 && !taken.has(toLocalISO(d))) return d
    d.setDate(d.getDate() + 1)
  }
}

/**
 * Resolve a bank holiday: if the nominal date falls on a weekend, or is
 * already claimed by another substitute, move forward to the next valid
 * working day (UK substitution rule).
 */
function resolveHoliday(nominal: Date, taken: Set<string>): Date {
  const dow = nominal.getDay()
  if (dow !== 0 && dow !== 6 && !taken.has(toLocalISO(nominal))) return nominal
  return nextWorkingDayFrom(nominal, taken)
}

/**
 * Returns a Set of YYYY-MM-DD strings representing England & Wales bank
 * holidays for the given year.
 *
 * Substitution rules applied: if a fixed holiday falls on Sat/Sun the
 * substitute is the next available Mon (or Tue if Mon is already taken).
 *
 * One-off overrides:
 *  2020 — Early May BH moved to 8 May (VE Day 75th anniversary)
 *  2022 — Spring BH moved to 2 Jun; additional BH 3 Jun (Platinum Jubilee)
 *  2023 — Additional BH 8 May (King Charles III Coronation)
 *
 * Results are cached in a module-level Map so each year is computed at most
 * once per browser session regardless of how many components call this.
 */
const _cache = new Map<number, Set<string>>()

export function getUKBankHolidays(year: number): Set<string> {
  if (_cache.has(year)) return _cache.get(year)!

  const h = new Set<string>()
  const add = (d: Date) => h.add(toLocalISO(d))

  // ── New Year's Day ─────────────────────────────────────────────────────────
  add(resolveHoliday(new Date(year, 0, 1), h))

  // ── Easter (Good Friday + Easter Monday) ──────────────────────────────────
  const easter = easterSunday(year)
  // Good Friday is always a Friday — no substitution needed
  add(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 2))
  // Easter Monday is always a Monday — no substitution needed
  add(new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 1))

  // ── Early May Bank Holiday ─────────────────────────────────────────────────
  if (year === 2020) {
    add(new Date(2020, 4, 8)) // Moved: VE Day 75th
  } else {
    add(firstMondayOfMonth(year, 4)) // First Monday of May
  }

  // ── Spring Bank Holiday ────────────────────────────────────────────────────
  if (year === 2022) {
    // Normal Spring BH (last Mon in May = 30 May) was moved to 2 Jun;
    // an extra BH was added on 3 Jun for the Platinum Jubilee.
    add(new Date(2022, 5, 2)) // Spring BH moved to 2 Jun
    add(new Date(2022, 5, 3)) // Platinum Jubilee extra BH
  } else {
    add(lastMondayOfMonth(year, 4)) // Last Monday of May
  }

  // ── Coronation extra (2023) ────────────────────────────────────────────────
  if (year === 2023) {
    add(new Date(2023, 4, 8)) // 8 May 2023
  }

  // ── Summer Bank Holiday ────────────────────────────────────────────────────
  add(lastMondayOfMonth(year, 7)) // Last Monday of August

  // ── Christmas & Boxing Day (substitution handles Sat/Sun clashes) ──────────
  const xmas = new Date(year, 11, 25)
  add(resolveHoliday(xmas, h))
  add(resolveHoliday(new Date(year, 11, 26), h))

  _cache.set(year, h)
  return h
}

/**
 * Given a date, walk backwards day-by-day until we find a day that is:
 *  - Not Saturday or Sunday
 *  - Not in the provided bank holidays set
 *
 * Used to compute "last working day before the nominal pay date".
 * Requires the caller to pass holidays for the relevant year(s).
 */
export function getLastWorkingDayOnOrBefore(date: Date, holidays: Set<string>): Date {
  const d = new Date(date)
  for (;;) {
    const dow = d.getDay()
    if (dow !== 0 && dow !== 6 && !holidays.has(toLocalISO(d))) return d
    d.setDate(d.getDate() - 1)
  }
}
