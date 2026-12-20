import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { listSubjects, getSubject, createSubject, updateSubject, deleteSubject } from "../controllers/subject.controller.js";

const router = Router();
router.use(authMiddleware);
router.get("/", listSubjects);
router.get("/:id", getSubject);
router.post("/", createSubject);
router.put("/:id", updateSubject);
router.delete("/:id", deleteSubject);
export default router;
