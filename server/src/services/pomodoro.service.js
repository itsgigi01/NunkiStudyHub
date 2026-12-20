import { PomodoroSession } from "../models/PomodoroSession.js";
import { AppError } from "../utils/AppError.js";

const DEFAULT_TZ = "America/Argentina/Buenos_Aires";

const localDate = (tz) => {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    throw new AppError("Zona horaria inválida", 400);
  }
};

const shiftDay = (date, delta) => {
  const d = new Date(`${date}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
};

export const getStats = async (userId, { range = "7d", tz = DEFAULT_TZ } = {}) => {
  const days = range === "30d" ? 30 : 7;
  const todayStr = localDate(tz);
  const fromDate = shiftDay(todayStr, -(days - 1));

  const rows = await PomodoroSession.aggregate([
    { $match: { user: userId, type: "focus", completed: true, startedAt: { $gte: new Date(Date.now() - 31 * 86400000) } } },
    { $lookup: { from: "tasks", localField: "task", foreignField: "_id", as: "taskDoc" } },
    { $unwind: { path: "$taskDoc", preserveNullAndEmptyArrays: true } },
    { $lookup: { from: "subjects", localField: "taskDoc.subject", foreignField: "_id", as: "subjectDoc" } },
    { $unwind: { path: "$subjectDoc", preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: "%Y-%m-%d", date: "$startedAt", timezone: tz } },
          subject: "$subjectDoc._id",
        },
        name: { $first: "$subjectDoc.name" },
        color: { $first: "$subjectDoc.color" },
        sessions: { $sum: 1 },
        minutes: { $sum: "$durationMin" },
      },
    },
    { $sort: { "_id.date": 1 } },
  ]);

  const allDays = new Map();
  const ranged = new Map();
  const bySubject = new Map();

  for (const row of rows) {
    const date = row._id.date;
    const addDay = (target) => {
      const entry = target.get(date) || { date, sessions: 0, minutes: 0 };
      entry.sessions += row.sessions;
      entry.minutes += row.minutes;
      target.set(date, entry);
    };
    addDay(allDays);
    if (date >= fromDate) {
      addDay(ranged);
      if (row._id.subject) {
        const key = String(row._id.subject);
        const entry = bySubject.get(key) || { subject: row.name || "Sin materia", color: row.color || "#5B7F6B", minutes: 0 };
        entry.minutes += row.minutes;
        bySubject.set(key, entry);
      }
    }
  }

  const activeDays = new Set([...allDays.values()].filter((d) => d.sessions > 0).map((d) => d.date));
  let cursor = activeDays.has(todayStr) ? todayStr : shiftDay(todayStr, -1);
  let streak = 0;
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }

  return {
    today: ranged.get(todayStr) ? { sessions: ranged.get(todayStr).sessions, minutes: ranged.get(todayStr).minutes } : { sessions: 0, minutes: 0 },
    byDay: [...ranged.values()].sort((a, b) => a.date.localeCompare(b.date)),
    bySubject: [...bySubject.values()].sort((a, b) => b.minutes - a.minutes),
    streak,
  };
};
