import mongoose from "mongoose";

const subtaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  done: { type: Boolean, default: false },
}, { _id: true });

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  status: { type: String, enum: ["todo", "in_progress", "done"], default: "todo" },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  type: { type: String, enum: ["tp", "parcial", "lectura", "estudio"], default: "estudio" },
  dueDate: { type: Date },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  subtasks: { type: [subtaskSchema], default: [] },
  estimatedMin: { type: Number, min: 0 },
  pomodorosDone: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

taskSchema.index({ owner: 1, dueDate: 1 });
taskSchema.index({ subject: 1, status: 1 });
taskSchema.index({ subject: 1, dueDate: 1 });

export const Task = mongoose.model("Task", taskSchema);
