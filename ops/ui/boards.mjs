// Render 15 illustrated shot boards from measured local fixtures. No staged browser images.
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const dir = process.argv[2] || 'local-run/frames'
mkdirSync(dir, { recursive: true })
const trace = read('submission/demo-trace.json'),
  report = read('ml/report/final.json').holdout
const script = read('submission/narration.json')
const rm = (s) => 'RM' + (s / 100).toFixed(2),
  pct = (n) => (n * 100).toFixed(1) + '%'
const slate = [
  ['A week of food.', 'One relay.', 'Small gifts. Full bowls.', 'welcome'],
  [
    'Meet Fig.',
    'One month old.',
    'A new cat profile · RM70 net goal',
    'data',
    [
      ['Long-wait estimate', pct(trace.before.risk)],
      ['Model + guard', '#' + trace.before.position],
      ['Fewest views', '#' + trace.before.byViews],
    ],
  ],
  [
    'Change one thing.',
    'Age to 42 months.',
    'Same pet, audience and food budget.',
    'data',
    [
      ['Model output', pct(trace.before.risk) + ' → ' + pct(trace.after.risk)],
      ['Model + guard', '#' + trace.before.position + ' → #' + trace.after.position],
      ['Fewest views', '#1 → #1'],
    ],
  ],
  [
    'Why this',
    'position?',
    'Every fifth place goes to a less-seen pet.',
    'data',
    [
      ['Long-wait estimate', '60%'],
      ['Low exposure', '25%'],
      ['Food still needed', '15%'],
    ],
  ],
  ['Milo needs', 'one more week.', 'Six fictional gifts · RM52.20 of RM70', 'milo'],
  [
    'Start with',
    'a small gift.',
    'RM60.90 now available for food.',
    'data',
    [
      ['Test payment', rm(trace.a.gross)],
      ['Estimated fee', rm(trace.a.fee)],
      ['Net contribution', rm(trace.a.net)],
    ],
  ],
  [
    'Ten replays.',
    'One receipt.',
    'A repeated confirmation adds nothing.',
    'data',
    [
      ['After payment', rm(trace.a.total)],
      ['Replays', String(trace.replays)],
      ['After replays', rm(trace.a.total)],
    ],
  ],
  ['Send a link', 'and a little joy.', 'Photos stay on the device.', 'card'],
  [
    'A friend takes',
    'the next turn.',
    'The link always opens the latest balance.',
    'data',
    [
      ['Weekly target', rm(trace.b.total)],
      ['Already covered', rm(trace.a.total)],
      ['Net still needed', rm(trace.b.net)],
    ],
  ],
  [
    'Exactly',
    'one full bowl.',
    'Fully funded projects stop accepting gifts.',
    'data',
    [
      ['Final test payment', rm(trace.b.gross)],
      ['Estimated fee', rm(trace.b.fee)],
      ['Total net', rm(trace.b.total)],
    ],
  ],
  [
    'Undo a gift.',
    'Keep the link.',
    'The project reopens after a refund.',
    'data',
    [
      ['Before refund', rm(trace.b.total)],
      ['Net reversed', rm(trace.b.net)],
      ['After refund', rm(trace.refund)],
    ],
  ],
  ['Could we find', 'long waits?'],
  'REPLAY',
  'COST',
  'END',
]
slate[11] = [
  'Could we find',
  'long waits?',
  '1,734 listings from 646 unseen rescuers.',
  'data',
  [
    ['Model AP', report.model.ap.toFixed(3)],
    ['Constant AP', report.constant.ap.toFixed(3)],
    ['Model ROC-AUC', report.model.auc.toFixed(3)],
  ],
]
slate[12] = [
  'Who gets',
  'a turn?',
  '346 slots · Simulated views and gaps',
  'data',
  [
    ['Fewest views', pct(report.replay.methods.exposure.share[0])],
    ['Risk only', pct(report.replay.methods.risk.share[0])],
    ['Blended rule', pct(report.replay.methods.combined.share[0])],
  ],
]
slate[13] = [
  'What might',
  'reach a shelter?',
  'Projection · 30 of 1,000 people give RM20',
  'data',
  [
    ['Simulated gross', 'RM600'],
    ['Estimated fees', 'RM48'],
    ['Before hosting', 'RM552'],
  ],
]
slate[14] = ['Which pet', 'would you pick?', 'Try a new profile in Demo studio.', 'welcome']
const green = '#173e32',
  orange = '#b93f22',
  cream = '#fff9eb',
  gold = '#ffce7a'
const pics = {}
for (const [id, p] of Object.entries({
  welcome: 'web/public/welcome.jpg',
  milo: 'web/public/pets/milo.jpg',
  card: 'submission/relay-card.png',
  logo: 'web/public/paw.svg',
}))
  pics[id] = await loadImage(p)
