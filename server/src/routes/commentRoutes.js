import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { deleteComment } from "../controllers/comment.controller.js";

const router = Router();
router.use(authMiddleware);
router.delete("/:id", deleteComment);
export default router;
