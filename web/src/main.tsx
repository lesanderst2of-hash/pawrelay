import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Heart, Menu, SlidersHorizontal, X, ArrowRight } from 'lucide-react'
import type { Demo } from '../../contracts/v1.ts'
import { api, message } from './api.ts'
import { DemoFlag, Modal } from './ui.tsx'
import { Home } from './Home.tsx'
import { Detail } from './Detail.tsx'
import { Studio, Evidence } from './Studio.tsx'
import './style.css'

const path = location.pathname
const link = path.match(/^\/(p|r)\/([\w-]+)$/)
const isRelay = link?.[1] === 'r'
function Brand() {
  if (isRelay)
    return (
      <span className="brand">
        <img src="/paw.svg" alt="" />
        PawRelay
      </span>
    )
  return (
    <a className="brand" href="/">
      <img src="/paw.svg" alt="" />
      PawRelay
    </a>
  )
}
function App() {
  const [menu, toggleMenu] = useState(false)
  const [guide, explain] = useState(false)
  const [demo, set] = useState<Demo>()
  const [err, fail] = useState('')
  const [saved, mark] = useState<string[]>(() => JSON.parse(localStorage.getItem('pr:saved') || '[]'))
  const toggle = (id: string) => {
    const next = saved.includes(id) ? saved.filter((v) => v !== id) : [...saved, id]
    localStorage.setItem('pr:saved', JSON.stringify(next))
    mark(next)
  }
  const how = () => {
    toggleMenu(false)
    explain(true)
  }
  useEffect(() => {
    if (!isRelay)
      api
        .demo()
        .then(set)
        .catch((e) => fail(message(e)))
    const refetch = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload()
    }
    window.addEventListener('pageshow', refetch)
    return () => window.removeEventListener('pageshow', refetch)
  }, [])
  return (
    <>
      <div className="ribbon">
        <DemoFlag />
      </div>
      <header>
        <div className="wrap head">
          <Brand />
          {isRelay ? (
            <small>Shared food budget</small>
          ) : (
            <>
              <nav className={menu ? 'shown' : ''} aria-label="Main" id="nav">
                <a aria-current={path === '/' ? 'page' : undefined} href="/">
                  Discover
                </a>
                <button onClick={how}>How it works</button>
                <a aria-current={path === '/evidence' ? 'page' : undefined} href="/evidence">
                  Evidence & costs
                </a>
              </nav>
              <div className="tools">
                <a href="/saved" className="favorites" aria-label={'Saved pets, ' + saved.length}>
                  <Heart size={22} fill={path === '/saved' ? 'currentColor' : 'none'} />
                  {saved.length > 0 && <small>{saved.length}</small>}
                </a>
                <a className="studio-button" href="/demo">
                  <SlidersHorizontal size={17} />
                  Demo studio
                </a>
                <button
                  className="hamburger"
                  aria-label="Menu"
                  aria-expanded={menu}
                  aria-controls="nav"
                  onClick={() => toggleMenu(!menu)}
                >
                  {menu ? <X /> : <Menu />}
                </button>
              </div>
            </>
          )}
        </div>
      </header>
      <main className="wrap">
        {err ? (
          <section className="empty">
            <h2>Can’t load your demo</h2>
            <p>{err}</p>
            <button className="button" onClick={() => location.reload()}>
              Retry
            </button>
          </section>
        ) : !demo && !isRelay ? (
          <p className="empty">Opening your demo…</p>
        ) : link ? (
          <Detail
            id={isRelay ? '' : link[2]}
            share={isRelay ? link[2] : undefined}
            saved={saved}
            toggle={toggle}
          />
        ) : path === '/demo' ? (
          <Studio demo={demo!} />
        ) : path === '/evidence' ? (
          <Evidence />
        ) : ['/', '/saved'].includes(path) ? (
          <Home projects={demo!.projects} saved={saved} toggle={toggle} onlySaved={path === '/saved'} />
        ) : (
          <section className="empty">
            <h2>Page not found</h2>
            <a className="button" href="/">
              Discover pets
            </a>
          </section>
        )}
      </main>
      <footer className="wrap">
        <Brand />
        <small>Fictional projects for AI Fur Good · No real donations</small>
        {!isRelay && <button onClick={how}>How it works</button>}
      </footer>
      {guide && (
        <Modal title="How the relay works" close={() => explain(false)}>
          <ol className="guide">
            <li>
              <b>Find a pet</b>
              <p>Browse everyone or choose a species and coat color. The food budgets are fictional.</p>
            </li>
            <li>
              <b>Cover part of a week</b>
              <p>
                Check the fee and the exact amount left for food. Run a test payment without entering any
                card details.
              </p>
            </li>
            <li>
              <b>Pass it on</b>
              <p>
                Copy the project link. A friend can pick up the rest and return for updates.{' '}
                {['localhost', '127.0.0.1'].includes(location.hostname) &&
                  'For this local demo, use another browser on the same Mac.'}
              </p>
            </li>
          </ol>
          <a className="button primary block" href="/#pets" onClick={() => explain(false)}>
            Meet the pets <ArrowRight />
          </a>
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
