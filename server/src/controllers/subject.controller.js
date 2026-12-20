import mongoose from "mongoose";
import { Subject } from "../models/Subject.js";
import { Task } from "../models/Task.js";
import { Comment } from "../models/Comment.js";
import { PomodoroSession } from "../models/PomodoroSession.js";
import { AppError } from "../utils/AppError.js";
import { clearAuthCache } from "../middlewares/authMiddleware.js";

const canSee = (userId) => ({ $or: [{ owner: userId }, { members: userId }] });
const toId = (value) => {
  if (!mongoose.isValidObjectId(value)) throw new AppError("Invalid id", 400);
  return new mongoose.Types.ObjectId(String(value));
};

// Una sola agregación trae las materias visibles con su progreso calculado.
const subjectsWithProgress = async (match) => {
  const rows = await Subject.aggregate([
    { $match: match },
    { $sort: { createdAt: 1, _id: 1 } },
    {
      $lookup: {
        from: "tasks",
        localField: "_id",
        foreignField: "subject",
        pipeline: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              done: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
            },
          },
        ],
        as: "taskStats",
      },
    },
  ]);
  return rows.map(({ taskStats, ...subject }) => {
    const total = taskStats[0]?.total || 0;
    const done = taskStats[0]?.done || 0;
    return { ...subject, pendingCount: total - done, progress: total ? Math.round((done / total) * 100) : 0 };
  });
};

export const listSubjects = async (req, res, next) => {
  try {
    const subjects = await subjectsWithProgress(canSee(req.user._id));
    res.json({ success: true, data: subjects });
  } catch (err) { next(err); }
};

export const getSubject = async (req, res, next) => {
  try {
    const [result] = await subjectsWithProgress({ _id: toId(req.params.id), ...canSee(req.user._id) });
    if (!result) throw new AppError("Materia no encontrada", 404);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

export const createSubject = async (req, res, next) => {
  try {
    const { name, color, icon, professor, term, schedule, room, members } = req.body;
    if (!name || !String(name).trim()) throw new AppError("El nombre es obligatorio", 400);
    const subject = await Subject.create({
      name: String(name).trim(), color, icon, professor, term, schedule, room, members: members || [], owner: req.user._id,
    });
    clearAuthCache();
    res.status(201).json({ success: true, data: subject });
  } catch (err) { next(err); }
};

export const updateSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, ...canSee(req.user._id) });
    if (!subject) throw new AppError("Materia no encontrada", 404);
    for (const field of ["name", "color", "icon", "professor", "term", "schedule", "room", "members"]) {
      if (req.body[field] !== undefined) subject[field] = req.body[field];
    }
    await subject.save();
    clearAuthCache();
    res.json({ success: true, data: subject });
  } catch (err) { next(err); }
};

export const deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, ...canSee(req.user._id) });
    if (!subject) throw new AppError("Materia no encontrada", 404);

    const taskIds = (await Task.find({ subject: subject._id }, "_id").lean()).map((t) => t._id);
    if (taskIds.length) {
      await Promise.all([
        Comment.deleteMany({ task: { $in: taskIds } }),
        PomodoroSession.updateMany({ task: { $in: taskIds } }, { $unset: { task: "" } }),
        Task.deleteMany({ subject: subject._id }),
      ]);
    }
    await subject.deleteOne();
    clearAuthCache();

    res.json({ success: true, data: { message: "Materia eliminada" } });
  } catch (err) { next(err); }
};
