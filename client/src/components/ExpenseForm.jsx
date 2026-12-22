import { useState } from "react";
import { Plus, IndianRupee } from "lucide-react";

export default function ExpenseForm({ members, onAdd }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(members[0]?.name || "");
  const [saving, setSaving] = useState(false);

  // Keep the selection valid if the chosen person is removed.
  const payer = members.some((m) => m.name === paidBy) ? paidBy : members[0]?.name || "";

  async function submit(event) {
    event.preventDefault();
    const value = Number(amount);
    if (!description.trim() || !Number.isFinite(value) || value <= 0 || !payer) return;
    setSaving(true);
    const ok = await onAdd({ description: description.trim(), amount: value, paidBy: payer });
    setSaving(false);
    if (ok) { setDescription(""); setAmount(""); }
  }

  return (
    <form className="expense-form" onSubmit={submit}>
      <div className="form-grid">
        <label className="field field-description">
          <span>Expense description</span>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Dinner at The Table" maxLength={60} required />
        </label>
        <label className="field">
          <span>Amount (₹)</span>
          <div className="input-with-icon"><IndianRupee size={16} /><input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" required /></div>
        </label>
        <label className="field">
          <span>Paid by</span>
          <select value={payer} onChange={(e) => setPaidBy(e.target.value)} required>
            {members.map((member) => <option key={member._id} value={member.name}>{member.name}</option>)}
          </select>
        </label>
        <button className="primary-button add-expense" type="submit" disabled={saving}><Plus size={17} /> {saving ? "Saving…" : "Add expense"}</button>
      </div>
      <p className="form-hint">This expense will be split equally between all {members.length} group members.</p>
    </form>
  );
}
