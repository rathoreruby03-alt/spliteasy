import { Router } from "express";
import Person from "../models/Person.js";
import Expense from "../models/Expense.js";
import { validateId } from "../middleware/validateId.js";

const router = Router();
const MAX_PEOPLE = 6;
const collation = { locale: "en", strength: 2 };

// GET /api/people
router.get("/", async (req, res) => {
  const people = await Person.find().sort({ createdAt: 1 });
  res.status(200).json(people);
});

// POST /api/people  { name }
router.post("/", async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  if (!name) return res.status(400).json({ error: "Name is required." });
  if (name.length > 30) return res.status(400).json({ error: "Name must be 30 characters or fewer." });

  if (await Person.findOne({ name }).collation(collation)) {
    return res.status(400).json({ error: `"${name}" is already in the group.` });
  }
  if ((await Person.countDocuments()) >= MAX_PEOPLE) {
    return res.status(400).json({ error: `A group can have at most ${MAX_PEOPLE} people.` });
  }

  const person = await Person.create({ name });
  res.status(201).json(person);
});

// DELETE /api/people/:id  (also deletes that person's expenses)
router.delete("/:id", validateId, async (req, res) => {
  const person = await Person.findByIdAndDelete(req.params.id);
  if (!person) return res.status(404).json({ error: "Person not found." });

  const { deletedCount } = await Expense.deleteMany({ paidBy: person.name });
  res.status(200).json({ message: `${person.name} removed.`, deletedExpenses: deletedCount });
});

export default router;
