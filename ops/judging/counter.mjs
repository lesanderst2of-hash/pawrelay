const MAX_INPUT = 1000000;

function assertUnit(value, name) {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_INPUT) {
    throw new RangeError(`${name} must be a safe integer between 0 and ${MAX_INPUT}`);
  }
  return value + 0;
}

export function compare({
  base,
  extra,
  split,
  refunds,
  gross,
  fee,
  splitFee,
  fixed,
  minutes,
  hourly,
}) {
  const b = assertUnit(base, 'base');
  const e = assertUnit(extra, 'extra');
  const s = assertUnit(split, 'split');
  const r = assertUnit(refunds, 'refunds');
  const g = assertUnit(gross, 'gross');
  const f = assertUnit(fee, 'fee');
  const sf = assertUnit(splitFee, 'splitFee');
  const fx = assertUnit(fixed, 'fixed');
  const m = assertUnit(minutes, 'minutes');
  const h = assertUnit(hourly, 'hourly');

  if (s > b) {
    throw new RangeError('split must be <= base');
  }
  if (r > e) {
    throw new RangeError('refunds must be <= extra');
  }
  if (f > sf || sf >= g) {
    throw new RangeError('must satisfy fee <= splitFee < gross');
  }

  const unitNet = g - f;
  const splitPenalty = s * (sf - f);
  const baseline = b * unitNet;
  const shelter = baseline - splitPenalty + (e - r) * unitNet;

  const laborProduct = m * h;
  const laborRem = laborProduct % 60;
  const labor = (laborProduct - laborRem) / 60 + (laborRem >= 30 ? 1 : 0);

  const expense = fx + labor + r * f;
  const delta = shelter - baseline - expense;

  const burden = splitPenalty + expense;
  const burdenRem = burden % unitNet;
  const required = r + (burden - burdenRem) / unitNet + (burdenRem > 0 ? 1 : 0);

  return {
    baseline,
    shelter,
    labor,
    expense,
    delta,
    required,
  };
}
