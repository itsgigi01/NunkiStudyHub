import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { createSession, stats } from "../controllers/pomodoro.controller.js";

const router = Router();
router.use(authMiddleware);
router.get("/stats", stats);
router.post("/", createSession);
export default router;
