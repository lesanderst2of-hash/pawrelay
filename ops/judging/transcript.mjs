const MAX_DURATION_SECONDS = 180;
const VIDEO_SOURCE = 'PawRelay.mp4';

const HTML_ESCAPE_MAP = Object.freeze({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
});

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);
}

function formatTimestamp(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function validateNonBlankString(value, fieldName, index) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`Row ${index}: "${fieldName}" must be a nonblank string`);
  }
  return value;
}

export function transcript(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new TypeError('rows must be a nonempty array');
  }

  let expectedStart = 0;
  const items = [];

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (row === null || typeof row !== 'object' || Array.isArray(row)) {
      throw new TypeError(`Row ${i}: must be an object`);
    }

    const { start, end, title, text } = row;

    if (!Number.isInteger(start) || start < 0) {
      throw new RangeError(`Row ${i}: "start" must be a whole integer >= 0`);
    }
    if (!Number.isInteger(end) || end < 0) {
      throw new RangeError(`Row ${i}: "end" must be a whole integer >= 0`);
    }

    const normalizedStart = start === 0 ? 0 : start;
    const normalizedEnd = end === 0 ? 0 : end;

    if (normalizedStart !== expectedStart) {
      throw new RangeError(
        `Row ${i}: "start" must be ${expectedStart} to remain contiguous from 0`,
      );
    }
    if (normalizedEnd <= normalizedStart) {
      throw new RangeError(
        `Row ${i}: "end" (${normalizedEnd}) must be greater than "start" (${normalizedStart})`,
      );
    }
    if (normalizedEnd > MAX_DURATION_SECONDS) {
      throw new RangeError(
        `Row ${i}: "end" (${normalizedEnd}) exceeds max duration of ${MAX_DURATION_SECONDS} seconds`,
      );
    }

    const validTitle = validateNonBlankString(title, 'title', i);
    const validText = validateNonBlankString(text, 'text', i);

    const timestamp = formatTimestamp(normalizedStart);
    items.push(
      `<li><a href="${VIDEO_SOURCE}#t=${normalizedStart}">${timestamp} · ${escapeHtml(validTitle)}</a><p>${escapeHtml(validText)}</p></li>`,
    );

    expectedStart = normalizedEnd;
  }

  return `<ol>${items.join('')}</ol>`;
}
