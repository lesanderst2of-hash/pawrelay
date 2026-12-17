const MAX_BODY_BYTES = 1024;
const ERROR_MESSAGE = 'Readiness check failed';
const CONTENT_TYPE_RE =
  /^[ \t]*application\/json(?:[ \t]*;[ \t]*charset=(?:"([A-Za-z0-9][A-Za-z0-9._+-]*)"|([A-Za-z0-9][A-Za-z0-9._+-]*)))?[ \t]*$/i;
const textEncoder = new TextEncoder();

function fail() {
  throw new Error(ERROR_MESSAGE);
}

function hasCacheControlNoStore(value) {
  if (typeof value !== 'string' || value.length === 0) {
    return false;
  }

  let hasNoStore = false;
  let inQuotes = false;
  let escaped = false;
  let start = 0;

  for (let i = 0; i <= value.length; i += 1) {
    const ch = i < value.length ? value[i] : ',';

    if (inQuotes) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inQuotes = false;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      continue;
    }

    if (ch === ',') {
      const directive = value.slice(start, i).trim();
      if (directive.toLowerCase() === 'no-store') {
        hasNoStore = true;
      }
      start = i + 1;
    }
  }

  if (inQuotes || escaped) {
    return false;
  }

  return hasNoStore;
}

export function checkResponse(status, headers, body, expectedRelease) {
  if (
    typeof status !== 'number' ||
    !Number.isInteger(status) ||
    status !== 200
  ) {
    fail();
  }

  if (typeof Headers !== 'function' || !(headers instanceof Headers)) {
    fail();
  }

  if (typeof expectedRelease !== 'string' || expectedRelease.trim().length === 0) {
    fail();
  }

  if (typeof body !== 'string' || body.length === 0 || body.length > MAX_BODY_BYTES) {
    fail();
  }

  let contentType;
  let cacheControl;
  let xContentTypeOptions;
  let hasSetCookie;

  try {
    contentType = headers.get('content-type');
    cacheControl = headers.get('cache-control');
    xContentTypeOptions = headers.get('x-content-type-options');
    hasSetCookie =
      headers.has('set-cookie') ||
      headers.get('set-cookie') !== null ||
      (typeof headers.getSetCookie === 'function' && headers.getSetCookie().length > 0);
  } catch {
    fail();
  }

  if (typeof contentType !== 'string' || !CONTENT_TYPE_RE.test(contentType)) {
    fail();
  }

  if (!hasCacheControlNoStore(cacheControl)) {
    fail();
  }

  if (
    typeof xContentTypeOptions !== 'string' ||
    xContentTypeOptions.trim().toLowerCase() !== 'nosniff'
  ) {
    fail();
  }

  if (hasSetCookie) {
    fail();
  }

  let bodyBytes;
  try {
    bodyBytes = textEncoder.encode(body).byteLength;
  } catch {
    fail();
  }

  if (bodyBytes > MAX_BODY_BYTES) {
    fail();
  }

  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    fail();
  }

  if (
    parsed === null ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    Object.getPrototypeOf(parsed) !== Object.prototype
  ) {
    fail();
  }

  const keys = Object.keys(parsed);
  if (
    keys.length !== 3 ||
    !Object.hasOwn(parsed, 'app') ||
    !Object.hasOwn(parsed, 'version') ||
    !Object.hasOwn(parsed, 'release')
  ) {
    fail();
  }

  if (typeof parsed.app !== 'string' || parsed.app.trim().length === 0) {
    fail();
  }

  if (typeof parsed.version !== 'number' || parsed.version !== 1) {
    fail();
  }

  if (typeof parsed.release !== 'string' || parsed.release !== expectedRelease) {
    fail();
  }

  return true;
}
