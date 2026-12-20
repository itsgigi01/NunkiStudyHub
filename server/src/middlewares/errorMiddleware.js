import { AppError } from "../utils/AppError.js";

export const errorMiddleware = (err, _req, res, _next) => {
  if (err.name === "ValidationError") {
    const msg = Object.values(err.errors).map((e) => e.message).join(", ");
    return res.status(400).json({ success: false, message: msg });
  }
  if (err.name === "CastError") return res.status(400).json({ success: false, message: "Invalid id" });
  if (err.code === 11000) return res.status(409).json({ success: false, message: "Duplicate value" });
  const status = err instanceof AppError ? err.status : 500;
  const message = err.message || "Internal server error";
  res.status(status).json({ success: false, message });
};
