const hasOwn = Object.prototype.hasOwnProperty;

function indexOrder(order, label) {
  if (!Array.isArray(order)) {
    throw new RangeError(`${label} must be an array`);
  }

  const len = order.length;
  if (len < 1 || len > 100) {
    throw new RangeError(`${label} must contain between 1 and 100 items`);
  }

  const items = new Array(len);
  const index = new Map();

  for (let i = 0; i < len; i += 1) {
    if (!hasOwn.call(order, i)) {
      throw new RangeError(`${label} must not be a sparse array`);
    }

    const value = order[i];
    if (typeof value !== 'string' || value.length === 0) {
      throw new RangeError(`${label} must contain only nonempty strings`);
    }

    if (index.has(value)) {
      throw new RangeError(`${label} must contain unique string IDs`);
    }

    items[i] = value;
    index.set(value, i);
  }

  return { items, index };
}

export function auditOrder(base, other, id) {
  const { items: baseItems, index: baseIndex } = indexOrder(base, 'base');
  const { items: otherItems, index: otherIndex } = indexOrder(other, 'other');

  if (baseItems.length !== otherItems.length) {
    throw new RangeError('base and other must contain the same members');
  }

  for (let i = 0; i < otherItems.length; i += 1) {
    if (!baseIndex.has(otherItems[i])) {
      throw new RangeError('base and other must contain the same members');
    }
  }

  if (typeof id !== 'string' || id.length === 0 || !baseIndex.has(id)) {
    throw new RangeError('id must be a nonempty string present in base and other');
  }

  const basePos = baseIndex.get(id);
  const otherPos = otherIndex.get(id);

  const passed = [];
  for (let i = 0; i < basePos; i += 1) {
    const candidate = baseItems[i];
    if (otherIndex.get(candidate) > otherPos) {
      passed.push(candidate);
    }
  }

  const passedBy = [];
  for (let i = 0; i < otherPos; i += 1) {
    const candidate = otherItems[i];
    if (baseIndex.get(candidate) > basePos) {
      passedBy.push(candidate);
    }
  }

  return {
    before: basePos + 1,
    after: otherPos + 1,
    passed,
    passedBy,
  };
}
