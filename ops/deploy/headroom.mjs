const MAX_BYTES = 1_000_000_000_000;
const MAX_COPIES = 30;

function validateInt(name, value, min, max) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer between ${min} and ${max}`);
  }
  return value === 0 ? 0 : value;
}

export function capacity(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new RangeError('input must be a non-null object');
  }

  const disk = validateInt('disk', input.disk, 1, MAX_BYTES);
  const reserve = validateInt('reserve', input.reserve, 0, MAX_BYTES);
  const db = validateInt('db', input.db, 0, MAX_BYTES);
  const wal = validateInt('wal', input.wal, 0, MAX_BYTES);
  const backup = validateInt('backup', input.backup, 0, MAX_BYTES);
  const copies = validateInt('copies', input.copies, 0, MAX_COPIES);
  const growth = validateInt('growth', input.growth, 0, MAX_BYTES);

  const peak = db + wal + (copies + 1) * backup;
  const spare = disk - reserve - peak;
  const months =
    spare < 0
      ? 0
      : growth === 0
        ? null
        : Math.floor(spare / ((copies + 2) * growth));

  return { peak, spare, months };
}
