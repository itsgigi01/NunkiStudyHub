import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./connection.js";
import { Subject } from "../models/Subject.js";
import { Task } from "../models/Task.js";
import { Comment } from "../models/Comment.js";
import { PomodoroSession } from "../models/PomodoroSession.js";

const run = async () => {
  await connectDB();

  const subjectIds = (await Subject.find({}, "_id")).map((s) => s._id);
  const orphanTasks = await Task.find(
    { $or: [{ subject: null }, { subject: { $exists: false } }, { subject: { $nin: subjectIds } }] },
    "_id",
  );
  const taskIds = orphanTasks.map((t) => t._id);

  const comments = taskIds.length
    ? (await Comment.deleteMany({ task: { $in: taskIds } })).deletedCount
    : 0;
  const sessions = taskIds.length
    ? (await PomodoroSession.updateMany({ task: { $in: taskIds } }, { $unset: { task: "" } })).modifiedCount
    : 0;
  const tasks = taskIds.length
    ? (await Task.deleteMany({ _id: { $in: taskIds } })).deletedCount
    : 0;

  console.log("Limpieza de huérfanos completada:");
  console.log(`  tareas eliminadas: ${tasks}`);
  console.log(`  comentarios eliminados: ${comments}`);
  console.log(`  sesiones desvinculadas: ${sessions}`);

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
