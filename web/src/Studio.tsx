import { useState, useEffect, type FormEvent } from 'react'
import { ArrowRight, Check, FlaskConical, Pencil, Plus, RotateCcw, Share2 } from 'lucide-react'
import { colors, sexes, sizes, type PetInput, type Project, type Demo } from '../../contracts/v1.ts'
import { api, rm, message, type Metrics } from './api.ts'
import { Back, Modal, Portrait, Select } from './ui.tsx'
import { RankAudit } from './RankAudit.tsx'
import { rank } from './ranking.ts'
import report from '../../ml/report/final.json'
import { ModelEvidence, Score, Usage } from './Insights.tsx'
import { installed, predict, replay, checkPortability, useModel } from './model.ts'
import { scenarios } from '../../contracts/scenarios.ts'
import { History } from './Detail.tsx'

function Editor({ p, done, close }: { p?: Project; done: (id: string) => void; close: () => void }) {
  const [pet, set] = useState<PetInput>(
    p?.pet ?? {
      species: 'cat',
      ageMonths: 12,
      sex: 'unknown',
      size: 'unknown',
      primaryColor: 'unknown',
    },
  )
  const [busy, lock] = useState(false)
  const [error, err] = useState('')
  const [months, age] = useState(String(pet.ageMonths))
  const field = (id: Exclude<keyof PetInput, 'ageMonths'>, label: string, items: readonly string[]) => (
    <label>
      {label}
      <Select label={label} value={pet[id]} set={(v) => set({ ...pet, [id]: v })} items={items} />
    </label>
  )
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const attr = { ...pet, ageMonths: Number(months) }
    lock(true)
    try {
      const result = p
        ? await api.edit(p.id, attr, p.revision)
        : await api.create({
            name: String(data.get('name')),
            pet: attr,
            beneficiary: 'Harbor Paws (Demo)',
            budgetNote: String(data.get('note')),
            targetNetSen: Math.round(Number(data.get('amount')) * 100),
          })
      done(result.project.id)
    } catch (e) {
      err(message(e))
      lock(false)
    }
  }
  return (
    <Modal title={p ? 'Edit ' + p.name : 'New test project'} close={close} busy={busy}>
      <form onSubmit={submit} className="editor">
        {!p && (
          <label>
            Pet name
            <input required name="name" maxLength={40} placeholder="e.g. Toast" />
          </label>
        )}
        <div className="fields">
          {field('species', 'Species', ['cat', 'dog'])}
          <label>
            Age in months
            <input
              type="number"
              min={0}
              max={360}
              required
              step={1}
              value={months}
              onChange={(e) => age(e.target.value)}
            />
          </label>
          {field('sex', 'Sex', sexes)}
          {field('size', 'Adult size', sizes)}
          {field('primaryColor', 'Coat color', colors)}
          {!p && (
            <label>
              Net goal (RM)
              <input
                type="number"
                name="amount"
                min="0.01"
                max="100000"
                step="0.01"
                required
                defaultValue="70"
              />
            </label>
          )}
        </div>
        {!p && (
          <label>
            Budget note
            <textarea
              name="note"
              required
              maxLength={240}
              defaultValue="One week of food. Illustrative budget only."
            />
          </label>
        )}
        <small>Harbor Paws (Demo) · Use fictional details only.</small>
        {error && <p role="alert">{error}</p>}
        <button className="button primary block" disabled={busy}>
          {p ? 'Save changes' : 'Create project'}
        </button>
      </form>
    </Modal>
  )
}
function Pair() {
  const [after, set] = useState(false)
  return (
    <div className="panel">
      <span className="eyebrow">Fixture only</span>
      <h3>Try a ranking change</h3>
      <p>
        Both sample projects need half their budget. A has a higher example risk. Increase its views to
        see how the order changes.
      </p>
      {replay(after).map((r, i) => (
        <div className="pair line" key={r.p.id}>
          <b>
            {i + 1}. Project {r.p.id}
          </b>
          <span>P {r.prediction.riskP?.toFixed(2)}</span>
          <span>{r.p.views7d} views</span>
          <strong>{r.score?.toFixed(3)}</strong>
        </div>
      ))}
      <button className="button" onClick={() => set(!after)}>
        <RotateCcw size={16} />
        {after ? 'Reset example' : 'Change A from 2 to 9 views'}
      </button>
    </div>
  )
}
export function Studio({ demo }: { demo: Demo }) {
  const [projects, list] = useState(demo.projects)
  const [selected, choose] = useState(new URLSearchParams(location.search).get('pet') || 'milo')
  const [mode, open] = useState('')
  const [error, err] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, lock] = useState(false)
  const p = projects.find((x) => x.id === selected) ?? projects[0]
  const prediction = predict(p.pet)
  const [enabled, enable] = useState(useModel)
  const ranked = rank(projects, predict)
  const byViews = rank(projects, () => ({ riskP: null, mode: 'fallback', modelVersion: 'off' }))
  const ranking = enabled ? ranked : byViews
  const row = ranking.items.findIndex((r) => r.p.id === p.id)
  async function refresh(id?: string) {
    try {
      list((await api.projects()).projects)
      if (id) choose(id)
      err('')
    } catch (e) {
      err(message(e))
    }
  }
  async function post(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = e.currentTarget
    lock(true)
    try {
      await api.update(p.id, String(new FormData(f).get('text')))
      f.reset()
      setNotice('Update posted to the project and all its relay links.')
      err('')
    } catch (e) {
      err(message(e))
    } finally {
      lock(false)
    }
  }
  async function reset() {
    lock(true)
    try {
      await api.reset(demo.demoId)
      localStorage.removeItem('pr:saved')
      localStorage.removeItem('pr:ranking')
      for (const k of Object.keys(sessionStorage))
        if (k.startsWith('pr:last:')) sessionStorage.removeItem(k)
      location.assign('/')
    } catch (e) {
      open('')
      lock(false)
      err(message(e))
    }
  }
  return (
    <>
      <Back />
      <div className="studio-bar">
        <div>
          <h1>Demo studio</h1>
          <p>Build a test project, check the ranking or inspect a receipt.</p>
        </div>
        <div className="actions">
          <button className="button" onClick={() => open('reset')}>
            <RotateCcw />
            Reset demo
          </button>
          <button className="button primary" onClick={() => open('new')}>
            <Plus /> New pet
          </button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="twocol">
        <div className="stack">
          <div className="panel">
            <label>
              Manage a project
              <span className="select">
                <select
                  value={p.id}
                  onChange={(e) => {
                    choose(e.target.value)
                    setNotice('')
                    err('')
                  }}
                >
                  {projects.map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.name} · {rm(x.remainingNetSen)} to go
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <div className="selection">
              <div className="thumb">
                <Portrait p={p} />
              </div>
              <div>
                <h3>{p.name}</h3>
                <small>
                  {p.pet.species} · {p.pet.ageMonths} mo · {p.pet.sex} · {p.pet.size.replace('_', ' ')} ·{' '}
                  {p.pet.primaryColor}
                </small>
              </div>
              <button className="round" onClick={() => open('edit')} aria-label="Edit pet">
                <Pencil size={17} />
              </button>
            </div>
            <div className="data">
              <div className="line">
                <span>7-day views</span>
                <b>{p.views7d}</b>
              </div>
              <div className="line">
                <span>Model</span>
                <b>{prediction.modelVersion}</b>
              </div>
              <div className="line">
                <span>Long-wait estimate</span>
                <b>
                  {prediction.riskP == null
                    ? 'Unavailable'
                    : prediction.outOfSupport
                      ? 'Outside training range'
                      : Math.floor(prediction.riskP * 10) * 10 +
                        '–' +
                        Math.min(100, (Math.floor(prediction.riskP * 10) + 1) * 10) +
                        '%'}
                </b>
              </div>
              <div className="line">
                <span>Discover position</span>
                <b>{row >= 0 ? '#' + (row + 1) : 'Funded'}</b>
              </div>
            </div>
            {prediction.riskP != null && (
              <details>
                <summary>Inspect model output</summary>
                <p>
                  Raw estimate for the ranking calculation · {(prediction.riskP * 100).toFixed(2)}%.{' '}
                  {prediction.outOfSupport
                    ? 'This input includes an age or category absent from the training source. '
                    : ''}
                  In the highest calibration bin, mean predicted risk was 51.9% and the observed rate was
                  37.9% across 66 listings. An individual outcome remains uncertain.
                </p>
              </details>
            )}
            <p>
              {ranking.fallback
                ? enabled
                  ? 'No usable score for the full list. Fewer views come first.'
                  : 'Model ranking off. Fewer views come first.'
                : 'A long wait means still unadopted after 100 days. This estimate only affects visibility.'}
            </p>
            <small>
              Ranking date {ranking.day} UTC · Seed {ranking.seed}
            </small>
            {installed && (
              <Score
                p={p}
                ranked={ranked}
                byViews={byViews}
                enabled={enabled}
                onChange={() => {
                  localStorage.setItem('pr:ranking', enabled ? 'views' : 'model')
                  enable(!enabled)
                }}
              />
            )}
            <a className="button primary" href={'/p/' + p.id}>
              Open project <ArrowRight />
            </a>
          </div>
          <form key={p.id} className="panel" onSubmit={post}>
            <label>
              Share an update about {p.name}
              <textarea
                name="text"
                placeholder="Write a fictional care update…"
                required
                maxLength={500}
              />
            </label>
            <button className="button" disabled={busy}>
              <Share2 /> Post update
            </button>
            {notice && (
              <p role="status" className="good">
                {notice}
              </p>
            )}
          </form>
        </div>
        <div className="stack">
          <RankAudit projects={projects} selected={p.id} enabled={enabled} predict={predict} />
          <Pair />
          <History key={p.id} p={p} refresh={() => refresh()} />
        </div>
      </div>
      {['edit', 'new'].includes(mode) && (
        <Editor
          p={mode === 'edit' ? p : undefined}
          close={() => open('')}
          done={(id) => {
            open('')
            setNotice('')
            void refresh(id)
          }}
        />
      )}
      {mode === 'reset' && (
        <Modal title="Reset your demo?" close={() => open('')} busy={busy}>
          <p>
            Delete your test projects, receipts, saved pets and relay links. The eight original examples
            will return. Other visitors’ own demos are unaffected.
          </p>
          <button className="button primary block" disabled={busy} onClick={reset}>
            Reset my demo
          </button>
        </Modal>
      )}
    </>
  )
}

