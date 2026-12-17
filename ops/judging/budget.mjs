const MAX_INPUT = 1_000_000_000;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

function validateArg(value, name) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new TypeError(`${name} must be a safe integer Number`);
  }
  if (value < 0 || value > MAX_INPUT) {
    throw new RangeError(`${name} must be between 0 and ${MAX_INPUT}`);
  }
  return BigInt(value);
}

function toSafeNumber(value, name) {
  if (value < MIN_SAFE || value > MAX_SAFE) {
    throw new RangeError(`${name} exceeds safe integer range`);
  }
  return Number(value);
}

export function breakEven(fixed, net, lost, total, retained) {
  const f = validateArg(fixed, 'fixed');
  const n = validateArg(net, 'net');
  const l = validateArg(lost, 'lost');
  const t = validateArg(total, 'total');
  const r = validateArg(retained, 'retained');

  if (n <= 0n) {
    throw new RangeError('net must be greater than 0');
  }
  if (r > t) {
    throw new RangeError('retained must be less than or equal to total');
  }

  const balanceBig = r * n - (t - r) * l - f;

  const minNumerator = f + t * l;
  const minDenominator = n + l;
  const minBig = (minNumerator + minDenominator - 1n) / minDenominator;
  const minimum = minBig <= t ? toSafeNumber(minBig, 'minimum') : null;

  const neededBig = balanceBig >= 0n ? 0n : (-balanceBig + n - 1n) / n;

  return {
    balance: toSafeNumber(balanceBig, 'balance'),
    minimum,
    needed: toSafeNumber(neededBig, 'needed'),
  };
}
