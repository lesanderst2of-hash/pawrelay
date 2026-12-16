import { useId, useMemo, useState } from 'react'
import type { PetInput, Prediction, Project } from '../../contracts/v1.ts'
import { audit, type Audit, type AuditRow } from './audit.ts'
import { weights } from './ranking.ts'
import './RankAudit.css'

export type RankAuditProps = {
  projects: Project[]
  selected: string
  enabled: boolean
  predict: (pet: PetInput) => Prediction
}

const LIMIT = 8
const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const num = (x: number) => x.toFixed(3)
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : '0')
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

function explain(a: Audit, r: AuditRow, enabled: boolean): string {
  if (!enabled) {
    const base = `Model ranking is off, so the live order is fewest 7-day views first (${compact.format(r.views7d)} views).`
    return a.fallback ? base : `${base} With the model on it would be #${r.guard}.`
  }
  if (a.fallback)
    return `${a.missing} of ${a.size} pets have no model score, so no scores are shown and the order falls back to fewest 7-day views first. The guard does not change this order.`
  const without =
    r.delta === 0
      ? 'It would hold the same place without the guard.'
      : `Without the guard it would be #${r.plain}.`
  if (r.guardSlot)
    return `#${r.guard} is a guard slot. Every fifth place goes to the remaining pet with the fewest 7-day views. ${without}`
  if (r.delta < 0)
    return `Placed by score, then moved down ${plural(-r.delta, 'place')} because guard slots above it went to lower-exposure pets. ${without}`
  return `Placed by score (0.60 risk + 0.25 exposure + 0.15 funding gap). ${without}`
}

