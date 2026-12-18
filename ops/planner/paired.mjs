const MIN_PAIRS = 1;
const MAX_PAIRS = 16;
const MAX_ABS_DIFF = 1e7;

export function paired(differences) {
  if (!Array.isArray(differences)) {
    throw new RangeError('differences must be an array');
  }

  const pairs = differences.length;
  if (pairs < MIN_PAIRS || pairs > MAX_PAIRS) {
    throw new RangeError(`differences length must be between ${MIN_PAIRS} and ${MAX_PAIRS}`);
  }

  const values = new Int32Array(pairs);
  let total = 0;

  for (let i = 0; i < pairs; i += 1) {
    if (!Object.prototype.hasOwnProperty.call(differences, i)) {
      throw new RangeError(`differences must be a dense array (hole at index ${i})`);
    }
    const value = differences[i];
    if (!Number.isSafeInteger(value) || value < -MAX_ABS_DIFF || value > MAX_ABS_DIFF) {
      throw new RangeError(
        `differences[${i}] must be a safe integer in [${-MAX_ABS_DIFF}, ${MAX_ABS_DIFF}]`,
      );
    }
    values[i] = value;
    total += values[i];
  }

  const observedAbs = Math.abs(total);
  const assignments = 1 << pairs;
  let extreme = 0;

  function visit(index, sum) {
    if (index === pairs) {
      if (Math.abs(sum) >= observedAbs) {
        extreme += 1;
      }
      return;
    }
    const value = values[index];
    visit(index + 1, sum + value);
    visit(index + 1, sum - value);
  }

  visit(0, 0);

  return {
    pairs,
    total,
    mean: total / pairs,
    p: extreme / assignments,
    assignments,
  };
}
