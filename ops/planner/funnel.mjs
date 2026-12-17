const MAX_COUNT = 10000;

function isPlainObject(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function summarize(rows) {
  if (!Array.isArray(rows)) {
    throw new TypeError("rows must be an array");
  }

  const visits = rows.length;
  let starters = 0;
  let converters = 0;
  let paidOrders = 0;
  let returners = 0;

  for (let i = 0; i < visits; i += 1) {
    if (!Object.prototype.hasOwnProperty.call(rows, i)) {
      throw new TypeError("rows must be a dense array");
    }

    const row = rows[i];
    if (!isPlainObject(row)) {
      throw new TypeError("each row must be a plain object");
    }

    const ownKeys = Reflect.ownKeys(row);
    if (
      ownKeys.length !== 3 ||
      Object.keys(row).length !== 3 ||
      !Object.prototype.hasOwnProperty.call(row, "starts") ||
      !Object.prototype.hasOwnProperty.call(row, "paid") ||
      !Object.prototype.hasOwnProperty.call(row, "returned")
    ) {
      throw new TypeError("each row must have exactly starts, paid, and returned own fields");
    }

    const { starts, paid, returned } = row;

    if (!Number.isSafeInteger(starts) || starts < 0 || starts > MAX_COUNT) {
      throw new RangeError("starts must be a safe integer between 0 and 10000");
    }
    if (!Number.isSafeInteger(paid) || paid < 0 || paid > MAX_COUNT) {
      throw new RangeError("paid must be a safe integer between 0 and 10000");
    }
    if (paid > starts) {
      throw new RangeError("paid must not exceed starts");
    }
    if (typeof returned !== "boolean") {
      throw new TypeError("returned must be a boolean");
    }

    if (starts > 0) {
      starters += 1;
    }
    if (paid > 0) {
      converters += 1;
    }
    paidOrders += paid;
    if (returned) {
      returners += 1;
    }
  }

  return {
    visits,
    starters,
    converters,
    paidOrders,
    returners,
    startRate: visits === 0 ? null : starters / visits,
    conversionRate: visits === 0 ? null : converters / visits,
    returnRate: visits === 0 ? null : returners / visits,
  };
}
