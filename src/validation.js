const { parseAmount } = require('./money');

const TYPES = ['income', 'expense'];

// A real calendar date in the form YYYY-MM-DD (rejects e.g. 2026-02-30).
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// A calendar month in the form YYYY-MM.
function isValidMonth(value) {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

// Checks the body of a create/edit transaction request (AC2).
// Returns { errors } with one message per bad field, or { value } with clean data.
function validateTransaction(body) {
  const input = body || {};
  const errors = {};

  if (!TYPES.includes(input.type)) {
    errors.type = 'Type must be income or expense.';
  }

  const amountCents = parseAmount(input.amount);
  if (amountCents === null) {
    errors.amount = 'Amount must be a positive number with at most 2 decimals (max 99999999.99).';
  }

  if (!isValidDate(input.date)) {
    errors.date = 'Date is required in the form YYYY-MM-DD.';
  }

  const categoryId = Number(input.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    errors.categoryId = 'Category is required.';
  }

  const note = input.note === undefined || input.note === null ? '' : String(input.note).trim();
  if (note.length > 200) {
    errors.note = 'Note must be at most 200 characters.';
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { type: input.type, amountCents, date: input.date, categoryId, note } };
}

module.exports = { isValidDate, isValidMonth, validateTransaction };
