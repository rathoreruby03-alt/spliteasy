
import express from "express";
import mongoose from "mongoose";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import auth from "../middleware/auth.js";
import { calculateSettlements } from "../utils/settlements.js";

const router = express.Router();

// All group routes require authentication.
router.use(auth);

// GET ALL GROUPS OWNED BY LOGGED-IN USER
router.get("/", async (req, res) => {
  const groups = await Group.find({ owner: req.user._id })
    .sort({ createdAt: -1 });

  res.json(groups);
});

// CREATE A GROUP
router.post("/", async (req, res) => {
  const { name, members } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Group name is required." });
  }

  if (!Array.isArray(members)) {
    return res.status(400).json({ error: "Members must be a list of names." });
  }

  const cleanMembers = [
    ...new Set(
      members
        .filter((member) => typeof member === "string")
        .map((member) => member.trim())
        .filter(Boolean)
    ),
  ];

  if (cleanMembers.length < 2 || cleanMembers.length > 6) {
    return res.status(400).json({
      error: "A group must have between 2 and 6 members.",
    });
  }

  const group = await Group.create({
    name: name.trim(),
    members: cleanMembers,
    owner: req.user._id,
  });

  res.status(201).json(group);
});

// GET SETTLEMENTS FOR A GROUP
router.get("/:id/settlements", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Group not found." });
  }

  const group = await Group.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!group) {
    return res.status(404).json({ error: "Group not found." });
  }

  const expenses = await Expense.find({ group: group._id });

  const totalSpentInPaise = expenses.reduce(
    (total, expense) =>
      total + Math.round(Number(expense.amount) * 100),
    0
  );

  const baseShare = Math.floor(
    totalSpentInPaise / group.members.length
  );

  const remainder = totalSpentInPaise % group.members.length;

  const balances = group.members.map((member, index) => {
    const shareInPaise =
      baseShare + (index < remainder ? 1 : 0);

    const paidInPaise = expenses
      .filter(
        (expense) =>
          expense.paidBy.trim().toLowerCase() ===
          member.trim().toLowerCase()
      )
      .reduce(
        (total, expense) =>
          total + Math.round(Number(expense.amount) * 100),
        0
      );

    return {
      member,
      paid: paidInPaise / 100,
      share: shareInPaise / 100,
      balance: (paidInPaise - shareInPaise) / 100,
    };
  });

  const payments = calculateSettlements(
    group.members,
    expenses.map((expense) => ({
      amount: expense.amount,
      paidBy: expense.paidBy,
    }))
  );

  res.json({
    groupId: group._id,
    groupName: group.name,
    totalSpent: totalSpentInPaise / 100,
    sharePerPerson:
      group.members.length > 0
        ? Number(
            (totalSpentInPaise / 100 / group.members.length).toFixed(2)
          )
        : 0,
    balances,
    payments,
  });
});

// DELETE A GROUP AND ITS EXPENSES
router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Group not found." });
  }

  const group = await Group.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });

  if (!group) {
    return res.status(404).json({ error: "Group not found." });
  }

  await Expense.deleteMany({ group: group._id });
  await group.deleteOne();

  res.json({ message: "Group and its expenses deleted successfully." });
});

export default router;
