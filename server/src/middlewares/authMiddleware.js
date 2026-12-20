import { AppError } from "../utils/AppError.js";
import { verifyToken } from "../utils/jwt.js";
import { User } from "../models/User.js";
import { Subject } from "../models/Subject.js";

export const authMiddleware = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new AppError("No autorizado", 401);
    const payload = verifyToken(token);
    // Las dos consultas van en paralelo: un solo viaje de red a Atlas.
    const [user, subjectIds] = await Promise.all([
      User.findById(payload.id).select("-password").lean(),
      Subject.distinct("_id", { $or: [{ owner: payload.id }, { members: payload.id }] }),
    ]);
    if (!user) throw new AppError("No autorizado", 401);
    req.user = user;
    req.subjectIds = subjectIds;
    next();
  } catch (err) {
    next(err.status ? err : new AppError("No autorizado", 401));
  }
};
