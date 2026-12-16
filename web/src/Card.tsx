import { useEffect, useRef, useState } from 'react'
import { Download, ImagePlus, Share2 } from 'lucide-react'
import type { Project } from '../../contracts/v1.ts'
import { photo } from './ui.tsx'
function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}
const green = '#18382d'
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}
function portrait(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  label: string,
  logo: HTMLImageElement | null,
) {
  c.save()
  circle(c, x, 328, 148, '#fffdf5')
  circle(c, x, 328, 139, x < 400 ? '#f6c976' : '#b7d4bf')
  c.clip()
  if (img) {
    const size = Math.min(img.naturalWidth, img.naturalHeight)
    c.drawImage(
      img,
      (img.naturalWidth - size) / 2,
      (img.naturalHeight - size) / 2,
      size,
      size,
      x - 139,
      189,
      278,
      278,
    )
  } else if (logo) c.drawImage(logo, x - 58, 270, 116, 116)
  c.restore()
  c.fillStyle = green
  c.font = '700 30px DM, sans-serif'
  c.fillText(label, x, 524, 296)
}
async function draw(canvas: HTMLCanvasElement, p: Project, src: string, stillCurrent: () => boolean) {
  const photoURL = photo(p)
  const [host, guest, paw] = await Promise.all([
    photoURL ? load(photoURL).catch(() => null) : null,
    src ? load(src) : null,
    load('/paw.svg').catch(() => null),
    document.fonts.ready,
  ])
  if (!stillCurrent()) return
  const c = canvas.getContext('2d')!
  c.textAlign = 'center'
  const wash = c.createLinearGradient(0, 0, 800, 800)
  wash.addColorStop(0, '#fff3ce')
  wash.addColorStop(1, '#ffda8d')
  c.fillStyle = wash
  c.fillRect(0, 0, 800, 800)
  c.fillStyle = green
  c.font = '800 32px DM, sans-serif'
  c.fillText('PawRelay', 422, 79)
  if (paw) c.drawImage(paw, 298, 44, 42, 42)
  c.font = '600 20px DM, sans-serif'
  c.fillText('ONE WEEK OF FOOD', 400, 126)
  portrait(c, host, 233, p.name, paw)
  portrait(c, guest, 567, guest ? 'My companion' : 'Your turn', paw)
  circle(c, 400, 332, 51, '#fffdf5')
  c.fillStyle = '#c94d2c'
  c.beginPath()
  c.moveTo(400, 359)
  c.bezierCurveTo(327, 298, 392, 299, 400, 320)
  c.bezierCurveTo(408, 299, 473, 298, 400, 359)
  c.fill()
  c.fillStyle = green
  c.font = '600 58px Fraunces, Georgia'
  c.fillText(p.status === 'funded' ? 'See how it went.' : 'Help fill the bowl.', 400, 624, 718)
  c.font = '500 26px DM, sans-serif'
  c.fillText('Open the relay link for the latest update.', 400, 686, 732)
  c.fillStyle = green
  c.fillRect(0, 736, 800, 64)
  c.fillStyle = 'white'
  c.font = '600 22px DM, sans-serif'
  c.fillText('Demo only — no real money moves.', 400, 777)
}
export function RelayCard({ p, url }: { p: Project; url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [src, change] = useState('')
  const [error, err] = useState('')
  const [ready, set] = useState(false)
  useEffect(() => {
    let live = true
    const node = canvas.current!
    set(false)
    draw(node, p, src, () => live)
      .then(() => {
        if (live) set(true)
      })
      .catch(() => {
        if (!live) return
        err('Unable to read that photo. You can share the link or use the paw print.')
        if (src) change('')
      })
    return () => {
      live = false
    }
  }, [p.id, p.status, p.pet.species, p.name, src])
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src)
    },
    [src],
  )
  function imageBlob() {
    return new Promise<Blob>((resolve, reject) =>
      canvas.current!.toBlob((b) => (b ? resolve(b) : reject(Error())), 'image/png'),
    )
  }
  async function send(native: boolean) {
    if (!ready) return
    try {
      const file = new File([await imageBlob()], 'pawrelay.png', { type: 'image/png' })
      if (native) {
        const post = {
          title: 'PawRelay',
          text: 'Join ' + p.name + '’s food relay. Demo only — no real money moves.',
          url,
        }
        await navigator.share(
          navigator.canShare?.({ files: [file], ...post }) ? { ...post, files: [file] } : post,
        )
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        err('Sharing is unavailable. Copy the relay link above.')
    }
  }
  return (
    <details className="card-maker" open>
      <summary>Make a free relay card</summary>
      <p>
        Pair {p.name} with your pet or keep the paw print. Photos stay on this device. Send the link with
        your card.
      </p>
      <canvas ref={canvas} width={800} height={800} aria-label={'A food relay for ' + p.name} />
      <div className="actions">
        <label className="file-picker">
          <ImagePlus size={17} />
          {src ? 'Replace photo' : 'Add pet photo'}
          <input
            aria-label="Add pet photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              if (
                !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
                file.size > 8 * 1024 * 1024
              ) {
                change('')
                err('Choose a JPG, PNG or WebP up to 8 MB. The paw print is available.')
                return
              }
              err('')
              change(URL.createObjectURL(file))
            }}
          />
        </label>
        {src && (
          <button className="text" onClick={() => change('')}>
            Remove photo
          </button>
        )}
      </div>
      <div className="actions">
        <button className="button primary" disabled={!ready} onClick={() => send(false)}>
          <Download size={17} />
          Save PNG
        </button>
        {typeof navigator.share === 'function' && (
          <button className="button" disabled={!ready} onClick={() => send(true)}>
            <Share2 size={18} /> Share
          </button>
        )}
      </div>
      {error && <p role="status">{error}</p>}
    </details>
  )
}
