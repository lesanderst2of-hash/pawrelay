import { useEffect, useState } from 'react'
import type { Project } from '../../contracts/v1.ts'
import { weights } from './ranking.ts'
import type { rank } from './ranking.ts'
import type reportData from '../../ml/report/final.json'
import { benchmark } from './model.ts'
const pct = (n: number) => (100 * n).toFixed(1) + '%'
const fixed = (n: number) => n.toFixed(3)
type List = ReturnType<typeof rank<Project>>
export function Score({
  p,
  ranked,
  byViews,
  enabled,
  onChange,
}: {
  p: Project
  ranked: List
  byViews: List
  enabled: boolean
  onChange: () => void
}) {
  const position = (list: List) => list.items.findIndex((r) => r.p.id === p.id)
  const r = ranked.items[position(ranked)]
  return (
    <section className="scorebox">
      {r && r.score != null && (
        <>
          <div className="line">
            <b>With model #{position(ranked) + 1}</b>
            <span>By views #{position(byViews) + 1}</span>
          </div>
          <div className="scoreparts" aria-label={'Candidate score ' + fixed(r.score)}>
            {[
              ['Long wait', weights.risk * r.prediction.riskP!],
              ['Low views', weights.exposure * r.exposure],
              ['Food gap', weights.gap * r.gap],
            ].map(([title, value]) => (
              <div key={title}>
                <b>{fixed(Number(value))}</b>
                <small>{title}</small>
              </div>
            ))}
          </div>
          <p>
            Weighted score <b>{fixed(r.score)}</b>
            {r.rescued ? ' · Fifth-place visibility rule applied.' : ''}
          </p>
        </>
      )}
      <button role="switch" aria-checked={enabled} className="mode-switch" onClick={onChange}>
        <span />
        Use model on Discover
      </button>
      <small>Applies to this browser. Switch off to compare the same pets by views alone.</small>
      {p.pet.ageMonths > 255 && (
        <p>Older than the oldest training source record. Treat this estimate with care.</p>
      )}
      {(p.pet.sex === 'unknown' || p.pet.size === 'unknown') && (
        <p>Missing sex or size was absent in the eligible data. This case is less certain.</p>
      )}
    </section>
  )
}
export function ModelEvidence({ report }: { report: typeof reportData }) {
  const h = report.holdout
  const [coverage, set] = useState(false)
  const [timing, measure] = useState<ReturnType<typeof benchmark>>(null)
  const metric = coverage ? 'coverage' : 'share'
  const strategies = [
    ['random', 'Random'],
    ['exposure', 'Fewest views'],
    ['risk', 'Risk only'],
    ['combined', 'PawRelay'],
    ['noRisk', 'Without risk'],
    ['unguarded', 'No fifth slot'],
    ['noRiskUnguarded', 'Neither rule'],
  ] as const
  return (
    <div className="evidence-chart">
      <h3>Does it find long waits?</h3>
      <p>
        {report.audit.eligible.toLocaleString('en-US')} single-pet records. We kept {h.sample.groups}{' '}
        rescuers and {h.sample.rows.toLocaleString('en-US')} listings outside model development. No
        rescuer appears in both sets.
      </p>
      <div className="scoreparts">
        {[
          ['ROC-AUC', h.model.auc],
          ['Average precision', h.model.ap],
          ['Brier score', h.model.brier],
        ].map(([k, val]) => (
          <div key={k}>
            <b>{fixed(Number(val))}</b>
            <small>{k}</small>
          </div>
        ))}
      </div>
      <p>
        Constant baseline AP {fixed(h.constant.ap)}. The model estimated {pct(h.model.predicted)} long
        waits overall. We observed {pct(h.model.observed)}. Average predictions for dogs exceeded the
        observed rate by{' '}
        {((h.diagnostics.species.dog.predicted - h.diagnostics.species.dog.observed) * 100).toFixed(1)}{' '}
        percentage points.
      </p>
      <details>
        <summary>Validation and failure cases</summary>
        <p>
          LightGBM had higher average precision in {report.development.treeWins} of five grouped folds.
          Two fold differences were below 0.001. Calibration used separate inner folds. Holdout AUC was{' '}
          {fixed(h.diagnostics.species.cat.auc)} for cats and {fixed(h.diagnostics.species.dog.auc)} for
          dogs.
        </p>
        <p>
          The highest calibration bin had 66 profiles, with a 51.9% mean prediction and 37.9% observed.
          In a separate analysis using score deciles, among {h.diagnostics.errors.highestBand} listings
          in the highest score band, {h.diagnostics.errors.fastInHighestBand} did not have a long wait.
          Our lowest band still contained {h.diagnostics.errors.slowInLowestBand} long waits. Historical
          records can miss updates.
        </p>
        <img
          src="/calibration.png"
          className="plot"
          alt="Calibration chart comparing predicted and observed long-wait rates in the development and holdout samples."
        />
        <a
          className="text"
          href="https://www.kaggle.com/competitions/petfinder-ai-fur-good/data"
          target="_blank"
          rel="noreferrer"
        >
          Kaggle · AI Fur Good data ↗
        </a>
      </details>
      <h3>Who gets a place?</h3>
      <p>
        Replay of {h.replay.slots} positions. Long waits are historical labels. View counts and funding
        gaps are simulated.
      </p>
      <div className="choice">
        <button aria-pressed={!coverage} onClick={() => set(false)}>
          Share of slots
        </button>
        <button aria-pressed={coverage} onClick={() => set(true)}>
          Coverage
        </button>
      </div>
      <p>
        <small>
          {coverage
            ? 'Of all pets with a long wait, how many got a slot?'
            : 'Of all slots, how many went to a pet with a long wait?'}
        </small>
      </p>
      {strategies.map(([key, title]) => {
        const [point, lo, hi] = h.replay.methods[key][metric]
        return (
          <div key={key} className={'bar-row ' + (key === 'combined' ? 'ours' : '')}>
            <div className="line">
              <span>{title}</span>
              <b>{pct(point)}</b>
            </div>
            <div className="bar">
              <div style={{ width: pct(point) }} />
            </div>
            <small>
              95% interval · {pct(lo)} – {pct(hi)}
            </small>
          </div>
        )
      })}
      <p>
        Risk alone finds more long waits. The combined rule gives less-seen pets a turn. Its long-wait
        coverage is {pct(h.replay.methods.combined.catCoverage[0])} for cats and{' '}
        {pct(h.replay.methods.combined.dogCoverage[0])} for dogs.
      </p>
      <small>
        1,000 paired rescuer resamples with the same slot allocation. In the development replay, coverage
        of long-wait cats was 6.2 percentage points lower than for dogs. These estimates cannot tell us
        whether donations will rise.
      </small>
      <button className="button" onClick={() => measure(benchmark())}>
        Time local predictions
      </button>
      {timing && (
        <p role="status">
          {timing.ms.toFixed(4)} ms average across 2,500 predictions · {(timing.bytes / 1024).toFixed(1)}{' '}
          KiB compact parameters. Device-specific.
        </p>
      )}
    </div>
  )
}

