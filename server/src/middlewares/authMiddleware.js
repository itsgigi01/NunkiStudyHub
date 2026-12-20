import { AppError } from "../utils/AppError.js";
import { verifyToken } from "../utils/jwt.js";
import { User } from "../models/User.js";
import { Subject } from "../models/Subject.js";

// Memoria de corta vida: evita repetir en cada petición las dos consultas (usuario y materias accesibles).
// Se vacía cuando cambia algo que las afecta (ver clearAuthCache) y vence sola a los 30 segundos.
const CACHE_TTL_MS = 30_000;
const CACHE_MAX = 500;
const authCache = new Map();

export const clearAuthCache = () => authCache.clear();

export const authMiddleware = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new AppError("No autorizado", 401);
    const payload = verifyToken(token);
    const key = String(payload.id);
    const hit = authCache.get(key);
    let user;
    let subjectIds;
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      ({ user, subjectIds } = hit);
    } else {
      // Las dos consultas van en paralelo: un solo viaje de red a Atlas.
      [user, subjectIds] = await Promise.all([
        User.findById(payload.id).select("-password").lean(),
        Subject.distinct("_id", { $or: [{ owner: payload.id }, { members: payload.id }] }),
      ]);
      if (!user) throw new AppError("No autorizado", 401);
      if (authCache.size >= CACHE_MAX) authCache.clear();
      authCache.set(key, { user, subjectIds, at: Date.now() });
    }
    req.user = user;
    req.subjectIds = subjectIds;
    next();
  } catch (err) {
    next(err.status ? err : new AppError("No autorizado", 401));
  }
};
