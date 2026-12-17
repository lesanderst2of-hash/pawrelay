const MAX_GAP = 4000;
const MIN_CAP = 500;
const MAX_CAP = 20000;

function netOf(gross) {
  return gross - 100 - Math.floor((3 * gross + 50) / 100);
}

const NET_500 = netOf(500);
const NET_1000 = netOf(1000);

// Precompute inverse net table: invNet[n] = smallest gross >= 0 such that netOf(gross) === n.
const invNet = new Int32Array(MAX_GAP + 1);
invNet.fill(-1);
for (let gross = 0; ; gross++) {
  const net = netOf(gross);
  if (net > MAX_GAP) break;
  if (net >= 1 && invNet[net] === -1) {
    invNet[net] = gross;
  }
}

export function oracle(gap, cap) {
  if (!Number.isInteger(gap) || gap < 0 || gap > MAX_GAP) {
    throw new RangeError(`gap must be an integer in 0..${MAX_GAP}`);
  }
  if (!Number.isInteger(cap) || cap < MIN_CAP || cap > MAX_CAP) {
    throw new RangeError(`cap must be an integer in ${MIN_CAP}..${MAX_CAP}`);
  }

  if (gap === 0) {
    return { count: 0, totalGross: 0, smallest: 0 };
  }

  const max1000 = cap >= 1000 ? Math.floor((gap - 1) / NET_1000) : 0;
  let best = null;

  for (let b = 0; b <= max1000; b++) {
    const afterB = gap - b * NET_1000;
    const max500 = Math.floor((afterB - 1) / NET_500);

    for (let a = 0; a <= max500; a++) {
      const rem = afterB - a * NET_500;
      const finalGross = invNet[rem];
      if (finalGross > cap) continue;

      const count = a + b + 1;
      const totalGross = a * 500 + b * 1000 + finalGross;
      let smallest = finalGross;
      if (a > 0 && 500 < smallest) smallest = 500;
      if (b > 0 && 1000 < smallest) smallest = 1000;

      if (
        best === null ||
        count < best.count ||
        (count === best.count && totalGross < best.totalGross) ||
        (count === best.count && totalGross === best.totalGross && smallest > best.smallest)
      ) {
        best = { count, totalGross, smallest };
      }
    }
  }

  if (best === null) {
    throw new RangeError(`No valid sequence found for gap=${gap}, cap=${cap}`);
  }

  return best;
}
