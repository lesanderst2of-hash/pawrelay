function assertIntInRange(value, min, max, name) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer between ${min} and ${max}`);
  }
  return value + 0;
}

export function calculate(params) {
  if (params === null || typeof params !== 'object' || Array.isArray(params)) {
    throw new RangeError('Input must be an object containing donors, giftSen, hostingSen, and refunds');
  }

  const donors = assertIntInRange(params.donors, 0, 1000, 'donors');
  const giftSen = assertIntInRange(params.giftSen, 500, 20000, 'giftSen');
  const hostingSen = assertIntInRange(params.hostingSen, 0, 100000, 'hostingSen');
  const refunds = assertIntInRange(params.refunds, 0, donors, 'refunds');

  const feePerGift = 100 + Math.floor((3 * giftSen + 50) / 100);
  const netPerGift = giftSen - feePerGift;

  const grossSen = donors * giftSen;
  const feesSen = donors * feePerGift;
  const refundedGrossSen = refunds * giftSen;
  const shelterSen = (donors - refunds) * netPerGift;
  const operatorSen = hostingSen + refunds * feePerGift;
  const balanceSen = shelterSen - operatorSen;

  let breakEvenGifts = 0;
  if (balanceSen < 0) {
    const deficitSen = -balanceSen;
    breakEvenGifts = Math.floor((deficitSen + netPerGift - 1) / netPerGift);
  }

  return {
    grossSen,
    feesSen,
    refundedGrossSen,
    shelterSen,
    operatorSen,
    balanceSen,
    breakEvenGifts,
  };
}
