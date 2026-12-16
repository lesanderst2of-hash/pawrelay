import { fee, net } from './money.ts'
// Illustrative monthly scenarios. The browser and the CLI use the same fee policy.
export function scenarios(mau = 1000, hostingUsd = 5, myrPerUsd = 4.5) {
  const hostingSen = Math.round(hostingUsd * myrPerUsd * 100)
  return [
    [1, 1500],
    [3, 2000],
    [5, 2500],
  ].map(([pct, giftSen]) => {
    const gifts = Math.round((mau * pct) / 100)
    const netSen = gifts * net(giftSen)
    return {
      mau,
      pct,
      giftSen,
      gifts,
      grossSen: gifts * giftSen,
      feeSen: gifts * fee(giftSen),
      netSen,
      hostingSen,
      inferenceSen: 0,
      afterHostingSen: netSen - hostingSen,
    }
  })
}
