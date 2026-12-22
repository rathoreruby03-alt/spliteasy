import { useState } from "react";
import { Utensils, CarFront, ShoppingBag, Trash2, Receipt, Pencil, Check, X } from "lucide-react";
import { formatCurrency, formatDate } from "../utils/calculations";

function getIcon(description) {
  const text = description.toLowerCase();
  if (/food|dinner|lunch|breakfast|snack|restaurant|coffee|cafe|tea/.test(text)) return Utensils;
  if (/cab|taxi|uber|fuel|petrol|travel|ride/.test(text)) return CarFront;
  if (/shop|grocery|market|store/.test(text)) return ShoppingBag;
  return Receipt;
}

export default function ExpenseList({ expenses, members, onDelete, onUpdate }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ description: "", amount: "", paidBy: "" });

  function startEdit(expense) {
    setEditingId(expense._id);
    setDraft({ description: expense.description, amount: String(expense.amount), paidBy: expense.paidBy });
  }

  async function save(id) {
    const amount = Number(draft.amount);
    if (!draft.description.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const ok = await onUpdate(id, { description: draft.description.trim(), amount, paidBy: draft.paidBy });
    if (ok) setEditingId(null);
  }

  return (
    <div className="expense-list">
      {expenses.length === 0 ? (
        <div className="empty-state"><div className="empty-icon"><Receipt size={23} /></div><strong>No expenses yet</strong><p>Add your first group expense to get started.</p></div>
      ) : expenses.map((expense) => {
        if (editingId === expense._id) {
          return (
            <div className="expense-row expense-edit" key={expense._id}>
              <input value={draft.description} maxLength={60} onChange={(e) => setDraft({ ...draft, description: e.target.value })} aria-label="Description" />
              <input type="number" min="0.01" step="0.01" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} aria-label="Amount" />
              <select value={draft.paidBy} onChange={(e) => setDraft({ ...draft, paidBy: e.target.value })} aria-label="Paid by">
                {members.map((m) => <option key={m._id} value={m.name}>{m.name}</option>)}
              </select>
              <button className="icon-button save-button" onClick={() => save(expense._id)} aria-label="Save changes" title="Save"><Check size={16} /></button>
              <button className="icon-button" onClick={() => setEditingId(null)} aria-label="Cancel editing" title="Cancel"><X size={16} /></button>
            </div>
          );
        }
        const Icon = getIcon(expense.description);
        return (
          <div className="expense-row" key={expense._id}>
            <div className="expense-type-icon"><Icon size={18} /></div>
            <div className="expense-main"><strong>{expense.description}</strong><span>Paid by {expense.paidBy} · {formatDate(expense.date)}</span></div>
            <div className="expense-amount">{formatCurrency(expense.amount)}</div>
            <button className="icon-button edit-button" onClick={() => startEdit(expense)} aria-label={`Edit ${expense.description}`} title="Edit expense"><Pencil size={15} /></button>
            <button className="icon-button delete-button" onClick={() => onDelete(expense._id)} aria-label={`Delete ${expense.description}`} title="Delete expense"><Trash2 size={16} /></button>
          </div>
        );
      })}
    </div>
  );
}