export function Evidence() {
  const [stats, set] = useState<Metrics>()
  const [portability] = useState(checkPortability)
  const [error, err] = useState('')
  useEffect(() => {
    api
      .metrics()
      .then(set)
      .catch((e) => err(message(e)))
  }, [])
  return (
    <>
      <Back />
      <h1>Evidence & costs</h1>
      <small>Model report · 17 Dec 2026 · Session figures update on reload.</small>
      <p className="lead">What this demo measures, and what still needs testing.</p>
      <div className="twocol">
        <section className="stack">
          <div className="panel">
            <h3>
              <FlaskConical /> How pets are ranked
            </h3>
            <p>
              {installed
                ? 'Our local model estimates the chance a single pet was still waiting for adoption after 100 days. It uses species, age, sex and adult size. Coat color is just a filter.'
                : 'No trained model is installed. Pets with fewer views appear first. No probabilities are assigned.'}
            </p>
            <p>
              With the model connected, the candidate score combines long-wait probability (60%), low
              exposure (25%) and the remaining food budget (15%). Every fifth spot prioritizes low
              visibility. Only you choose who to support.
            </p>
            <p>Browser vs. Python · {portability.summary}</p>
            {installed && <ModelEvidence report={report} />}
            <p>
              Impact on actual giving · <b>Not measured yet.</b>
            </p>
            <a href="/demo" className="text">
              Try a two-project example <ArrowRight size={16} />
            </a>
          </div>
          <div className="panel">
            <h3>Relay activity</h3>
            <p>
              Current demo space only. Self-visits and friend previews are excluded from referral credit.
              Anonymous sessions are not verified people.
            </p>
            {stats ? (
              <div className="data">
                {[
                  ['1 · Unique visits', stats.visits],
                  ['2 · Started checkout', stats.started],
                  ['3 · Active donors', stats.donors],
                  [
                    'Visitor conversion',
                    stats.visits
                      ? ((stats.donors / stats.visits) * 100).toFixed(1) + '%'
                      : 'No visits yet',
                  ],
                  ['Active relay orders', stats.orders],
                  ['Gross paid to date', rm(stats.grossSen)],
                  ['Estimated fees', '− ' + rm(stats.feeSen)],
                  ['Net reversed', '− ' + rm(stats.reversedSen)],
                  ['Simulated relay net', rm(stats.netSen)],
                  ['Filtered link opens', stats.filtered],
                ].map(([label, value]) => (
                  <div className="line" key={label}>
                    <span>{label}</span>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
            ) : (
              error || 'Loading…'
            )}
            <p>
              Each step counts distinct sessions. A paid order needs a matching visit before checkout. A
              refund removes its net and the donor leaves the last step if no paid orders remain.
            </p>
            <details>
              <summary>How we limit abuse</summary>
              <p>
                Repeat opens on the same link and UTC day are filtered. Each session may reserve this pet
                up to six times in ten minutes, across links. New sessions can still evade these limits.
              </p>
            </details>
          </div>
        </section>
        <section className="stack">
          <div className="panel">
            <h3>What a gift covers</h3>
            <ol className="fund-route">
              <li>
                <b>Donor</b> · Choose a pet and check the fee.
              </li>
              <li>
                <b>Payment partner</b> · Deduct the fee and route the net directly to the verified
                shelter.
              </li>
              <li>
                <b>Shelter</b> · Reconcile the receipt and publish a food budget update.
              </li>
            </ol>
            <p>
              All recipients and payments are fictional. Each test payment assumes 3% + RM1 in fees. We
              track the net amount towards food. The full net is reversed for a test refund. No payout or
              actual refund occurs.
            </p>
            <p>
              This is a proposed route. Before launch, verify each beneficiary and its payout account,
              match settlements to receipts and investigate discrepancies. PawRelay would never hold
              donations.
            </p>
          </div>
          <div className="panel">
            <h3>Monthly scenarios</h3>
            <p>
              Illustrative estimates per 1,000 active visitors, one gift per donor. These are
              assumptions, not observed results.
            </p>
            <div className="data">
              {scenarios().map((s) => (
                <div className="line" key={s.pct}>
                  <span>
                    {s.pct}% × RM{s.giftSen / 100}
                  </span>
                  <b>{rm(s.netSen)} net</b>
                </div>
              ))}
            </div>
            <p>
              Using US$1 = RM4.50, the middle scenario leaves {rm(scenarios()[1].afterHostingSen)} after
              US$5 hosting, or {rm(scenarios()[1].netSen)} with free hosting. No paid inference API.
              Excludes labor, refunds and currency fees.
            </p>
            <small>
              <Check size={14} /> SQLite demo · 14-day hosting bill not measured yet.
            </small>
            <Usage />
          </div>
        </section>
      </div>
    </>
  )
}
