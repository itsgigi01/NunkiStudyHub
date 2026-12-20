import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  color: { type: String, default: "#D9573B", trim: true },
  icon: { type: String, default: "", trim: true },
  professor: { type: String, default: "", trim: true },
  term: { type: String, default: "", trim: true },
  schedule: { type: String, default: "", trim: true },
  room: { type: String, default: "", trim: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
}, { timestamps: true });

subjectSchema.index({ owner: 1 });
subjectSchema.index({ members: 1 });

export const Subject = mongoose.model("Subject", subjectSchema);
