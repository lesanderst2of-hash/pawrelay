/**
 * Fixed-slot replay sensitivity helper for a charity competition prototype
 * with simulated donations (no real funds, frozen model, historical labels, simulated exposures).
 *
 * Scope and interpretation limits:
 * - Descriptive arithmetic summary only; no inference beyond the fixed replay.
 * - No confidence intervals (CI), variance estimates, or significance tests are computed.
 * - No causation: deltas against `exposure` reflect fixed-slot historical replay counts only
 *   and do not imply causal lift or counterfactual impact.
 */

const MAX_SLOTS = 1_000_000;
const METHODS = Object.freeze([
  'blend',
  'exposure',
  'risk',
  'withoutRotation',
  'withoutModel',
]);

/**
 * Validate `slots` as a positive safe integer up to 1,000,000.
 *
 * @param {unknown} value
 * @returns {number}
 * @throws {RangeError}
 */
function assertValidSlots(value) {
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_SLOTS) {
    throw new RangeError(
      `slots must be a positive safe integer between 1 and ${MAX_SLOTS}`
    );
  }
  return value;
}

/**
 * Validate a method count as an integer in `[0, slots]`.
 *
 * @param {string} name
 * @param {unknown} value
 * @param {number} slots
 * @returns {number}
 * @throws {RangeError}
 */
function assertValidCount(name, value, slots) {
  if (!Number.isSafeInteger(value) || value < 0 || value > slots) {
    throw new RangeError(
      `${name} must be a safe integer between 0 and ${slots}`
    );
  }
  return value === 0 ? 0 : value;
}

/**
 * Summarize selected historical positive counts across ranking methods at a fixed
 * number of slots relative to the `exposure` baseline.
 *
 * Interpretation notice:
 * - No inference beyond fixed replay: outputs describe only the supplied fixed-slot replay
 *   counts and must not be extrapolated to future periods, other slot budgets, or live pilots.
 * - No CI: no confidence intervals, standard errors, or hypothesis tests are produced.
 * - No causation: `extraVsExposure` and `differencePP` are deterministic descriptive deltas,
 *   not causal effect estimates.
 *
 * @param {{
 *   slots: number,
 *   blend: number,
 *   exposure: number,
 *   risk: number,
 *   withoutModel: number,
 *   withoutRotation: number
 * }} input - Fixed slot budget and selected historical positive counts per ranking method.
 * @returns {Array<{
 *   method: 'blend' | 'exposure' | 'risk' | 'withoutRotation',
 *   count: number,
 *   share: number,
 *   extraVsExposure: number,
 *   differencePP: number
 * }>} Ordered descriptive rows with unrounded `share` (0..1) and `differencePP`.
 * @throws {RangeError} If `input` is null/undefined/not a plain-like object, `slots` is not
 *   a positive safe integer <= 1,000,000, or any count is not an integer in `0..slots`.
 */
export function analyze(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new RangeError(
      'input must be a non-null object with slots, blend, exposure, risk, and withoutRotation'
    );
  }

  const slots = assertValidSlots(input.slots);
  const counts = {
    blend: assertValidCount('blend', input.blend, slots),
    exposure: assertValidCount('exposure', input.exposure, slots),
    risk: assertValidCount('risk', input.risk, slots),
    withoutModel: assertValidCount('withoutModel', input.withoutModel, slots),
    withoutRotation: assertValidCount(
      'withoutRotation',
      input.withoutRotation,
      slots
    ),
  };

  const exposureCount = counts.exposure;

  return METHODS.map((method) => {
    const count = counts[method];
    const share = count / slots;
    const extraVsExposure = count - exposureCount;
    const differencePP = (extraVsExposure * 100) / slots;

    return {
      method,
      count,
      share,
      extraVsExposure,
      differencePP,
    };
  });
}
