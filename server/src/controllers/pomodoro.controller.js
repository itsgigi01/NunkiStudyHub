import { PomodoroSession } from "../models/PomodoroSession.js";
import { Task } from "../models/Task.js";
import { AppError } from "../utils/AppError.js";
import { getStats } from "../services/pomodoro.service.js";

const TYPES = ["focus", "short_break", "long_break"];

export const createSession = async (req, res, next) => {
  try {
    const { task, type, durationMin, completed, startedAt } = req.body;
    if (!TYPES.includes(type)) throw new AppError("Tipo de sesión inválido", 400);
    const minutes = Number(durationMin);
    if (!Number.isInteger(minutes) || minutes < 1) throw new AppError("Duración inválida", 400);

    if (task) {
      const ownTask = await Task.findOne({
        _id: task,
        $or: [{ owner: req.user._id }, { subject: { $in: req.subjectIds } }],
      }).select("_id").lean();
      if (!ownTask) throw new AppError("Tarea no encontrada", 404);
    }
    let start = new Date();
    if (startedAt) {
      start = new Date(startedAt);
      if (Number.isNaN(start.getTime())) throw new AppError("Fecha inválida", 400);
    }

    const writes = [
      PomodoroSession.create({
        user: req.user._id, task, type, durationMin: minutes,
        completed: !!completed, startedAt: start,
      }),
    ];
    if (type === "focus" && completed && task) writes.push(Task.updateOne({ _id: task }, { $inc: { pomodorosDone: 1 } }));
    const [session] = await Promise.all(writes);
    res.status(201).json({ success: true, data: session });
  } catch (err) { next(err); }
};

export const stats = async (req, res, next) => {
  try {
    const data = await getStats(req.user._id, { range: req.query.range, tz: req.query.tz });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};
