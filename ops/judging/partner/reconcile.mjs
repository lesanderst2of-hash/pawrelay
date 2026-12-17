const MAX_ROWS = 1000;
const MAX_AMOUNT = 1_000_000_000;
const REF_PATTERN = /^[A-Z0-9]{1,12}$/;
const ROW_KEY_COUNT = 4;
const hasOwn = Object.prototype.hasOwnProperty;

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== null && Object.getPrototypeOf(proto) !== null) {
    return false;
  }
  return Object.prototype.toString.call(value) === '[object Object]';
}

function validateRow(row, label, index) {
  if (!isPlainObject(row)) {
    throw new TypeError(`${label}[${index}] must be a plain object`);
  }
  if (Object.getOwnPropertySymbols(row).length !== 0) {
    throw new TypeError(`${label}[${index}] must not have symbol properties`);
  }
  if (
    Object.getOwnPropertyNames(row).length !== ROW_KEY_COUNT ||
    !hasOwn.call(row, 'ref') ||
    !hasOwn.call(row, 'gross') ||
    !hasOwn.call(row, 'fee') ||
    !hasOwn.call(row, 'refund')
  ) {
    throw new TypeError(`${label}[${index}] must contain only {ref, gross, fee, refund}`);
  }

  const ref = row.ref;
  const gross = row.gross;
  const fee = row.fee;
  const refund = row.refund;

  if (typeof ref !== 'string' || !REF_PATTERN.test(ref)) {
    throw new TypeError(`${label}[${index}].ref must be 1..12 uppercase alphanumeric characters`);
  }
  if (!Number.isSafeInteger(gross) || gross <= 0 || gross > MAX_AMOUNT) {
    throw new RangeError(`${label}[${index}].gross must be an integer in 1..${MAX_AMOUNT}`);
  }
  if (!Number.isSafeInteger(fee) || fee < 0 || fee >= gross || fee > MAX_AMOUNT) {
    throw new RangeError(`${label}[${index}].fee must be an integer in 0..gross-1`);
  }
  if (!Number.isSafeInteger(refund) || (refund !== 0 && refund !== gross)) {
    throw new RangeError(`${label}[${index}].refund must be 0 or gross`);
  }

  return { ref, gross, fee, refund };
}

function parseRows(rows, label) {
  if (!Array.isArray(rows)) {
    throw new TypeError(`${label} must be an array`);
  }
  const len = rows.length;
  if (len > MAX_ROWS) {
    throw new RangeError(`${label} exceeds maximum length of ${MAX_ROWS}`);
  }
  if (Object.getOwnPropertySymbols(rows).length !== 0) {
    throw new TypeError(`${label} must not have symbol properties`);
  }
  if (Object.getOwnPropertyNames(rows).length !== len + 1) {
    throw new TypeError(`${label} must be a dense array without extra properties`);
  }

  const byRef = new Map();
  const duplicateRefs = new Set();

  for (let i = 0; i < len; i += 1) {
    if (!hasOwn.call(rows, i)) {
      throw new TypeError(`${label} must not be a sparse array`);
    }
    const normalized = validateRow(rows[i], label, i);
    if (byRef.has(normalized.ref)) {
      duplicateRefs.add(normalized.ref);
    } else {
      byRef.set(normalized.ref, normalized);
    }
  }

  return { byRef, duplicateRefs, length: len };
}

function lexCompare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function compareRows(expected, reported) {
  const exp = parseRows(expected, 'expected');
  const rep = parseRows(reported, 'reported');

  const missing = [];
  const extra = [];
  const duplicateSet = new Set(exp.duplicateRefs);
  for (const ref of rep.duplicateRefs) {
    duplicateSet.add(ref);
  }
  const changed = [];

  for (const [ref, expRow] of exp.byRef) {
    if (!rep.byRef.has(ref)) {
      missing.push(ref);
    } else if (!duplicateSet.has(ref)) {
      const repRow = rep.byRef.get(ref);
      if (
        expRow.gross !== repRow.gross ||
        expRow.fee !== repRow.fee ||
        expRow.refund !== repRow.refund
      ) {
        changed.push(ref);
      }
    }
  }

  for (const ref of rep.byRef.keys()) {
    if (!exp.byRef.has(ref)) {
      extra.push(ref);
    }
  }

  const duplicates = Array.from(duplicateSet);

  missing.sort(lexCompare);
  extra.sort(lexCompare);
  duplicates.sort(lexCompare);
  changed.sort(lexCompare);

  const ok =
    exp.length > 0 &&
    rep.length > 0 &&
    missing.length === 0 &&
    extra.length === 0 &&
    duplicates.length === 0 &&
    changed.length === 0;

  return { ok, missing, extra, duplicates, changed };
}
