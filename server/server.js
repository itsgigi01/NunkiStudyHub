import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./src/database/connection.js";
import authRoutes from "./src/routes/authRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import subjectRoutes from "./src/routes/subjectRoutes.js";
import taskRoutes from "./src/routes/taskRoutes.js";
import commentRoutes from "./src/routes/commentRoutes.js";
import pomodoroRoutes from "./src/routes/pomodoroRoutes.js";
import { errorMiddleware } from "./src/middlewares/errorMiddleware.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ success: true, data: { status: "ok", env: process.env.NODE_ENV || "development" } }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/pomodoros", pomodoroRoutes);

app.use(errorMiddleware);

const port = process.env.PORT || 4000;
connectDB().then(() => {
  app.listen(port, () => console.log(`Servidor funcionando en http://localhost:${port}`));
});
