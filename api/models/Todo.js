const mongoose = require("mongoose");

// Schema = the shape + validation rules of a task document
const todoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [1, "Title cannot be empty"],
      maxlength: [120, "Title must be 120 characters or less"],
    },
    description: { type: String, trim: true, maxlength: [500, "Description must be 500 characters or less"], default: "" },
    completed: { type: Boolean, default: false },
    priority: { type: String, enum: { values: ["low", "medium", "high"], message: "Priority must be low, medium or high" }, default: "medium" },
    dueDate: { type: Date, default: null },
    category: { type: String, enum: { values: ["Work", "Personal", "Study", "Health", "Other"], message: "Invalid category" }, default: "Personal" },
  },
  { timestamps: true } // adds createdAt + updatedAt automatically
);

module.exports = mongoose.model("Todo", todoSchema);
