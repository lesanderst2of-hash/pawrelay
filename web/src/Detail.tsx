import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  HandHeart,
  Link2,
  RefreshCw,
  Repeat2,
  Share2,
  ShieldCheck,
  Utensils,
} from 'lucide-react'
import type { Order, Project, Snapshot, Checkout } from '../../contracts/v1.ts'
import { fee, net } from '../../contracts/money.ts'
import { api, HttpError, message, preview, rm } from './api.ts'
import { age, Back, cap, Copy, DemoFlag, Meter, Modal, Portrait, Save } from './ui.tsx'

import { RelayCard } from './Card.tsx'
const localOnly = ['127.0.0.1', 'localhost'].includes(location.hostname)
function Breakdown({ gross }: { gross: number }) {
  return (
    <div className="breakdown">
      <div className="line">
        <span>Simulated payment</span>
        <b>{rm(gross)}</b>
      </div>
      <div className="line">
        <span>Estimated fee (3% + RM1)</span>
        <span>− {rm(fee(gross))}</span>
      </div>
      <div className="line">
        <b>Net for food</b>
        <strong>{rm(net(gross))}</strong>
      </div>
    </div>
  )
}
export function History({
  p,
  refresh,
  onRefund,
}: {
  p: Project
  refresh: () => void
  onRefund?: (o: Order) => void
}) {
  const [orders, list] = useState<Order[]>([])
  const [confirm, ask] = useState<Order>()
  const [busy, lock] = useState(false)
  const [error, err] = useState('')
  const [notice, show] = useState('')
  useEffect(() => {
    let live = true
    api
      .orders(p.id)
      .then((r) => {
        if (live) {
          list(r.orders)
          err('')
        }
      })
      .catch((e) => {
        if (live) err(message(e))
      })
    return () => {
      live = false
    }
  }, [p.revision, p.id])
  async function refund() {
    if (!confirm || busy) return
    lock(true)
    try {
      const { order } = await api.refund(confirm.id)
      show('Refund recorded. The net balance was reduced by ' + rm(order.netSen) + '.')
      onRefund?.(order)
      refresh()
    } catch (e) {
      err(message(e))
    } finally {
      lock(false)
      ask(undefined)
    }
  }
  const relays = orders.filter((o) => o.shareCode && o.status === 'paid')
  return (
    <section className="panel history">
      <div className="line">
        <h3>Project activity</h3>
        <button className="round" onClick={refresh} aria-label="Refresh ledger">
          <RefreshCw size={17} />
        </button>
      </div>
      <p role="status">
        <b>
          {relays.length} relay payment{relays.length === 1 ? '' : 's'} ·{' '}
          {rm(relays.reduce((sum, o) => sum + o.netSen, 0))} net
        </b>
      </p>
      <p className="muted">
        All paid orders with a link, including previews and self-opens. See Evidence for filtered
        referrals.
      </p>
      <details className="creator-tools">
        <summary>Test ledger &amp; refunds</summary>
        <p className="muted">Creator view · All amounts are simulated.</p>
        {error && <p role="alert">{error}</p>}
        {notice && (
          <p role="status" className="good">
            {notice}
          </p>
        )}
        {!orders.length && <p>No orders yet.</p>}
        {orders.map((o) => (
          <div className="order" key={o.id}>
            <div>
              <b>
                #{o.id.slice(-7)} {o.shareCode ? ' · Relay' : ''}
              </b>
              <small>{cap(o.status)}</small>
            </div>
            <div>
              <b>{rm(o.grossSen)}</b>
              <small>
                {o.status === 'refunded' ? 'Reversed ' : 'Net '}
                {rm(o.netSen)}
              </small>
            </div>
            {o.status === 'paid' ? (
              <button className="text" disabled={busy} onClick={() => ask(o)}>
                Refund
              </button>
            ) : (
              <span />
            )}
          </div>
        ))}
      </details>
      {confirm && (
        <Modal title="Simulate refund?" busy={busy} close={() => ask(undefined)}>
          <p>
            Reverse order #{confirm.id.slice(-7)} for {rm(confirm.grossSen)}. The food budget will reopen
            by {rm(confirm.netSen)}.
          </p>
          <button className="button primary block" disabled={busy} onClick={refund}>
            Confirm test refund
          </button>
        </Modal>
      )}
    </section>
  )
}

