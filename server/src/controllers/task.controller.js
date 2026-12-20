import mongoose from "mongoose";
import { Task } from "../models/Task.js";
import { Comment } from "../models/Comment.js";
import { PomodoroSession } from "../models/PomodoroSession.js";
import { AppError } from "../utils/AppError.js";

const STATUSES = ["todo", "in_progress", "done"];
const PRIORITIES = ["low", "medium", "high"];
const TYPES = ["tp", "parcial", "lectura", "estudio"];

const dayStart = (value) => new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value);
const dayEnd = (value) => new Date(value.length === 10 ? `${value}T23:59:59.999Z` : value);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const toId = (value) => {
  if (!mongoose.isValidObjectId(value)) throw new AppError("Invalid id", 400);
  return new mongoose.Types.ObjectId(String(value));
};

const parseDueDate = (value) => {
  if (value === null || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new AppError("Fecha inválida", 400);
  return date;
};

const parseMinutes = (value) => {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new AppError("Tiempo estimado inválido", 400);
  return Math.round(n);
};

const ownedOrMember = (userId, subjectIds) => ({ $or: [{ owner: userId }, { subject: { $in: subjectIds } }] });

// Proyecta la tarea con la materia populada (solo name/color/icon) en una sola consulta.
const withSubjectLookup = [
  { $lookup: { from: "subjects", localField: "subject", foreignField: "_id", as: "subjectDoc" } },
  {
    $addFields: {
      subject: {
        $cond: [
          { $gt: [{ $size: "$subjectDoc" }, 0] },
          {
            _id: { $first: "$subjectDoc._id" },
            name: { $first: "$subjectDoc.name" },
            color: { $first: "$subjectDoc.color" },
            icon: { $first: "$subjectDoc.icon" },
          },
          null,
        ],
      },
    },
  },
  { $project: { subjectDoc: 0 } },
];

export const listTasks = async (req, res, next) => {
  try {
    const match = ownedOrMember(req.user._id, req.subjectIds);

    if (req.query.subject) match.subject = toId(req.query.subject);
    if (req.query.status) {
      if (!STATUSES.includes(req.query.status)) throw new AppError("Estado inválido", 400);
      match.status = req.query.status;
    }
    if (req.query.from || req.query.to) {
      match.dueDate = {};
      if (req.query.from) {
        const date = dayStart(String(req.query.from));
        if (Number.isNaN(date.getTime())) throw new AppError("Fecha inválida", 400);
        match.dueDate.$gte = date;
      }
      if (req.query.to) {
        const date = dayEnd(String(req.query.to));
        if (Number.isNaN(date.getTime())) throw new AppError("Fecha inválida", 400);
        match.dueDate.$lte = date;
      }
    }
    if (req.query.q && String(req.query.q).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), "i");
      match.$and = [{ $or: [{ title: regex }, { description: regex }] }];
    }

    const tasks = await Task.aggregate([
      { $match: match },
      { $sort: { dueDate: 1, createdAt: -1 } },
      ...withSubjectLookup,
    ]);
    res.json({ success: true, data: tasks });
  } catch (err) { next(err); }
};

export const getTask = async (req, res, next) => {
  try {
    const [task] = await Task.aggregate([
      { $match: { _id: toId(req.params.id), ...ownedOrMember(req.user._id, req.subjectIds) } },
      ...withSubjectLookup,
    ]);
    if (!task) throw new AppError("Tarea no encontrada", 404);
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
};

export const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, type, dueDate, subject, subtasks, estimatedMin } = req.body;
    if (!title || !String(title).trim()) throw new AppError("El título es obligatorio", 400);
    if (!subject) throw new AppError("La materia es obligatoria", 400);
    const ids = req.subjectIds;
    if (!ids.map(String).includes(String(subject))) throw new AppError("Materia no encontrada", 404);
    if (status && !STATUSES.includes(status)) throw new AppError("Estado inválido", 400);
    if (priority && !PRIORITIES.includes(priority)) throw new AppError("Prioridad inválida", 400);
    if (type && !TYPES.includes(type)) throw new AppError("Tipo inválido", 400);

    const task = await Task.create({
      title: String(title).trim(), description, status, priority, type, estimatedMin: parseMinutes(estimatedMin),
      dueDate: dueDate ? parseDueDate(dueDate) : undefined,
      subject, owner: req.user._id, subtasks: subtasks || [],
    });
    res.status(201).json({ success: true, data: task });
  } catch (err) { next(err); }
};

export const updateTask = async (req, res, next) => {
  try {
    const ids = req.subjectIds;
    const task = await Task.findOne({ _id: req.params.id, ...ownedOrMember(req.user._id, ids) });
    if (!task) throw new AppError("Tarea no encontrada", 404);

    for (const field of ["title", "description", "status", "priority", "type"]) {
      if (req.body[field] === undefined) continue;
      if (field === "status" && !STATUSES.includes(req.body[field])) throw new AppError("Estado inválido", 400);
      if (field === "priority" && !PRIORITIES.includes(req.body[field])) throw new AppError("Prioridad inválida", 400);
      if (field === "type" && !TYPES.includes(req.body[field])) throw new AppError("Tipo inválido", 400);
      if (field === "title") {
        if (typeof req.body.title !== "string" || !req.body.title.trim()) throw new AppError("El título es obligatorio", 400);
        task.title = req.body.title.trim();
        continue;
      }
      task[field] = req.body[field];
    }
    if (req.body.estimatedMin !== undefined) task.estimatedMin = parseMinutes(req.body.estimatedMin);
    if (req.body.dueDate !== undefined) task.dueDate = parseDueDate(req.body.dueDate);
    if (req.body.subject !== undefined) {
      if (!ids.map(String).includes(String(req.body.subject))) throw new AppError("Materia no encontrada", 404);
      task.subject = req.body.subject;
    }
    if (Array.isArray(req.body.subtasks)) {
      task.subtasks = req.body.subtasks.map((s) => {
        if (!s || !String(s.title || "").trim()) throw new AppError("Las subtareas necesitan un título", 400);
        const item = { title: String(s.title).trim(), done: !!s.done };
        if (s._id) item._id = s._id;
        return item;
      });
    }
    await task.save();
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
};

export const updateTaskStatus = async (req, res, next) => {
  try {
    if (!STATUSES.includes(req.body.status)) throw new AppError("Estado inválido", 400);
    const task = await Task.findOneAndUpdate(
      { _id: toId(req.params.id), ...ownedOrMember(req.user._id, req.subjectIds) },
      { $set: { status: req.body.status } },
      { new: true, runValidators: true },
    );
    if (!task) throw new AppError("Tarea no encontrada", 404);
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
};

export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: toId(req.params.id), ...ownedOrMember(req.user._id, req.subjectIds) });
    if (!task) throw new AppError("Tarea no encontrada", 404);
    await Promise.all([
      Comment.deleteMany({ task: task._id }),
      PomodoroSession.updateMany({ task: task._id }, { $unset: { task: "" } }),
      task.deleteOne(),
    ]);
    res.json({ success: true, data: { message: "Tarea eliminada" } });
  } catch (err) { next(err); }
};
