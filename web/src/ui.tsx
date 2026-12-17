import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  Cat,
  Dog,
  X,
  Heart,
  ArrowLeft,
  ChevronDown,
  Check,
  Copy as CopyIcon,
  FlaskConical,
} from 'lucide-react'
import type { Project } from '../../contracts/v1.ts'
import { rm } from './api.ts'
import { seeds } from '../../api/seed.ts'
export const photo = (p: Project) =>
  seeds.some((s) => s.id === p.id && s.pet.species === p.pet.species) ? '/pets/' + p.id + '.jpg' : null
export function Portrait({ p }: { p: Project }) {
  const src = photo(p)
  const [broken, setBroken] = useState(false)
  const Kind = p.pet.species === 'cat' ? Cat : Dog
  return src && !broken ? (
    <img src={src} alt={p.name} onError={() => setBroken(true)} />
  ) : (
    <div className="placeholder">
      <Kind size={72} strokeWidth={1.4} />
      <b>{p.name}</b>
    </div>
  )
}
export function age(m: number) {
  if (m < 12) return m + ' mo'
  return Math.floor(m / 12) + ' yr' + (m % 12 ? ' ' + (m % 12) + ' mo' : '')
}
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1).replaceAll('_', ' ')
export function Meter({ p }: { p: Project }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label="Food budget covered"
      aria-valuemin={0}
      aria-valuemax={p.targetNetSen}
      aria-valuenow={p.netSen}
      aria-valuetext={rm(p.netSen) + ' of ' + rm(p.targetNetSen)}
    >
      <div style={{ width: (100 * p.netSen) / p.targetNetSen + '%' }} />
      <div className="held" style={{ width: (100 * p.reservedNetSen) / p.targetNetSen + '%' }} />
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
  busy = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close()
      }}
    >
      <section className="modal">
        <div className="line">
          <h2>{title}</h2>
          <button className="round" disabled={busy} onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
export function Back() {
  return (
    <a className="back" href="/">
      <ArrowLeft size={17} /> All pets
    </a>
  )
}
export function Select({
  value,
  set,
  items,
  label,
  first,
}: {
  value: string
  set: (v: string) => void
  items: readonly string[]
  label: string
  first?: string
}) {
  return (
    <span className="select">
      <select aria-label={label} onChange={(e) => set(e.target.value)} value={value}>
        {first && <option value="">{first}</option>}
        {items.map((c) => (
          <option key={c} value={c}>
            {cap(c)}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </span>
  )
}
export function Save({ p, saved, toggle }: { p: Project; saved: boolean; toggle: () => void }) {
  return (
    <button
      className={'save round' + (saved ? ' marked' : '')}
      aria-label={(saved ? 'Unsave ' : 'Save ') + p.name}
      aria-pressed={saved}
      onClick={toggle}
    >
      <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function DemoFlag() {
  return (
    <small className="flag">
      <FlaskConical size={14} /> Demo only — no real money moves.
    </small>
  )
}
export function Copy({ url, input }: { url: string; input: React.RefObject<HTMLInputElement | null> }) {
  const [state, set] = useState('')
  return (
    <>
      <button
        className="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            set('done')
          } catch {
            const field = input.current
            if (!field) return
            field.focus()
            field.select()
            set(field.selectionStart === 0 && field.selectionEnd === url.length ? 'selected' : 'manual')
          }
        }}
      >
        {state === 'done' ? <Check /> : <CopyIcon />}
        {state === 'done' ? 'Copied' : 'Copy link'}
      </button>
      {state === 'manual' && <small role="status">Select the full link and copy it manually.</small>}
      {state === 'selected' && <small role="status">Link selected. Use your device’s Copy command.</small>}
    </>
  )
}
