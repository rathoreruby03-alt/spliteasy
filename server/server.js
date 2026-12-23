
import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import authRoutes from "./routes/auth.js";
import groupRoutes from "./routes/group.js";
import groupExpenseRoutes from "./routes/groupExpenses.js";

const app = express();
const PORT = process.env.PORT || 5000;
app.use(express.json());
const allowedOrigins = [
  "https://spliteasy-nine-inky.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.error("Blocked by CORS:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
  })
);
// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Group routes
app.use("/api/groups", groupRoutes);

// Group expense routes
app.use("/api/groups", groupExpenseRoutes);

// Route not found
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found." });
});

// Error handler
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body." });
  }

  if (err.code === 11000) {
    return res.status(400).json({
      error: "An account with this email already exists.",
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      error: Object.values(err.errors)[0].message,
    });
  }

  console.error(err);

  res.status(500).json({
    error: "Something went wrong on the server.",
  });
});

// Start server
async function start() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Check your server/.env file.");
    process.exit(1);
  }

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing. Add it to server/.env.");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    app.listen(PORT, () => {
      console.log(`API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  }
}

start();