function AuditBody({
  a,
  selected,
  enabled,
  projects,
}: {
  a: Audit
  selected: string
  enabled: boolean
  projects: Project[]
}) {
  const [showAll, setShowAll] = useState(false)
  const tableId = useId()
  if (a.size === 0) return <p className="ra-empty">No open projects to rank right now.</p>

  const ordered = enabled ? a.rows : [...a.rows].sort((x, y) => x.views - y.views)
  const sel = a.selected
  const index = ordered.findIndex((r) => r.id === selected)
  const head = showAll ? ordered : ordered.slice(0, LIMIT)
  const tail = !showAll && index >= LIMIT ? ordered[index] : null
  const marks = !a.fallback
  const movedSlots = a.slots.filter((s) => s.moved).length
  const unranked = sel ? null : projects.find((p) => p.id === selected)
  const live = (on: boolean) => (on ? 'ra-num ra-live' : 'ra-num')

  const line = (r: AuditRow) => {
    const me = r.id === selected
    return (
      <tr key={r.id} className={me ? 'ra-sel' : undefined} aria-current={me ? 'true' : undefined}>
        <th scope="row" className="ra-pet" title={r.name}>
          {r.name}
        </th>
        <td className={live(enabled)}>
          #{r.guard}
          {marks && r.guardSlot && (
            <>
              <span className="ra-mark" aria-hidden="true">
                ◆
              </span>
              <span className="ra-sr"> guard slot</span>
            </>
          )}
        </td>
        <td className="ra-num">#{r.plain}</td>
        <td className={live(!enabled)}>#{r.views}</td>
        <td className="ra-num">{signed(r.delta)}</td>
      </tr>
    )
  }

  const guardText = a.fallback
    ? 'Guard slots change nothing here: without model scores, both orders already put the fewest views first.'
    : a.slots.length === 0
      ? 'Fewer than five open pets, so no guard slot is used.'
      : `${enabled ? '' : 'With the model on, '}${plural(a.slots.length, 'guard slot')}, ${movedSlots} changed who sits there. ${a.moved} of ${a.size} places differ from the no-guard order.`

  return (
    <>
      <div className="ra-status">
        <span className={`ra-chip${!enabled || a.fallback ? ' ra-chip--muted' : ''}`}>
          {!enabled
            ? 'Model off · views only'
            : a.fallback
              ? 'Model score missing · views only'
              : 'Model + guard'}
        </span>
        {a.modelVersion && (
          <span className="ra-version" title={a.modelVersion}>
            {a.modelVersion}
          </span>
        )}
      </div>
      <p className="ra-pool">
        {a.size} open pets · all species · UTC day {a.day}
      </p>

      {sel ? (
        <div className="ra-focus">
          <div className="ra-focus-head">
            <span className="ra-name" title={sel.name}>
              {sel.name}
            </span>
            <span className="ra-pos">
              <b>#{enabled ? sel.guard : sel.views}</b> of {a.size}
            </span>
          </div>
          <p className="ra-explain">{explain(a, sel, enabled)}</p>
          {sel.score != null && sel.riskP != null && (
            <table className="ra-break">
              <caption className="ra-sr">Score breakdown for {sel.name}</caption>
              <tbody>
                <tr>
                  <th
                    scope="row"
                    title="Estimate based on historical listings still waiting after 100 days."
                  >
                    Risk (est.) ×{weights.risk.toFixed(2)}
                  </th>
                  <td>{pct(sel.riskP)}</td>
                  <td>+{num(weights.risk * sel.riskP)}</td>
                </tr>
                <tr>
                  <th
                    scope="row"
                    title={`${compact.format(sel.views7d)} views in 7 days; fewer views gives a higher value.`}
                  >
                    Low exposure ×{weights.exposure.toFixed(2)}
                  </th>
                  <td>{sel.exposure.toFixed(2)}</td>
                  <td>+{num(weights.exposure * sel.exposure)}</td>
                </tr>
                <tr>
                  <th scope="row" title="Remaining share of the weekly food target.">
                    Funding gap ×{weights.gap.toFixed(2)}
                  </th>
                  <td>{pct(sel.gap)}</td>
                  <td>+{num(weights.gap * sel.gap)}</td>
                </tr>
                <tr className="ra-total">
                  <th scope="row">Score</th>
                  <td />
                  <td>{num(sel.score)}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <p className="ra-explain">
          {unranked
            ? `${unranked.name} is fully funded and is not ranked.`
            : 'Select a pet to see why it sits where it does.'}
        </p>
      )}

      <p className="ra-guard">{guardText}</p>

      <table className="ra-table" id={tableId}>
        <caption className="ra-sr">Positions under three orders</caption>
        <colgroup>
          <col />
          <col className="ra-c-pos" />
          <col className="ra-c-pos" />
          <col className="ra-c-pos" />
          <col className="ra-c-delta" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Pet</th>
            <th scope="col" className={enabled ? 'ra-live' : undefined}>
              Model{enabled && <span className="ra-sr"> (live)</span>}
            </th>
            <th scope="col">No guard</th>
            <th scope="col" className={!enabled ? 'ra-live' : undefined}>
              Views{!enabled && <span className="ra-sr"> (live)</span>}
            </th>
            <th scope="col">
              <abbr title="Places gained from the guard">Δ</abbr>
            </th>
          </tr>
        </thead>
        <tbody>
          {head.map(line)}
          {tail && (
            <tr className="ra-gap" aria-hidden="true">
              <td colSpan={5}>…</td>
            </tr>
          )}
          {tail && line(tail)}
        </tbody>
      </table>
      {ordered.length > LIMIT && (
        <button
          type="button"
          className="ra-more"
          aria-expanded={showAll}
          aria-controls={tableId}
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? `Show top ${LIMIT}` : `Show all ${ordered.length}`}
        </button>
      )}

      <p className="ra-legend">
        Model uses the guard{marks ? ' (◆ guard slot)' : ''}. No guard keeps the scores and removes the
        rule. Views puts the fewest 7-day views first. Highlighted column is live. Δ shows places gained
        from the guard.
      </p>
      <p className="ra-note">
        Display order only. Risk is a historical estimate. This audit is not evidence of faster adoption
        or more funding. Demo only — no real money moves.
      </p>
    </>
  )
}

export function RankAudit({ projects, selected, enabled, predict }: RankAuditProps) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const bodyId = `${id}-body`
  const titleId = `${id}-title`
  const result = useMemo(
    () => (open ? audit(projects, selected, predict) : null),
    [open, projects, selected, predict],
  )
  return (
    <section className="rank-audit" aria-labelledby={titleId}>
      <button
        type="button"
        className="ra-toggle"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
      >
        <span id={titleId} className="ra-title">
          Why this position?
        </span>
        <span className="ra-hint">{open ? 'Hide' : 'Show'}</span>
        <span className="ra-chev" aria-hidden="true" />
      </button>
      <div id={bodyId} className="ra-body" hidden={!open}>
        {result && <AuditBody a={result} selected={selected} enabled={enabled} projects={projects} />}
      </div>
    </section>
  )
}
