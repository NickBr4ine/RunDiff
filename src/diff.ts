export type Status = 'passed' | 'failed'
export type Report = Map<string, Status>
export const changes = ['Regression', 'Fixed', 'Added', 'Removed', 'Unchanged'] as const
export type Change = typeof changes[number]
export type Result = {
  name: string
  baseline?: Status
  current?: Status
  change: Change
}

export function parseReport(text: string): Report {
  let entries: unknown
  try {
    entries = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON. Check the file for missing quotes or extra commas.')
  }
  if (!Array.isArray(entries)) throw new Error('Expected a JSON array of test results.')
  if (entries.length > 2000) throw new Error('Choose a report with up to 2,000 tests.')

  const report: Report = new Map()
  for (const [i, entry] of entries.entries()) {
    const row = 'Test ' + (i + 1)
    if (typeof entry?.name !== 'string' || !entry.name.trim()) {
      throw new Error(row + ' needs a non-empty name.')
    }
    const name = entry.name.trim()
    if (report.has(name)) throw new Error(row + ' repeats an earlier name. Use unique test names.')
    if (entry.status !== 'passed' && entry.status !== 'failed') {
      throw new Error(row + ' needs a status of "passed" or "failed".')
    }
    report.set(name, entry.status)
  }
  return report
}

function classify(before?: Status, after?: Status): Change {
  if (!before) return 'Added'
  if (!after) return 'Removed'
  if (before === after) return 'Unchanged'
  return after === 'passed' ? 'Fixed' : 'Regression'
}

export function compare(baseline: Report, current: Report): Result[] {
  const names = new Set([...baseline.keys(), ...current.keys()])
  return Array.from(names, name => {
    const before = baseline.get(name)
    const after = current.get(name)
    return { name, baseline: before, current: after, change: classify(before, after) }
  }).sort((a, b) => changes.indexOf(a.change) - changes.indexOf(b.change))
}
