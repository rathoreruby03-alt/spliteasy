
export function calculateSettlements(members, expenses) {
  if (!Array.isArray(members) || !Array.isArray(expenses)) {
    throw new Error("Members and expenses must be arrays.");
  }

  if (members.length === 0) {
    return [];
  }

  const balances = new Map(
    members.map((member) => [member, 0])
  );

  let totalSpent = 0;

  for (const expense of expenses) {
    if (
      typeof expense.paidBy !== "string" ||
      !expense.paidBy.trim()
    ) {
      throw new Error("A valid payer is required.");
    }

    const payer = members.find(
      (member) =>
        member.toLowerCase() === expense.paidBy.trim().toLowerCase()
    );

    if (!payer) {
      throw new Error(`Unknown group member: ${expense.paidBy}`);
    }

    const amount = Math.round(Number(expense.amount) * 100);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Expense amount must be positive.");
    }

    balances.set(payer, balances.get(payer) + amount);
    totalSpent += amount;
  }

  if (totalSpent === 0) {
    return [];
  }

  // Distribute every paisa of the total equally.
  const baseShare = Math.floor(totalSpent / members.length);
  const remainder = totalSpent % members.length;

  members.forEach((member, index) => {
    const share = baseShare + (index < remainder ? 1 : 0);
    balances.set(member, balances.get(member) - share);
  });

  const debtors = [];
  const creditors = [];

  for (const [name, balance] of balances) {
    if (balance < 0) {
      debtors.push({ name, amount: -balance });
    } else if (balance > 0) {
      creditors.push({ name, amount: balance });
    }
  }

  const settlements = [];

  let debtorIndex = 0;
  let creditorIndex = 0;

  while (
    debtorIndex < debtors.length &&
    creditorIndex < creditors.length
  ) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const amount = Math.min(debtor.amount, creditor.amount);

    settlements.push({
      from: debtor.name,
      to: creditor.name,
      amount: Number((amount / 100).toFixed(2)),
    });

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount === 0) debtorIndex++;
    if (creditor.amount === 0) creditorIndex++;
  }

  return settlements;
}