const pad = (n) => String(n).padStart(2, '0')
const stamp = (n) => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
const md = [
  '# PawRelay · 165 second recording plan',
  '',
  'These boards are illustrations based on a scripted local run. Record the actual product before public use. Start in two clean browser profiles and keep personal tabs, URLs and identifiers outside the frame. The ledger uses simulated payments only.',
  '',
]
for (let i = 0; i < 15; i++) {
  const [a, b, c, kind, rows] = slate[i],
    { voice, shot } = script[i]
  const canvas = createCanvas(1600, 900),
    x = canvas.getContext('2d')
  const dark = [0, 6, 9, 14].includes(i),
    ink = dark ? cream : green,
    accent = dark ? gold : orange
  const put = (t, px, py, size, color = ink, serif = false, limit = 1400, align = 'left') => {
    x.textAlign = align
    do {
      x.font = 'bold ' + size + 'px ' + (serif ? 'Georgia' : 'Helvetica Neue, Arial, sans-serif')
      size--
    } while (x.measureText(t).width > limit && size > 19)
    x.fillStyle = color
    x.fillText(t, px, py)
  }
  function rect(px, py, w, h, r, color) {
    x.fillStyle = color
    x.beginPath()
    x.roundRect(px, py, w, h, r)
    x.fill()
  }
  rect(0, 0, 1600, 900, 0, dark ? green : cream)
  x.drawImage(pics.logo, 78, 55, 55, 55)
  put('PawRelay', 148, 98, 40, ink, true)
  put('AI FUR GOOD     /     ' + pad(i + 1) + '   OF   15', 1519, 93, 23, ink, false, 500, 'right')
  put(
    [
      'THE IDEA',
      'NEW INPUT',
      'EDIT & COMPARE',
      'OPEN RANKING',
      'FOOD BUDGET',
      'FIRST GIFT',
      'LEDGER CHECK',
      'OPTIONAL CARD',
      'SECOND SESSION',
      'FINAL GIFT',
      'REFUND',
      'HOLDOUT TEST',
      'HISTORICAL LONG WAITS',
      'MONTHLY SCENARIO',
      'YOUR TURN',
    ][i],
    84,
    243,
    25,
    accent,
  )
  put(a, 80, 368, 88, ink, true, 770)
  put(b, 80, 474, 88, accent, true, 770)
  put(c, 84, 569, 32, ink, false, 764)
  if (kind === 'data') {
    rect(892, 187, 628, 434, 40, dark ? '#fdf7e8' : '#f4e9d2')
    rows.forEach(([label, val], j) => {
      const y = 284 + j * 134
      put(label, 930, y, 29, green, false, 295)
      put(val, 1481, y, 42, j === 2 ? orange : green, false, 256, 'right')
      if (j < 2) rect(930, y + 49, 550, 2, 1, '#dbceb6')
    })
  } else {
    const p = pics[kind],
      w = kind === 'card' ? 500 : 620,
      h = kind === 'card' ? 500 : 456,
      dx = 1200 - w / 2,
      dy = 405 - h / 2
    x.save()
    x.beginPath()
    x.roundRect(dx, dy, w, h, kind === 'card' ? 28 : 112)
    x.clip()
    const ratio = Math.max(w / p.width, h / p.height)
    x.drawImage(
      p,
      dx + (w - p.width * ratio) / 2,
      dy + (h - p.height * ratio) / 2,
      p.width * ratio,
      p.height * ratio,
    )
    x.restore()
  }
  rect(84, 699, 1434, 3, 1, dark ? '#517061' : '#d4d9ca')
  rect(84, 697, (1434 * (i + 1)) / 15, 7, 3, accent)
  x.font = 'bold 32px Helvetica Neue, Arial, sans-serif'
  const words = voice.split(/\s+/),
    lines = ['']
  for (const word of words) {
    const old = lines.at(-1)
    if (x.measureText(old + ' ' + word).width > 1410) lines.push(word)
    else lines[lines.length - 1] = (old + ' ' + word).trim()
  }
  if (lines.length > 2) throw Error('Long scene ' + i)
  lines.forEach((t, j) => put(t, 86, 766 + 43 * j, 32, ink, false, 1424))
  put('STORYBOARD     /     DEMO ONLY     /     NO REAL MONEY MOVES', 84, 867, 19, ink)
  put(stamp(i * 11) + '   –   ' + stamp((i + 1) * 11), 1518, 867, 21, ink, false, 340, 'right')
  writeFileSync(join(dir, pad(i) + '.png'), canvas.toBuffer('image/png'))
  md.push(
    '## ' + stamp(i * 11) + ' – ' + stamp((i + 1) * 11) + '  ' + script[i].title,
    '',
    shot,
    '',
    '> ' + voice,
    '',
  )
}
writeFileSync('submission/storyboard.md', md.join('\n'))
const cover = createCanvas(1600, 900),
  ctx = cover.getContext('2d')
ctx.drawImage(pics.welcome, 0, 0, 1600, 900)
ctx.fillStyle = green
ctx.fillRect(0, 690, 1600, 210)
ctx.drawImage(pics.logo, 62, 748, 82, 82)
ctx.fillStyle = cream
ctx.font = 'bold 76px Georgia'
ctx.fillText('PawRelay', 166, 817)
ctx.font = 'bold 45px Helvetica Neue, Arial'
ctx.fillStyle = gold
ctx.textAlign = 'right'
ctx.fillText('A week of food, one relay at a time.', 1535, 813)
writeFileSync('submission/cover.png', cover.toBuffer('image/png'))
