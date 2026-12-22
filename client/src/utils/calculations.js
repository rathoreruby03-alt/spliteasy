// Expenses reference the payer by name (that is what the API stores).
export function calculateSummary(members, expenses) {
  const total = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const share = members.length ? total / members.length : 0;

  const balances = members.map((member) => {
    const paid = expenses
      .filter((expense) => expense.paidBy === member.name)
      .reduce((sum, expense) => sum + Number(expense.amount), 0);

    return { ...member, paid, share, balance: paid - share };
  });

  return { total, share, balances };
}

export function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
