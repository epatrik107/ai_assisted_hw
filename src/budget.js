// AC4: the budget counts as reached when the month's expenses are
// greater than or equal to the budget. Exactly 500.00 of 500.00 is reached.
function isBudgetReached(expenseCents, budgetCents) {
  if (budgetCents === null || budgetCents === undefined) return false;
  return expenseCents >= budgetCents;
}

module.exports = { isBudgetReached };
