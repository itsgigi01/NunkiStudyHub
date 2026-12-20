import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { updateMe, changePassword, listPlaylists, addPlaylist, removePlaylist } from "../controllers/user.controller.js";

const router = Router();
router.use(authMiddleware);
router.patch("/me", updateMe);
router.patch("/me/password", changePassword);
router.get("/me/playlists", listPlaylists);
router.post("/me/playlists", addPlaylist);
router.delete("/me/playlists/:id", removePlaylist);
export default router;
