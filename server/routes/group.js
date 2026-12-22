
import express from "express";
import mongoose from "mongoose";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import auth from "../middleware/auth.js";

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
