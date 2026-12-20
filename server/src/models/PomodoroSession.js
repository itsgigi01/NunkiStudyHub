import mongoose from "mongoose";

const pomodoroSessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  task: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
  type: { type: String, enum: ["focus", "short_break", "long_break"], required: true },
  durationMin: { type: Number, required: true, min: 1 },
  completed: { type: Boolean, default: false },
  startedAt: { type: Date, default: Date.now },
});

pomodoroSessionSchema.index({ user: 1, startedAt: 1 });

export const PomodoroSession = mongoose.model("PomodoroSession", pomodoroSessionSchema);
