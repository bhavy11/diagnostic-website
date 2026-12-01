// Small display helpers, shared by every page

// 350 -> "₹350.00"   (the API sends money as text like "350.00")
export function money(value) {
  return `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// "2026-12-05T09:30:00.000Z" -> "5 Dec 2026, 3:00 pm" (in the viewer's own time zone)
export function dateTime(value) {
  return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

// A Date -> the "YYYY-MM-DDTHH:mm" text that <input type="datetime-local"> understands
export function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
