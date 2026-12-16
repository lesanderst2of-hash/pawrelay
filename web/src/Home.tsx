import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Cat, Dog, Heart, Info, PawPrint, Utensils } from 'lucide-react'
import { colors, type Project } from '../../contracts/v1.ts'
import { api, rm } from './api.ts'
import { Portrait, Meter, age, cap, Select, Save } from './ui.tsx'
import { why } from './reason.ts'
import { rank } from './ranking.ts'
import { listPredict, installed, useModel } from './model.ts'

export function Hero() {
  return (
    <section className="hero">
      <div className="hero-art">
        <img
          src="/welcome.jpg"
          fetchPriority="high"
          alt="A ginger kitten and a golden puppy leaning over a sunny ledge"
        />
        <svg className="rays" viewBox="0 0 70 65" aria-hidden="true">
          <path d="M5 40Q19 38 33 45M18 9Q35 14 44 28M52 4L57 19" />
        </svg>
        <svg className="sketch" viewBox="0 0 78 73" aria-hidden="true">
          <path d="M33 63C-12 11 24 -9 37 21C52 -12 96 10 33 63Z" />
        </svg>
      </div>
      <div className="intro">
        <h1>
          Small gifts.
          <br />
          <em>Full bowls.</em>
        </h1>
        <p>
          Help feed a shelter pet for a week.
          <br />
          Pass the rest on to a friend.
        </p>
        <a className="button primary" href="#pets">
          Find a pet like yours <ArrowRight />
        </a>
      </div>
    </section>
  )
}
type CardProps = { p: Project; saved: boolean; toggle: () => void; reason: string }
function PetCard({ p, saved, toggle, reason }: CardProps) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return
    let timer: number
    let visible = false,
      sent = false
    const check = () => {
      clearTimeout(timer)
      if (!sent && visible && !document.hidden)
        timer = window.setTimeout(() => {
          if (document.hidden) return
          sent = true
          api.track('impression', p.id)
          observer.disconnect()
        }, 1000)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1].intersectionRatio >= 0.5
        check()
      },
      { threshold: 0.5 },
    )
    document.addEventListener('visibilitychange', check)
    observer.observe(ref.current)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', check)
    }
  }, [p.id])
  return (
    <article className="petcard" ref={ref}>
      <a href={'/p/' + p.id} aria-label={'Meet ' + p.name}>
        <div className="photo">
          <Portrait p={p} />
        </div>
        <div className="cardbody">
          <div className="line">
            <h3>{p.name}</h3>
            <span className="meta">
              {age(p.pet.ageMonths)} · {cap(p.pet.sex)}
            </span>
          </div>
          <small className="food">
            <Utensils size={14} /> One week of food
          </small>
          <Meter p={p} />
          <div className="line">
            <span className="left">
              {p.status === 'funded' ? 'Funded' : rm(p.remainingNetSen) + ' to go'}
            </span>
            <span className="meta">{Math.floor((100 * p.netSen) / p.targetNetSen)}%</span>
          </div>
          <div className="line reason">
            {reason}
            <ArrowUpRight size={16} />
          </div>
        </div>
      </a>
      <Save p={p} saved={saved} toggle={toggle} />
    </article>
  )
}
export function Home({
  projects,
  saved,
  toggle,
  onlySaved,
}: {
  projects: Project[]
  saved: string[]
  toggle: (id: string) => void
  onlySaved: boolean
}) {
  const [species, choose] = useState('')
  const [color, coat] = useState('')
  const visible = projects.filter((p) => !onlySaved || saved.includes(p.id))
  const { items, fallback } = rank(visible, listPredict, { species, color })
  const funded = onlySaved
    ? visible.filter((p) => p.status === 'funded' && (!species || species === p.pet.species))
    : []
  const clear = () => {
    choose('')
    coat('')
  }
  const empty = !items.length && !funded.length
  return (
    <>
      {!onlySaved && <Hero />}
      <section id="pets" className="catalog">
        <div className="catalogbar">
          <div>
            <h2>{onlySaved ? 'Saved pets' : 'Meet the pets'}</h2>
            {!empty && (
              <a href="/evidence" className="rank-note">
                {fallback
                  ? installed && !useModel()
                    ? 'Fewer views first · Model off'
                    : 'Fewer views first · Model offline'
                  : 'How we choose who appears first'}{' '}
                <Info size={14} />
              </a>
            )}
          </div>
          <div className="filters">
            {(
              [
                ['', 'All pets', PawPrint],
                ['cat', 'Cats', Cat],
                ['dog', 'Dogs', Dog],
              ] as const
            ).map(([v, label, Icon]) => (
              <button
                key={v}
                aria-pressed={species === v}
                className={species === v ? 'on' : ''}
                onClick={() => choose(v)}
              >
                <Icon />
                {label}
              </button>
            ))}
            <Select first="Coat color" label="Coat color" value={color} items={colors} set={coat} />
          </div>
        </div>
        {color && !!items.length && (
          <p className="filter-note">
            {items.some((x) => x.matched)
              ? cap(color) + ' coats first. Other coats follow.'
              : 'No exact coat matches. Showing other colors.'}{' '}
            <button className="text" onClick={() => coat('')}>
              Clear color
            </button>
          </p>
        )}
        {empty ? (
          <div className="empty">
            <Heart />
            <h3>{onlySaved && !saved.length ? 'No saved pets yet' : 'No open matches'}</h3>
            {onlySaved && !saved.length ? (
              <>
                <p>Tap a heart to keep a pet here.</p>
                <a className="button" href="/">
                  Discover pets
                </a>
              </>
            ) : (
              <button className="button" onClick={clear}>
                Show all pets
              </button>
            )}
          </div>
        ) : (
          <div className="cards">
            {items.map((r) => (
              <PetCard
                key={r.p.id}
                p={r.p}
                saved={saved.includes(r.p.id)}
                toggle={() => toggle(r.p.id)}
                reason={why(r, fallback)}
              />
            ))}
            {funded.map((p) => (
              <PetCard key={p.id} p={p} saved={true} toggle={() => toggle(p.id)} reason="Read updates" />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
