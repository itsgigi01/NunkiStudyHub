import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { listTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask } from "../controllers/task.controller.js";
import { listComments, createComment } from "../controllers/comment.controller.js";

const router = Router();
router.use(authMiddleware);
router.get("/", listTasks);
router.get("/:id", getTask);
router.get("/:id/comments", listComments);
router.post("/:id/comments", createComment);
router.post("/", createTask);
router.put("/:id", updateTask);
router.patch("/:id/status", updateTaskStatus);
router.delete("/:id", deleteTask);
export default router;
