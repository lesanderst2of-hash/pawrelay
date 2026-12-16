import { scenarios } from '../contracts/scenarios.ts'
const [mau = 1000, hostingUsd = 5, myrPerUsd = 4.5] = process.argv.slice(2).map(Number)
if (
  !Number.isSafeInteger(mau) ||
  mau < 1 ||
  mau > 1e8 ||
  !Number.isFinite(hostingUsd) ||
  hostingUsd < 0 ||
  !Number.isFinite(myrPerUsd) ||
  myrPerUsd <= 0 ||
  !Number.isSafeInteger(Math.round(hostingUsd * myrPerUsd * 100))
) {
  throw new Error('Usage: node ops/cost.ts [positive integer MAU] [hosting USD >= 0] [MYR per USD > 0]')
}
const rm = (sen: number) => (sen / 100).toFixed(2)
console.log(
  'Estimated MYR per month | MAU',
  mau,
  '| USD hosting',
  hostingUsd,
  '| MYR per USD',
  myrPerUsd,
)
console.table(
  scenarios(mau, hostingUsd, myrPerUsd).map((s) => ({
    Rate: s.pct + '%',
    Gift: rm(s.giftSen),
    Orders: s.gifts,
    Gross: rm(s.grossSen),
    Fees: rm(s.feeSen),
    FreeHostingNet: rm(s.netSen),
    Hosting: rm(s.hostingSen),
    PaidInference: rm(s.inferenceSen),
    AfterCosts: rm(s.afterHostingSen),
  })),
)
console.log(
  'Assumptions only. One gift per donor. Rounded donor counts. Excludes labor, refunds, FX fees and traffic overages. 14-day usage not measured.',
)
