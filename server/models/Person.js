import mongoose from "mongoose";

const personSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 30 },
  },
  { timestamps: true }
);

// Case-insensitive uniqueness ("aman" and "Aman" are the same person)
personSchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

export default mongoose.model("Person", personSchema);
