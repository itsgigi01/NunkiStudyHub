import jwt from "jsonwebtoken";

// Se lee una sola vez, al cargar el módulo (o sea, al arrancar el servidor). Sin valor por defecto:
// si falta, el servidor no inicia en lugar de firmar tokens con una clave conocida.
const JWT_SECRET = process.env.JWT_SECRET?.trim();
if (!JWT_SECRET) {
  throw new Error("Falta la variable de entorno JWT_SECRET");
}

export const signToken = (id) =>
  jwt.sign({ id }, JWT_SECRET, { expiresIn: "1d" });

export const verifyToken = (token) =>
  jwt.verify(token, JWT_SECRET);