export function Detail({
  id,
  share,
  saved,
  toggle,
}: {
  id: string
  share?: string
  saved: string[]
  toggle: (id: string) => void
}) {
  const [snap, set] = useState<Snapshot>()
  const [fatal, fail] = useState('')
  const [order, record] = useState<Order>()
  const [relay, pass] = useState('')
  const linkField = useRef<HTMLInputElement>(null)
  const shareTrigger = useRef<HTMLButtonElement | null>(null)
  const [kind, pick] = useState<'5' | '10' | 'rest' | undefined>()
  const opening = useRef<Promise<unknown> | undefined>(undefined)
  const [busy, pending] = useState(false)
  const [error, err] = useState('')
  const [info, tell] = useState('')
  const [recovered, markRecovered] = useState(false)
  const target = useRef<HTMLDivElement>(null)
  const lock = useRef(false)
  const generation = useRef(0)
  const lastQuote = useRef<number | undefined>(undefined)
  const [changed, warn] = useState(false)
  const storeKey = 'pr:last:' + (preview() ? 'preview/' : '') + (share || id)
  function remember(o?: Order) {
    if (o) sessionStorage.setItem(storeKey, o.id)
    else sessionStorage.removeItem(storeKey)
    record(o)
  }
  const reload = useCallback(async () => {
    const request = ++generation.current
    try {
      const next = await api.snapshot(id, share)
      const oid = sessionStorage.getItem(storeKey)
      let receipt = next.pendingOrder
      if (!receipt && oid) {
        try {
          const saved = (await api.order(oid)).order
          if (saved.projectId === next.project.id && saved.shareCode === (share ?? null)) receipt = saved
        } catch (e) {
          if (!(e instanceof HttpError) || !['NOT_FOUND', 'FORBIDDEN'].includes(e.code)) throw e
          if (request === generation.current) sessionStorage.removeItem(storeKey)
        }
      }
      if (request !== generation.current) return
      if (next.pendingOrder && next.pendingOrder.id !== oid) {
        sessionStorage.setItem(storeKey, next.pendingOrder.id)
        markRecovered(true)
        warn(false)
      }
      if (
        !receipt &&
        lastQuote.current !== undefined &&
        lastQuote.current !== next.project.availableNetSen
      )
        warn(true)
      lastQuote.current = next.project.availableNetSen
      if (!next.pendingOrder) markRecovered(false)
      set(next)
      record(receipt)
      fail('')
      return { ...next, receipt }
    } catch (e) {
      if (request === generation.current) fail(message(e))
    }
  }, [id, share, storeKey])
  useEffect(() => {
    void reload().then((s) => {
      if (s) opening.current = api.track(share ? 'relay_open' : 'detail_view', s.project.id, share)
    })
    const sync = () => {
      if (!document.hidden && !lock.current) void reload()
    }
    const timer = setInterval(sync, 12000)
    window.addEventListener('focus', sync)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', sync)
    }
  }, [reload, share])
  const p = snap?.project
  if (fatal)
    return (
      <div className="empty">
        <h2>Unable to open this project</h2>
        <p>{fatal}</p>
        <button className="button" onClick={reload}>
          Try again
        </button>{' '}
        {share ? (
          <p>
            Ask the sender for a new link, or <a href="/">start a separate demo</a>.
          </p>
        ) : (
          <Back />
        )}
      </div>
    )
  if (!p || !snap) return <p className="empty">Opening the latest balance…</p>
  const options = [
    { id: '5', label: 'RM5', value: 500 },
    { id: '10', label: 'RM10', value: 1000 },
    { id: 'rest', label: p.reservedNetSen ? 'Cover available amount' : 'Cover the rest', value: p.fillGrossSen },
  ] as const
  const allowed = (v: number | null) => v !== null && net(v) <= p.availableNetSen
  const initial = share && p.fillGrossSen != null && p.fillGrossSen <= 1100 ? 'rest' : '10'
  const selected = options.find((o) => o.id === (kind ?? initial) && allowed(o.value)) ?? options[2]
  const gross = selected.value
  const active = order?.status === 'pending'
  const closed = p.status === 'funded'
  const noRoom = !p.availableNetSen
  const afterGift = gross === null ? 0 : p.availableNetSen - net(gross)
  const quoteHint = afterGift > 0
    ? rm(afterGift) + ' would still be available to cover.'
    : p.reservedNetSen
      ? rm(p.reservedNetSen) + ' would still be pending in another checkout.'
      : 'This would complete the weekly food budget.'
  function scrollToReceipt() {
    requestAnimationFrame(() => {
      target.current?.focus({ preventScroll: true })
      target.current?.scrollIntoView({ block: 'nearest' })
    })
  }
  function apply(c: Checkout) {
    lastQuote.current = c.project.availableNetSen
    warn(false)
    markRecovered(false)
    remember(c.order)
    set((old) => (old ? { ...old, project: c.project } : old))
    scrollToReceipt()
  }
  async function run(work: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    generation.current++
    pending(true)
    err('')
    tell('')
    try {
      await work()
    } catch (e) {
      const restored = await reload()
      if (order?.status === 'pending' && restored?.receipt?.id === order.id &&
          restored.receipt.status !== 'pending') {
        tell('Receipt recovered. The latest status is shown above.')
        scrollToReceipt()
      } else if (restored?.pendingOrder && !order) {
        scrollToReceipt()
      } else {
        err(message(e) + ' Check the current balance before continuing.')
      }
    } finally {
      pending(false)
      lock.current = false
    }
  }
  function send(outcome: 'paid' | 'failed') {
    if (!order) return
    void run(async () => {
      const result = await api.simulate(order.id, outcome)
      apply(result)
      if (order.status === 'paid') tell('Confirmation replayed. No duplicate payment was added.')
    })
  }
  async function shareLink(e: React.MouseEvent<HTMLButtonElement>) {
    shareTrigger.current = e.currentTarget
    await run(async () => {
      const url = share ? location.origin + '/r/' + share : (await api.relay(p!.id)).url
      api.track('share_click', p!.id, share)
      pass(url)
    })
  }
  const status = order?.status
  return (
    <>
      <div className="line">
        {share ? <strong>{noRoom ? 'Relay update' : 'Continue this relay'}</strong> : <Back />}
        {preview() && <span className="badge">Friend preview · Separate session</span>}
      </div>
      <section className="detail">
        <div className="portrait">
          <Portrait p={p} />
          {!share && <Save p={p} saved={saved.includes(p.id)} toggle={() => toggle(p.id)} />}
        </div>
        <div className="detailcopy">
          <div className="eyebrow">
            <Utensils size={16} /> One week of food
          </div>
          <h1>{p.name}</h1>
          <div className="traits">
            {age(p.pet.ageMonths)} · {cap(p.pet.sex)} · {cap(p.pet.primaryColor)} {p.pet.species}
          </div>
          <p className="recipient">
            <ShieldCheck size={17} /> {p.beneficiary}
          </p>
          <p className="muted">{p.budgetNote}</p>
          <details className="fund-info">
            <summary>Where would my gift go?</summary>
            <p>
              A payment partner would send the net amount directly to {p.beneficiary} for food. The
              shelter would confirm receipt and post an update here. This simulation makes no transfer.
            </p>
          </details>
          <div className="goal">
            <div className="line">
              <strong role="status">{closed ? 'Fully funded' : rm(p.remainingNetSen) + ' still needed'}</strong>
              <button className="text" onClick={reload} aria-label="Refresh balance">
                <RefreshCw size={15} />
              </button>
            </div>
            <Meter p={p} />
            <div className="line">
              <span>{rm(p.netSen)} net raised</span>
              <span>{rm(p.targetNetSen)} goal</span>
            </div>
            {p.reservedNetSen > 0 && (
              <small>
                {rm(p.reservedNetSen)} reserved · {rm(p.availableNetSen)} available to cover
              </small>
            )}
          </div>
          <div ref={target} tabIndex={-1} className="paybox">
            {order && !active ? (
              <div className="receipt">
                <h3>
                  {status === 'paid' ? <CheckCircle2 /> : <Clock3 />}
                  {status === 'paid'
                    ? 'Payment simulated'
                    : status === 'refunded'
                      ? 'Payment refunded'
                      : 'Payment ' + status}
                </h3>
                <small>Test receipt #{order.id.slice(-7)} · No real settlement</small>
                {status === 'paid' ? (
                  <>
                    <Breakdown gross={order.grossSen} />
                    <button disabled={busy} className="button primary block" onClick={shareLink}>
                      <Share2 />
                      {noRoom ? 'Share an update' : 'Pass the relay'}
                    </button>
                    <p className="muted" role="status">
                      {closed ? 'Food budget complete. Share the update with your friends.'
                        : noRoom ? 'The remaining ' + rm(p.remainingNetSen) + ' is reserved, pending confirmation.'
                          : 'Send the link with a free two-pet card. A photo is optional.'}
                    </p>
                    {!share && (
                      <details className="creator-tools">
                        <summary>Test payment tools</summary>
                        <button className="text" disabled={busy} onClick={() => send('paid')}>
                          <Repeat2 size={15} /> Replay confirmation
                        </button>
                      </details>
                    )}
                  </>
                ) : (
                  <p className="muted">
                    {status === 'refunded'
                      ? rm(order.netSen) + ' net reversed.'
                      : 'No funds added. Your reservation has been released.'}
                  </p>
                )}
                <button
                  className="text"
                  disabled={busy}
                  onClick={() => {
                    remember()
                    err('')
                    tell('')
                  }}
                >
                  {closed ? 'Back to project' : status === 'paid' ? 'New donation' : 'Try again'}
                </button>
              </div>
            ) : active && order ? (
              <div className="receipt">
                <h3>
                  <Clock3 /> Confirm your test payment
                </h3>
                {recovered && <p role="status">Reservation restored. Review the amount before confirming.</p>}
                <small>
                  Reserved until {new Date(order.expiresAt).toLocaleTimeString()} · Local time
                </small>
                <Breakdown gross={order.grossSen} />
                <button disabled={busy} className="button primary block" onClick={() => send('paid')}>
                  Simulate payment · {rm(order.grossSen)} <ArrowRight />
                </button>
                <button disabled={busy} className="text" onClick={() => send('failed')}>
                  Cancel & simulate failure
                </button>
              </div>
            ) : noRoom ? (
              <div className="receipt">
                <h3>{closed ? 'This bowl is full!' : 'The rest is reserved'}</h3>
                <p>
                  {closed
                    ? 'Thank you for helping. Check back for news below.'
                    : 'Another checkout is in progress. Refresh in a moment.'}
                </p>
                {closed && (
                  <button className="button" onClick={shareLink}>
                    <Share2 /> Share an update
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="amounts">
                  {options.map((o) => (
                    <button
                      key={o.id}
                      disabled={busy || !allowed(o.value)}
                      onClick={() => {
                        pick(o.id)
                        err('')
                      }}
                      aria-pressed={selected.id === o.id}
                    >
                      {o.label}
                      {o.id === 'rest' && gross !== null && <small>{rm(p.fillGrossSen!)}</small>}
                    </button>
                  ))}
                </div>
                {gross !== null && (
                  <>
                    <Breakdown gross={gross} />
                    <p className="quote-hint" role="status">{quoteHint}</p>
                    {changed ? (
                      <>
                        <p role="status">
                          The remaining amount changed. Review the new total before continuing.
                        </p>
                        <button className="button block" onClick={() => warn(false)}>
                          Use updated quote · {rm(gross)}
                        </button>
                      </>
                    ) : (
                      <button
                        disabled={busy}
                        className="button primary block"
                        onClick={() =>
                          run(async () => {
                            if (share) await opening.current
                            apply(await api.hold(p, gross, share))
                          })
                        }
                      >
                        Continue with {rm(gross)} <ArrowRight />
                      </button>
                    )}
                  </>
                )}
                <button className="text" disabled={busy} onClick={shareLink}>
                  <Link2 size={16} /> Share this project
                </button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            {info && (
              <p role="status" className="good">
                {info}
              </p>
            )}
            <DemoFlag />
          </div>
        </div>
      </section>
      <section className="twocol more">
        <div className="panel">
          <h3>Updates from {p.beneficiary}</h3>
          {!snap.updates.length && <p className="muted">No updates yet.</p>}
          {snap.updates.map((u) => (
            <div key={u.id} className="update">
              <small>{new Date(u.createdAt).toLocaleDateString('en-GB')}</small>
              <p>{u.text}</p>
            </div>
          ))}
          {!share && (
            <a href={'/demo?pet=' + p.id} className="text">
              Manage in Demo studio <ChevronRight size={16} />
            </a>
          )}
        </div>
        {!share ? (
          <History
            p={p}
            refresh={reload}
            onRefund={(o) => {
              if (order?.id === o.id) remember(o)
            }}
          />
        ) : (
          <div className="panel">
            <h3>
              <HandHeart /> A shared food budget
            </h3>
            <p>
              Each test payment supports one pet. Open this link again to check the current balance or
              see new updates.
            </p>
          </div>
        )}
      </section>
      {relay && (
        <Modal
          title={noRoom ? 'Share an update' : 'Pass the relay'}
          close={() => {
            pass('')
            requestAnimationFrame(() => shareTrigger.current?.focus())
          }}
        >
          <p>
            {closed ? p.name + '’s weekly food budget is fully funded. Send this link to share the latest update.'
              : noRoom ? 'The remaining amount is reserved. Follow this link for the latest balance.'
                : 'Share ' + p.name + '’s food budget. Friends can follow updates and help cover the available amount.'}
          </p>
          <input ref={linkField} aria-label="Relay link" readOnly value={relay} onFocus={(e) => e.target.select()} />
          <div className="actions">
            <Copy url={relay} input={linkField} />
            {!share && (
              <a className="text" href={relay + '?preview=friend'} target="_blank" rel="noopener">
                Try as a friend <ArrowRight size={16} />
              </a>
            )}
          </div>
          {localOnly && <small>Local demo · Open in a second browser on this computer.</small>}
          <RelayCard p={p} url={relay} />
        </Modal>
      )}
    </>
  )
}
