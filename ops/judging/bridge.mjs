const BPS_SCALE = 10000n;
const HALF_BPS_SCALE = 5000n;

function assertSafeIntInRange(name, value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be a safe integer in [${min}, ${max}]`);
  }
}

export function bridge(base, hits, slots, relativeBps, net) {
  assertSafeIntInRange("slots", slots, 1, 100000);
  assertSafeIntInRange("base", base, 0, slots);
  assertSafeIntInRange("hits", hits, 0, slots);
  assertSafeIntInRange("relativeBps", relativeBps, 0, 20000);
  assertSafeIntInRange("net", net, 1, 100000);

  let thresholdBps;
  if (base === 0) {
    thresholdBps = 0;
  } else if (hits === 0) {
    thresholdBps = null;
  } else {
    thresholdBps = Number((BigInt(base) * BPS_SCALE + BigInt(hits) - 1n) / BigInt(hits));
  }

  const numerator = (BigInt(hits) * BigInt(relativeBps) - BigInt(base) * BPS_SCALE) * BigInt(net);
  const absNumerator = numerator < 0n ? -numerator : numerator;
  const roundedMagnitude = (absNumerator + HALF_BPS_SCALE) / BPS_SCALE;
  const deltaSen = roundedMagnitude === 0n ? 0 : numerator < 0n ? -Number(roundedMagnitude) : Number(roundedMagnitude);

  const otherDeltaSen = (base - hits) * net || 0;

  return { thresholdBps, deltaSen, otherDeltaSen };
}
