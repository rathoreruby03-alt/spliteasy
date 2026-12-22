import mongoose from "mongoose";

// Any malformed id can never exist, so treat it as 404 instead of crashing.
export function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Not found: invalid id." });
  }
  next();
}
