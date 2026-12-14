import { useMemo, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight, CircleCheck, CircleX, FileJson, GitCompareArrows, RefreshCcw,
  Search, Upload, X, type LucideIcon, ArrowDownRight, ArrowUpRight, Plus, Minus, Equal,
} from 'lucide-react'
import baselineText from '../examples/baseline.json?raw'
import currentText from '../examples/current.json?raw'
import { changes, compare, parseReport, type Change, type Report, type Status } from './diff'
import './style.css'

type Run = { filename: string, report: Report }
type Pair = { baseline: Run, current: Run }
const example: Pair = {
  baseline: { filename: 'baseline.json', report: parseReport(baselineText) },
  current: { filename: 'current.json', report: parseReport(currentText) },
}

async function readRun(data: FormData, field: string): Promise<Run> {
  const file = data.get(field)
  if (!(file instanceof File) || !file.name) throw new Error('Select a ' + field + ' file.')
  if (file.size > 1024 * 1024) throw new Error('The ' + field + ' file exceeds 1 MiB.')
  try {
    return {filename: file.name, report: parseReport(await file.text())}
  } catch (error) {
    throw new Error('Check the ' + field + ' file. ' + (error instanceof Error ? error.message : 'Unable to read file.'))
  }
}

function ImportRuns({ onCompare }: { onCompare: (pair: Pair) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const baseline = await readRun(data, 'baseline')
      const current = await readRun(data, 'current')
      onCompare({baseline, current})
      dialog.current?.close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check both files and try again.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <button className="primary" onClick={() => dialog.current?.showModal()}>
      <Upload size={17} /> Load reports
    </button>
    <dialog ref={dialog} aria-labelledby="load-title" onCancel={e => { if (busy) e.preventDefault() }}>
      <form onSubmit={submit}>
        <div className="line">
          <h2 id="load-title">Load reports</h2>
          <button type="button" disabled={busy} aria-label="Close" onClick={() => {setError(''); dialog.current?.close()}}><X /></button>
        </div>
        <p>Choose two local JSON files, each up to 1 MiB and 2,000 tests. Files stay in this browser tab.</p>
        <code>[{'{"name":"login","status":"passed"}'}]</code>
        <p>Each test needs a unique name and a status of "passed" or "failed".</p>
        <label>Baseline<input type="file" name="baseline" accept=".json,application/json" required disabled={busy} /></label>
        <label>Current<input type="file" name="current" accept=".json,application/json" required disabled={busy} /></label>
        {error && <p className="failed" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Reading…' : 'Compare runs'}</button>
      </form>
    </dialog>
  </>
}

const icons: Record<Change, LucideIcon> = {
  Regression: ArrowDownRight, Fixed: ArrowUpRight, Added: Plus, Removed: Minus, Unchanged: Equal,
}

function StatusMark({ value }: {value?: Status}) {
  if (!value) return <span className="missing">Absent</span>
  const Icon = value === 'passed' ? CircleCheck : CircleX
  return <span className={value}><Icon size={16} aria-hidden />{value === 'passed' ? 'Passed' : 'Failed'}</span>
}

function App() {
  const [pair, setPair] = useState(example)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Change | 'All'>('All')
  const rows = useMemo(() => compare(pair.baseline.report, pair.current.report), [pair])
  const term = query.trim().toLowerCase()
  const visible = rows.filter(row => (filter === 'All' || row.change === filter) && row.name.toLowerCase().includes(term))

  function show(next: Pair) {
    setQuery('')
    setFilter('All')
    setPair(next)
  }

  return <>
    <header>
      <div className="wrap line">
        <strong className="brand"><GitCompareArrows size={29} />RunDiff</strong>
        <ImportRuns onCompare={show} />
      </div>
    </header>
    <main className="wrap">
      <div className="line intro">
        <h1>Test run comparison</h1>
        {pair === example ? <span className="demo">Sample data</span> :
          <button onClick={() => show(example)}><RefreshCcw size={15} /> Restore sample</button>}
      </div>
      <div className="sources">
        <span><FileJson size={18} />{pair.baseline.filename}</span>
        <ArrowRight size={20} aria-label="compared with" />
        <span><FileJson size={18} />{pair.current.filename}</span>
      </div>
      <div className="filters" role="group" aria-label="Filter by change">
        {(['All', ...changes] as const).map(key => {
          const count = key === 'All' ? rows.length : rows.filter(row => row.change === key).length
          return <button key={key} className={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {key === 'Regression' ? 'Regressions' : key}<b>{count}</b>
          </button>
        })}
      </div>
      <div className="line toolbar">
        <div role="status">Showing {visible.length} of {rows.length} tests</div>
        <label className="search">
          <Search size={18} />
          <input type="search" placeholder="Search test names" aria-label="Search test names"
            value={query} onChange={e => setQuery(e.target.value)} />
        </label>
      </div>
      {visible.length ? <table aria-label="Test results">
        <thead><tr><th>Test name</th><th>Baseline</th><th>Current</th><th>Change</th></tr></thead>
        <tbody>{visible.map(row => {
          const Icon = icons[row.change]
          return <tr key={row.name}>
            <th scope="row">{row.name}</th>
            <td><StatusMark value={row.baseline} /></td>
            <td><StatusMark value={row.current} /></td>
            <td><span className={'change ' + row.change}><Icon size={16} aria-hidden />{row.change}</span></td>
          </tr>
        })}</tbody>
      </table> : <div className="empty">
        {rows.length ? <>No tests match these filters.<button onClick={() => show(pair)}>Clear filters</button></>
          : 'Both reports are empty. Load reports with at least one test.'}
      </div>}
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
