export function dateInputType(type = 'date') { return type.includes('datetime') ? 'datetime-local' : type.includes('month') ? 'month' : type.includes('year') ? 'number' : 'date' }
function pad(value: number) { return String(value).padStart(2, '0') }
export function dateInputValue(value: unknown, type = 'date'): string {
  if (value == null || value === '') return ''
  if (type.includes('year') && !type.includes('datetime')) return value instanceof Date ? String(value.getFullYear()) : String(value).slice(0, 4)
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/.test(value)) return type.includes('datetime') ? value.replace(' ','T').slice(0,16) : type.includes('month') ? value.slice(0,7) : value.slice(0,10)
  const date = value instanceof Date ? value : new Date(typeof value === 'number' ? value : String(value).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return ''
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return type.includes('datetime') ? `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}` : type.includes('month') ? day.slice(0, 7) : day
}
export function dateModelValue(value: string, valueFormat?: string): string | number | Date | null {
  if (!value) return null
  const date = new Date(value.length === 4 ? `${value}-01-01T00:00:00` : value.length === 7 ? `${value}-01T00:00:00` : value.length === 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(date.getTime())) return null
  if (!valueFormat) return date
  if (valueFormat === 'x') return date.getTime()
  if (valueFormat === 'X') return Math.floor(date.getTime() / 1000)
  const offset = -date.getTimezoneOffset(), zone = `${offset < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`
  const parts: Record<string,string> = {YYYY:String(date.getFullYear()),MM:pad(date.getMonth()+1),DD:pad(date.getDate()),HH:pad(date.getHours()),mm:pad(date.getMinutes()),ss:pad(date.getSeconds()), Z:zone, ZZ:zone.replace(':','')}
  return valueFormat.replace(/YYYY|MM|DD|HH|mm|ss|ZZ|Z/g, token => parts[token])
}
