const express = require("express");
const mongoose = require("mongoose");
const Todo = require("../models/Todo");

const router = express.Router();

// Only these fields may be set by the client (blocks unexpected fields)
const ALLOWED = ["title", "description", "completed", "priority", "dueDate", "category"];
const pick = (body) => Object.fromEntries(Object.entries(body || {}).filter(([k]) => ALLOWED.includes(k)));

// Consistent error response: { success:false, message, errors? }
const fail = (res, status, message, errors) => res.status(status).json({ success: false, message, ...(errors && { errors }) });

// Turn Mongoose validation errors into a friendly 400 response
function handleError(res, err) {
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => e.message);
    return fail(res, 400, errors[0], errors);
  }
  if (err.name === "CastError") return fail(res, 400, `Invalid value for ${err.path}`);
  console.error(err);
  return fail(res, 500, "Server error. Please try again.");
}

// Middleware: reject malformed MongoDB IDs before hitting the database
router.param("id", (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : fail(res, 400, "Invalid task ID")));

// GET /api/todos - all tasks
router.get("/", async (req, res) => {
  try { res.json(await Todo.find().sort({ createdAt: -1 })); } catch (e) { handleError(res, e); }
});

// GET /api/todos/:id - one task
router.get("/:id", async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    todo ? res.json(todo) : fail(res, 404, "Task not found");
  } catch (e) { handleError(res, e); }
});

// POST /api/todos - create
router.post("/", async (req, res) => {
  try { res.status(201).json(await Todo.create(pick(req.body))); } catch (e) { handleError(res, e); }
});

// PUT /api/todos/:id - full update (validators run on update)
router.put("/:id", async (req, res) => {
  try {
    const data = pick(req.body);
    delete data.completed; // completion is changed through PATCH
    const todo = await Todo.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    todo ? res.json(todo) : fail(res, 404, "Task not found");
  } catch (e) { handleError(res, e); }
});

// PATCH /api/todos/:id - set completion status
router.patch("/:id", async (req, res) => {
  try {
    if (typeof req.body.completed !== "boolean") return fail(res, 400, "'completed' must be true or false");
    const todo = await Todo.findByIdAndUpdate(req.params.id, { completed: req.body.completed }, { new: true });
    todo ? res.json(todo) : fail(res, 404, "Task not found");
  } catch (e) { handleError(res, e); }
});

// DELETE /api/todos/:id
router.delete("/:id", async (req, res) => {
  try {
    const todo = await Todo.findByIdAndDelete(req.params.id);
    todo ? res.json({ success: true, message: "Task deleted" }) : fail(res, 404, "Task not found");
  } catch (e) { handleError(res, e); }
});

module.exports = router;
