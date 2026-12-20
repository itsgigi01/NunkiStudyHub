import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
  task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, trim: true },
}, { timestamps: true });

commentSchema.index({ task: 1, createdAt: 1 });

export const Comment = mongoose.model("Comment", commentSchema);
