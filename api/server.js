require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const todoRoutes = require("./routes/todoRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: allow only the origins listed in .env ("*" = everyone)
const origins = (process.env.CORS_ORIGIN || "*").split(",").map((o) => o.trim());
app.use(cors({ origin: origins.includes("*") ? true : origins }));
app.use(express.json({ limit: "10kb" })); // parse JSON bodies, small limit for safety

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/todos", todoRoutes);
app.use(express.static(path.join(__dirname, "../frontend")));

// 404 + malformed JSON handlers with the same JSON error shape
app.use((req, res) => res.status(404).json({ success: false, message: "Route not found" }));
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ success: false, message: "Invalid JSON body" });
  console.error(err);
  res.status(500).json({ success: false, message: "Server error" });
});

if (!process.env.MONGODB_URI) {
  console.error("Missing MONGODB_URI in .env");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB Atlas");
    app.listen(PORT, () => console.log(`API running on port ${PORT}`));
  })
  .catch((err) => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
