// Money is stored as integer cents so that sums have no floating point errors.

const MAX_CENTS = 9999999999; // 99,999,999.99

// Positive number with at most 2 decimals, e.g. "1000", "1000.5", "1000.50".
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

// Converts user input ("1000.50" or 1000.5) to integer cents (100050).
// Returns null when the value is not a valid amount (AC2):
// empty, not a number, negative, zero, more than 2 decimals or too large.
function parseAmount(value) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  if (!AMOUNT_PATTERN.test(text)) return null;

  const [whole, fraction = ''] = text.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (cents <= 0 || cents > MAX_CENTS) return null;
  return cents;
}

// Converts integer cents back to text with 2 decimals: 100050 -> "1000.50".
function formatCents(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const fraction = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${fraction}`;
}

module.exports = { parseAmount, formatCents, MAX_CENTS };
