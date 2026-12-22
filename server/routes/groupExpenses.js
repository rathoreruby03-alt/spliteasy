
import express from "express";
import mongoose from "mongoose";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import auth from "../middleware/auth.js";

const router = express.Router();

router.use(auth);

// Check group ownership before accessing its expenses.
async function getOwnedGroup(groupId, userId) {
  if (!mongoose.isValidObjectId(groupId)) return null;

  return Group.findOne({
    _id: groupId,
    owner: userId,
  });
}

// GET EXPENSES OF A GROUP
router.get("/:groupId/expenses", async (req, res) => {
  const group = await getOwnedGroup(req.params.groupId, req.user._id);

  if (!group) {
    return res.status(404).json({ error: "Group not found." });
  }

  const expenses = await Expense.find({ group: group._id })
    .sort({ date: -1 });

  res.json(expenses);
});

// ADD EXPENSE
router.post("/:groupId/expenses", async (req, res) => {
  const group = await getOwnedGroup(req.params.groupId, req.user._id);

  if (!group) {
    return res.status(404).json({ error: "Group not found." });
  }

  const { description, amount, paidBy, date } = req.body;

  if (!description || !description.trim()) {
    return res.status(400).json({ error: "Description is required." });
  }

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: "Amount must be a positive number." });
  }

  if (
    typeof paidBy !== "string" ||
    !group.members.some((member) => member.toLowerCase() === paidBy.trim().toLowerCase())
  ) {
    return res.status(400).json({
      error: "The person who paid must be a member of this group.",
    });
  }

  const expense = await Expense.create({
    group: group._id,
    description: description.trim(),
    amount,
    paidBy: group.members.find(
      (member) => member.toLowerCase() === paidBy.trim().toLowerCase()
    ),
    ...(date ? { date } : {}),
  });

  res.status(201).json(expense);
});

// UPDATE EXPENSE
router.put("/:groupId/expenses/:expenseId", async (req, res) => {
  const group = await getOwnedGroup(req.params.groupId, req.user._id);

  if (!group) {
    return res.status(404).json({ error: "Group not found." });
  }

  if (!mongoose.isValidObjectId(req.params.expenseId)) {
    return res.status(404).json({ error: "Expense not found." });
  }

  const expense = await Expense.findOne({
    _id: req.params.expenseId,
    group: group._id,
  });

  if (!expense) {
    return res.status(404).json({ error: "Expense not found." });
  }

  const { description, amount, paidBy, date } = req.body;

  if (description !== undefined) {
    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ error: "Description cannot be empty." });
    }
    expense.description = description.trim();
  }

  if (amount !== undefined) {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: "Amount must be a positive number." });
    }
    expense.amount = amount;
  }

  if (paidBy !== undefined) {
    if (
      typeof paidBy !== "string" ||
      !group.members.some((member) => member.toLowerCase() === paidBy.trim().toLowerCase())
    ) {
      return res.status(400).json({
        error: "The person who paid must be a member of this group.",
      });
    }

    expense.paidBy = group.members.find(
      (member) => member.toLowerCase() === paidBy.trim().toLowerCase()
    );
  }

  if (date !== undefined) {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: "Invalid expense date." });
    }
    expense.date = parsedDate;
  }

  await expense.save();

  res.json(expense);
});

// DELETE EXPENSE
router.delete("/:groupId/expenses/:expenseId", async (req, res) => {
  const group = await getOwnedGroup(req.params.groupId, req.user._id);

  if (!group) {
    return res.status(404).json({ error: "Group not found." });
  }

  if (!mongoose.isValidObjectId(req.params.expenseId)) {
    return res.status(404).json({ error: "Expense not found." });
  }

  const expense = await Expense.findOneAndDelete({
    _id: req.params.expenseId,
    group: group._id,
  });

  if (!expense) {
    return res.status(404).json({ error: "Expense not found." });
  }

  res.json({ message: "Expense deleted successfully." });
});

export default router;
