import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { signToken } from "../utils/jwt.js";

export const safeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  avatar: u.avatar,
  settings: u.settings,
  playlists: u.playlists,
});

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) throw new AppError("Nombre, correo y contraseña son obligatorios", 400);
    if (String(password).length < 6) throw new AppError("La contraseña debe tener al menos 6 caracteres", 400);
    const normalized = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new AppError("Ingresá un correo válido", 400);
    if (await User.findOne({ email: normalized })) throw new AppError("El correo ya está registrado", 409);
    const user = await User.create({ name: String(name).trim(), email: normalized, password });
    const token = signToken(user._id);
    res.status(201).json({ success: true, data: { token, user: safeUser(user) } });
  } catch (err) { next(err); }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError("Correo y contraseña son obligatorios", 400);
    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || !(await user.comparePassword(password))) throw new AppError("Credenciales inválidas", 401);
    const token = signToken(user._id);
    res.json({ success: true, data: { token, user: safeUser(user) } });
  } catch (err) { next(err); }
};

export const me = async (req, res) => {
  res.json({ success: true, data: safeUser(req.user) });
};
