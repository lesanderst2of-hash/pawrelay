const VALID_PLATFORMS = new Set(['', 'ios', 'android']);
const VALID_CHECKS = new Set(['unknown', 'pass', 'fail', 'blocked']);
const VALID_ATTESTATION_CHECKS = new Set(['unknown', 'blocked']);
const CHECK_COUNT = 4;
const ATTESTATION_INDEX = 1;
const hasOwn = Object.prototype.hasOwnProperty;

/**
 * Validate and normalize a recovered field-testing draft selection.
 * Pure function: no IO, no time access, no mutation of input.
 *
 * @param {unknown} input
 * @returns {{ platform: '' | 'ios' | 'android', checks: ['unknown' | 'pass' | 'fail' | 'blocked', 'unknown' | 'blocked', 'unknown' | 'pass' | 'fail' | 'blocked', 'unknown' | 'pass' | 'fail' | 'blocked'] }}
 */
export function cleanDraft(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Draft must be a non-null object');
  }

  if (!hasOwn.call(input, 'platform') || !hasOwn.call(input, 'checks')) {
    throw new TypeError('Draft must have own platform and checks properties');
  }

  const platform = input.platform;
  if (typeof platform !== 'string' || !VALID_PLATFORMS.has(platform)) {
    throw new TypeError("Draft platform must be '', 'ios', or 'android'");
  }

  const checks = input.checks;
  if (!Array.isArray(checks) || checks.length !== CHECK_COUNT) {
    throw new TypeError('Draft checks must be an array of length 4');
  }

  const cleanedChecks = [];
  for (let i = 0; i < CHECK_COUNT; i += 1) {
    if (!hasOwn.call(checks, i)) {
      throw new TypeError(`Draft checks must be a dense array (missing index ${i})`);
    }

    const value = checks[i];
    const allowed = i === ATTESTATION_INDEX ? VALID_ATTESTATION_CHECKS : VALID_CHECKS;
    if (typeof value !== 'string' || !allowed.has(value)) {
      throw new TypeError(
        i === ATTESTATION_INDEX
          ? "Draft checks[1] must be 'unknown' or 'blocked'"
          : `Draft checks[${i}] must be 'unknown', 'pass', 'fail', or 'blocked'`
      );
    }

    cleanedChecks.push(value);
  }

  return {
    platform,
    checks: cleanedChecks,
  };
}
