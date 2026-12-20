import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { safeUser } from "./auth.controller.js";
import { clearAuthCache } from "../middlewares/authMiddleware.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SPOTIFY = /spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?playlist\/[\w-]+/i;

const mergeSettings = (current, input = {}) => {
  const next = { ...current };
  if (input.pomodoro) {
    next.pomodoro = { ...current.pomodoro };
    for (const key of ["focusMin", "shortBreakMin", "longBreakMin", "longBreakEvery"]) {
      if (input.pomodoro[key] === undefined) continue;
      const value = Number(input.pomodoro[key]);
      if (!Number.isInteger(value) || value < 1) throw new AppError("Las duraciones deben ser enteros positivos", 400);
      next.pomodoro[key] = value;
    }
  }
  if (input.theme !== undefined) {
    if (!["light", "dark"].includes(input.theme)) throw new AppError("Tema inválido", 400);
    next.theme = input.theme;
  }
  return next;
};

export const updateMe = async (req, res, next) => {
  try {
    const { name, email, settings } = req.body;
    const user = await User.findById(req.user._id);
    if (name !== undefined) {
      if (!String(name).trim()) throw new AppError("El nombre es obligatorio", 400);
      user.name = String(name).trim();
    }
    if (email !== undefined) {
      const normalized = String(email).trim().toLowerCase();
      if (!EMAIL.test(normalized)) throw new AppError("Correo inválido", 400);
      if (await User.exists({ email: normalized, _id: { $ne: user._id } })) throw new AppError("El correo ya está en uso", 409);
      user.email = normalized;
    }
    if (settings !== undefined) user.settings = mergeSettings(user.settings, settings);
    await user.save();
    clearAuthCache();
    res.json({ success: true, data: safeUser(user) });
  } catch (err) { next(err); }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) throw new AppError("Contraseña actual y nueva son obligatorias", 400);
    if (String(newPassword).length < 6) throw new AppError("La nueva contraseña debe tener al menos 6 caracteres", 400);
    const user = await User.findById(req.user._id);
    if (!(await user.comparePassword(currentPassword))) throw new AppError("La contraseña actual es incorrecta", 400);
    user.password = newPassword;
    await user.save();
    clearAuthCache();
    res.json({ success: true, data: { message: "Contraseña actualizada" } });
  } catch (err) { next(err); }
};

export const listPlaylists = async (req, res) => {
  res.json({ success: true, data: req.user.playlists });
};

export const addPlaylist = async (req, res, next) => {
  try {
    const { name, spotifyUrl } = req.body;
    if (!name || !String(name).trim()) throw new AppError("El nombre es obligatorio", 400);
    if (!spotifyUrl || !SPOTIFY.test(String(spotifyUrl))) throw new AppError("Link de playlist inválido", 400);
    const user = await User.findById(req.user._id);
    user.playlists.push({ name: String(name).trim(), spotifyUrl: String(spotifyUrl).trim() });
    await user.save();
    clearAuthCache();
    res.status(201).json({ success: true, data: user.playlists });
  } catch (err) { next(err); }
};

export const removePlaylist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const playlist = user.playlists.id(req.params.id);
    if (!playlist) throw new AppError("Playlist no encontrada", 404);
    user.playlists.pull(playlist._id);
    await user.save();
    clearAuthCache();
    res.json({ success: true, data: user.playlists });
  } catch (err) { next(err); }
};
