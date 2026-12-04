/** Replace fresh queries; append subsequent pages without repeated records. */
export function mergePageRows<T extends { id?: unknown }>(previous: T[], incoming: T[], append: boolean): T[] {
  if (!append) return [...incoming]
  const result = [...previous]
  const indices = new Map(result.flatMap((row, index) => row.id == null ? [] : [[String(row.id), index] as const]))
  for (const row of incoming) {
    const index = row.id == null ? undefined : indices.get(String(row.id))
    if (index != null) result[index] = row
    else { if (row.id != null) indices.set(String(row.id), result.length); result.push(row) }
  }
  return result
}
/** Keep whole full/half width controls within two rows. */
export function compactFilterCount(spans: number[], maxRows = 2) {
  let cells = 0, count = 0
  for (const span of spans) {
    if (span === 2 && cells % 2) cells++
    if (cells + span > maxRows * 2) break
    cells += span; count++
  }
  return count
}
