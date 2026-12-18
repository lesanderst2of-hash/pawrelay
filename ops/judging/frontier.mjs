function fee(g) {
  return 100 + Math.floor((3 * g + 50) / 100);
}

function net(g) {
  return g - fee(g);
}

const NET_500 = net(500);
const NET_1000 = net(1000);

function bestOrdered(gap, firstBudget, secondBudget) {
  if (gap <= 0) {
    return 0;
  }

  const maxNet1 = net(firstBudget);
  const maxNet2 = net(secondBudget);

  if (gap <= maxNet1) {
    return gap;
  }

  const firstChoices = [0];
  if (firstBudget >= 500 && NET_500 <= gap) {
    firstChoices.push(NET_500);
  }
  if (firstBudget >= 1000 && NET_1000 <= gap) {
    firstChoices.push(NET_1000);
  }

  let best = 0;
  for (const n1 of firstChoices) {
    const rem = gap - n1;
    if (rem > 0 && rem <= maxNet2) {
      return gap;
    }
    if (n1 > best) {
      best = n1;
    }
    if (secondBudget >= 500 && NET_500 <= rem) {
      const total = n1 + NET_500;
      if (total > best) {
        best = total;
      }
    }
    if (secondBudget >= 1000 && NET_1000 <= rem) {
      const total = n1 + NET_1000;
      if (total > best) {
        best = total;
      }
    }
  }

  return best;
}

export function frontier(gap, a, b) {
  if (![gap, a, b].every(Number.isSafeInteger) || gap < 1 || gap > 3000 ||
      Math.min(a,b) < 500 || Math.max(a,b) > 2000) throw new RangeError('Outside comparison grid');
  // Net increases by zero or one sen at each step. All intermediate net amounts exist.
  const open = Math.min(gap, net(a) + net(b));
  const fixed = bestOrdered(gap, a, b);
  const reverse = bestOrdered(gap, b, a);
  const flex = Math.max(fixed, reverse);
  return { open, fixed, flex };
}
