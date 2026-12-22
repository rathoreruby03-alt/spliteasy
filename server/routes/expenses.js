import { Router } from "express";
import Expense from "../models/Expense.js";
import Person from "../models/Person.js";
import { validateId } from "../middleware/validateId.js";

const router = Router();

// Returns { error } or { data } so POST and PUT share the same rules.
async function validate(body, { partial = false } = {}) {
  const data = {};

  if (!partial || body.description !== undefined) {
    const description = typeof body.description === "string" ? body.description.trim() : "";
    if (!description) return { error: "Description is required." };
    if (description.length > 60) return { error: "Description must be 60 characters or fewer." };
    data.description = description;
  }

  if (!partial || body.amount !== undefined) {
    const amount = typeof body.amount === "string" && body.amount.trim() !== "" ? Number(body.amount) : body.amount;
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      return { error: "Amount must be a number greater than 0." };
    }
    data.amount = Math.round(amount * 100) / 100;
  }

  if (!partial || body.paidBy !== undefined) {
    const paidBy = typeof body.paidBy === "string" ? body.paidBy.trim() : "";
    if (!paidBy) return { error: "paidBy is required." };
    const person = await Person.findOne({ name: paidBy }).collation({ locale: "en", strength: 2 });
    if (!person) return { error: `Unknown person: "${paidBy}". Add them to the group first.` };
    data.paidBy = person.name; // store the canonical spelling
  }

  return { data };
}

// GET /api/expenses  (newest first)
router.get("/", async (req, res) => {
  const expenses = await Expense.find().sort({ date: -1, _id: -1 });
  res.status(200).json(expenses);
});

// POST /api/expenses  { description, amount, paidBy }
router.post("/", async (req, res) => {
  const { error, data } = await validate(req.body);
  if (error) return res.status(400).json({ error });
  const expense = await Expense.create(data);
  res.status(201).json(expense);
});

// PUT /api/expenses/:id
router.put("/:id", validateId, async (req, res) => {
  const { error, data } = await validate(req.body, { partial: true });
  if (error) return res.status(400).json({ error });
  const expense = await Expense.findByIdAndUpdate(req.params.id, data, { new: true });
  if (!expense) return res.status(404).json({ error: "Expense not found." });
  res.status(200).json(expense);
});

// DELETE /api/expenses/:id
router.delete("/:id", validateId, async (req, res) => {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) return res.status(404).json({ error: "Expense not found." });
  res.status(200).json({ message: "Expense deleted." });
});

export default router;