type UsageRow = {
  requests: number
  rowsReturned: number
  rowsChanged: number
  day: string
  imageBytes: number
  cpuMicros: number
  dbBytes: number
  errors: number
}
export function Usage() {
  const [log, set] = useState<{ days: UsageRow[]; today: string; mode: string }>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    fetch('/api/v1/usage')
      .then((res) => {
        if (!res.ok) throw Error()
        return res.json()
      })
      .then(set)
      .catch(() => fail(true))
  }, [])
  if (!log) return <p>{failed ? 'Usage unavailable.' : 'Checking usage…'}</p>
  const sum = (key: Exclude<keyof UsageRow, 'day'>) => log.days.reduce((acc, r) => acc + r[key], 0)
  return (
    <div className="usage">
      <h3>Observed usage</h3>
      <p>
        {log.mode} · {log.days.length} of 14 UTC dates have requests, through {log.today}. Other dates
        have no measurements.
      </p>
      <div className="data">
        {[
          ['Requests', sum('requests')],
          ['Errors', sum('errors')],
          ['Process CPU', (sum('cpuMicros') / 1000).toFixed(1) + ' ms'],
          ['DB rows returned / changed', sum('rowsReturned') + ' / ' + sum('rowsChanged')],
          ['Image transfer', (sum('imageBytes') / 1048576).toFixed(2) + ' MiB'],
          [
            'SQLite size',
            log.days.length ? (log.days[0].dbBytes / 1024).toFixed(0) + ' KiB' : 'Unavailable',
          ],
        ].map(([label, value]) => (
          <div className="line" key={label}>
            <span>{label}</span>
            <b>{value}</b>
          </div>
        ))}
      </div>
      <small>
        Whole instance. Database counts measure application results and changes. Concurrent requests may
        share process CPU. No cloud billing evidence yet.
      </small>
    </div>
  )
}
