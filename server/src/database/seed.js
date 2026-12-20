import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./connection.js";
import { User } from "../models/User.js";
import { Subject } from "../models/Subject.js";
import { Task } from "../models/Task.js";
import { Comment } from "../models/Comment.js";
import { PomodoroSession } from "../models/PomodoroSession.js";

const drop = async (name) => {
  try { await mongoose.connection.dropCollection(name); }
  catch (err) { if (err.codeName !== "NamespaceNotFound") throw err; }
};

const at = (daysFromToday, hour = 10) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const run = async () => {
  await connectDB();
  for (const collection of ["tasks", "subjects", "comments", "pomodorosessions", "users"]) await drop(collection);

  const [camila, julian, valentina] = await User.create([
    {
      name: "Camila Torres",
      email: "camila@nunki.dev",
      password: "nunki1234",
      settings: { pomodoro: { focusMin: 25, shortBreakMin: 5, longBreakMin: 15, longBreakEvery: 4 }, theme: "light" },
      playlists: [{ name: "Concentración", spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6" }],
    },
    {
      name: "Julián Pérez",
      email: "julian@nunki.dev",
      password: "nunki1234",
      settings: { pomodoro: { focusMin: 30, shortBreakMin: 5, longBreakMin: 20, longBreakEvery: 3 }, theme: "dark" },
      playlists: [],
    },
    {
      name: "Valentina Ríos",
      email: "valentina@nunki.dev",
      password: "nunki1234",
      avatar: "",
      // Tiempos propios: bloques largos de enfoque y descansos más amplios.
      settings: { pomodoro: { focusMin: 45, shortBreakMin: 10, longBreakMin: 30, longBreakEvery: 2 }, theme: "light" },
      playlists: [
        { name: "Lo-fi para programar", spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn" },
        { name: "Piano para estudiar", spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DX7K31D69s4M1" },
      ],
    },
  ]);

  const subjects = await Subject.create([
    { name: "Análisis Matemático", color: "#D9573B", icon: "∑", professor: "Prof. Ruiz", term: "1er cuatrimestre", schedule: "Lunes y miércoles · 08:00", room: "Aula 12", owner: camila._id, members: [julian._id] },
    { name: "Derecho Constitucional", color: "#5B7F6B", icon: "§", professor: "Prof. Vega", term: "1er cuatrimestre", schedule: "Martes · 14:00", room: "Aula 3", owner: camila._id, members: [] },
    { name: "Lengua y Literatura", color: "#9A6A3A", icon: "¶", professor: "Prof. Sosa", term: "1er cuatrimestre", schedule: "Jueves · 10:00", room: "Aula 7", owner: camila._id, members: [] },
    { name: "Historia Argentina", color: "#6B6B9A", icon: "◷", professor: "Prof. López", term: "1er cuatrimestre", schedule: "Viernes · 16:00", room: "Aula 21", owner: julian._id, members: [camila._id] },
  ]);
  const [analisis, derecho, lengua, historia] = subjects;

  const [web, bd, algebra, ingles] = await Subject.create([
    { name: "Programación Web", color: "#D9573B", professor: "Laura Gómez", term: "2do cuatrimestre", schedule: "Martes y jueves · 18:00", room: "Lab 2", owner: valentina._id, members: [] },
    { name: "Base de Datos", color: "#5B7F6B", professor: "Martín Ibáñez", term: "2do cuatrimestre", schedule: "Lunes y miércoles · 19:00", room: "Aula 15", owner: valentina._id, members: [] },
    { name: "Álgebra", color: "#C48B28", professor: "Ana Quiroga", term: "2do cuatrimestre", schedule: "Sábados · 09:00", room: "Aula 4", owner: valentina._id, members: [] },
    { name: "Inglés", color: "#6B5E7A", professor: "Claire Dunn", term: "2do cuatrimestre", schedule: "Viernes · 17:00", room: "Aula 9", owner: valentina._id, members: [] },
  ]);

  const tasks = await Task.create([
    { title: "Resolver guía de integrales", description: "Ejercicios 1 al 12 del capítulo 4.", status: "done", priority: "high", type: "tp", dueDate: at(-5), subject: analisis._id, owner: camila._id, pomodorosDone: 6, subtasks: [{ title: "Leer teoría", done: true }, { title: "Resolver ejercicios", done: true }] },
    { title: "Repasar teorema fundamental", description: "Repaso antes del parcial.", status: "todo", priority: "high", type: "parcial", dueDate: at(-2), subject: analisis._id, owner: camila._id, pomodorosDone: 2, subtasks: [{ title: "Ver apuntes", done: true, }, { title: "Hacer ejercicios", done: false }] },
    { title: "Parcial de análisis", description: "Primer parcial presencial.", status: "in_progress", priority: "high", type: "parcial", dueDate: at(2), subject: analisis._id, owner: camila._id, pomodorosDone: 9, subtasks: [{ title: "Repaso general", done: false }] },
    { title: "Leer artículos 14 a 19", description: "Derechos y garantías.", status: "todo", priority: "medium", type: "lectura", dueDate: at(0), subject: derecho._id, owner: camila._id, pomodorosDone: 1, subtasks: [] },
    { title: "Resumen de fallos", description: "Fallos de la Corte Suprema.", status: "in_progress", priority: "medium", type: "estudio", dueDate: at(1), subject: derecho._id, owner: camila._id, pomodorosDone: 3, subtasks: [{ title: "Fallo Sejean", done: true }, { title: "Fallo Arriola", done: false }] },
    { title: "Entregar trabajo práctico 2", description: "Análisis de casos.", status: "todo", priority: "high", type: "tp", dueDate: at(3), subject: derecho._id, owner: camila._id, pomodorosDone: 0, subtasks: [] },
    { title: "Leer «Martín Fierro»", description: "Sección II, cantos 1 a 6.", status: "done", priority: "low", type: "lectura", dueDate: at(-8), subject: lengua._id, owner: camila._id, pomodorosDone: 4, subtasks: [{ title: "Capítulo 1", done: true }] },
    { title: "Análisis de métrica", description: "Preparar cuadro comparativo.", status: "todo", priority: "medium", type: "estudio", dueDate: at(4), subject: lengua._id, owner: camila._id, pomodorosDone: 0, subtasks: [] },
    { title: "Práctica de ortografía", description: "Tildes y puntuación.", status: "todo", priority: "low", type: "tp", dueDate: at(6), subject: lengua._id, owner: camila._id, pomodorosDone: 1, subtasks: [] },
    { title: "Cronología de los años 70", description: "Armar línea de tiempo.", status: "in_progress", priority: "medium", type: "estudio", dueDate: at(5), subject: historia._id, owner: julian._id, pomodorosDone: 5, subtasks: [{ title: "1955 a 1965", done: true }, { title: "1966 a 1976", done: false }] },
    { title: "Parcial de historia", description: "Temas 1 al 4.", status: "todo", priority: "high", type: "parcial", dueDate: at(9), subject: historia._id, owner: julian._id, pomodorosDone: 2, subtasks: [] },
    { title: "Buscar bibliografía", description: "Fuentes para el trabajo final.", status: "todo", priority: "low", type: "estudio", dueDate: null, subject: analisis._id, owner: camila._id, pomodorosDone: 0, subtasks: [] },
    { title: "Organizar apuntes", description: "Ordenar los apuntes del cuatrimestre.", status: "todo", priority: "low", type: "estudio", dueDate: null, subject: derecho._id, owner: camila._id, pomodorosDone: 0, subtasks: [] },
    { title: "Releer aparatos críticos", description: "Notas al pie de la edición.", status: "done", priority: "medium", type: "lectura", dueDate: at(-1), subject: lengua._id, owner: camila._id, pomodorosDone: 3, subtasks: [] },
    { title: "Preparar presentación", description: "Diapositivas para el 15.", status: "todo", priority: "medium", type: "tp", dueDate: at(15), subject: historia._id, owner: julian._id, pomodorosDone: 0, subtasks: [{ title: "Borrador", done: false }] },
  ]);

  const vTasks = await Task.create([
    { title: "Entregar TP2: API REST con Express", description: "Implementar endpoints CRUD con validación de esquema y manejo de errores HTTP. Incluir README y colección de Postman.", status: "in_progress", priority: "high", type: "tp", dueDate: at(0), subject: web._id, owner: valentina._id, estimatedMin: 240, subtasks: [{ title: "Configurar rutas de Express", done: true }, { title: "Validar body", done: true }, { title: "Subir colección de tests al repo", done: false }] },
    { title: "Refactorizar componentes de carrito", description: "Separar la lógica de estado de la vista.", status: "todo", priority: "medium", type: "estudio", dueDate: at(4), subject: web._id, owner: valentina._id, estimatedMin: 90, subtasks: [] },
    { title: "Revisar bibliografía de cursada", description: "", status: "todo", priority: "low", type: "lectura", dueDate: null, subject: web._id, owner: valentina._id, subtasks: [] },
    { title: "Entregar TP1: Maquetado semántico", description: "HTML semántico y accesible.", status: "done", priority: "medium", type: "tp", dueDate: at(-15), subject: web._id, owner: valentina._id, estimatedMin: 120, subtasks: [{ title: "Estructura de la página", done: true }, { title: "Revisión de accesibilidad", done: true }] },
    { title: "Normalización 3FN — Guía práctica 4", description: "Llevar los esquemas hasta tercera forma normal.", status: "todo", priority: "high", type: "tp", dueDate: at(1), subject: bd._id, owner: valentina._id, estimatedMin: 150, subtasks: [{ title: "Dependencias funcionales", done: false }, { title: "Descomposición", done: false }] },
    { title: "Práctica de JOINs en SQL", description: "Ejercicios de INNER, LEFT y subconsultas.", status: "in_progress", priority: "medium", type: "estudio", dueDate: at(6), subject: bd._id, owner: valentina._id, estimatedMin: 60, subtasks: [] },
    { title: "Parcialito virtual Unidad 3", description: "Transformaciones lineales y matrices.", status: "todo", priority: "high", type: "parcial", dueDate: at(2), subject: algebra._id, owner: valentina._id, estimatedMin: 180, subtasks: [{ title: "Repasar teoría", done: false }, { title: "Resolver guía", done: false }] },
    { title: "Ejercicios de espacios vectoriales", description: "Guía 5, ejercicios 1 al 10.", status: "done", priority: "low", type: "tp", dueDate: at(-6), subject: algebra._id, owner: valentina._id, estimatedMin: 75, subtasks: [] },
    { title: "Reading: Academic Paper Summary", description: "Resumen de 300 palabras del paper asignado.", status: "in_progress", priority: "medium", type: "lectura", dueDate: at(9), subject: ingles._id, owner: valentina._id, estimatedMin: 45, subtasks: [{ title: "Leer el paper", done: true }, { title: "Escribir el resumen", done: false }] },
    { title: "Preparar exposición oral", description: "Presentación de 5 minutos.", status: "todo", priority: "low", type: "tp", dueDate: at(20), subject: ingles._id, owner: valentina._id, subtasks: [] },
  ]);

  await Comment.create([
    { task: tasks[2]._id, author: camila._id, text: "Conviene repasar primero los ejercicios del parcial anterior." },
    { task: tasks[2]._id, author: julian._id, text: "Te paso mi resumen cuando lo termino." },
    { task: tasks[4]._id, author: camila._id, text: "No olvidar el fallo Arriola para la clase del jueves." },
    { task: vTasks[0]._id, author: valentina._id, text: "Falta revisar el middleware de autenticación antes de entregar." },
    { task: vTasks[0]._id, author: valentina._id, text: "Probar los errores 404 y 400 desde Postman." },
    { task: vTasks[4]._id, author: valentina._id, text: "Consultar con la cátedra si la guía se entrega impresa." },
    { task: vTasks[6]._id, author: valentina._id, text: "El parcialito es sobre la unidad 3 completa." },
  ]);

  const sessions = [];
  for (let i = 0; i < 30; i += 1) {
    if (i === 9 || i === 17) continue;
    const isBreak = i % 6 === 0;
    sessions.push({
      user: i % 5 === 0 ? julian._id : camila._id,
      task: isBreak || i % 4 === 0 ? undefined : tasks[i % tasks.length]._id,
      type: isBreak ? "short_break" : "focus",
      durationMin: isBreak ? 5 : i % 3 === 0 ? 50 : 25,
      completed: i % 7 !== 0,
      startedAt: at(-i, 9 + (i % 4)),
    });
  }
  // Valentina: enfoque de 15 a 90 min y descansos de 5 a 30 min, repartidos en los últimos 30 días.
  const FOCUS_MIN = [25, 45, 45, 30, 60, 15, 90, 45];
  const BREAK_MIN = [5, 10, 15, 30];
  const vSessions = [];
  const taskCycle = [0, 0, 4, 6, 5, 8, 1, 4, 0, 6];
  for (let day = 0; day < 30; day += 1) {
    if (day % 7 === 5 || day === 11) continue; // días sin actividad
    const perDay = (day * 3) % 5; // 0 a 4 pomodoros por día
    for (let n = 0; n <= perDay; n += 1) {
      const k = day * 5 + n;
      const task = vTasks[taskCycle[k % taskCycle.length]];
      const hour = 9 + n * 2;
      vSessions.push({ user: valentina._id, task: task._id, type: "focus", durationMin: FOCUS_MIN[k % FOCUS_MIN.length], completed: k % 9 !== 0, startedAt: at(-day, hour) });
      vSessions.push({ user: valentina._id, type: n % 2 ? "long_break" : "short_break", durationMin: BREAK_MIN[k % BREAK_MIN.length], completed: true, startedAt: at(-day, hour) });
    }
  }
  sessions.push(...vSessions);
  await PomodoroSession.insertMany(sessions);

  // pomodorosDone coherente con las sesiones de enfoque completadas.
  const done = new Map();
  for (const x of vSessions) if (x.type === "focus" && x.completed) done.set(String(x.task), (done.get(String(x.task)) || 0) + 1);
  await Promise.all([...done].map(([id, n]) => Task.updateOne({ _id: id }, { $set: { pomodorosDone: n } })));

  console.log("Seed completado:");
  console.log("  camila@nunki.dev / nunki1234");
  console.log("  julian@nunki.dev / nunki1234");
  console.log("  valentina@nunki.dev / nunki1234");
  console.log(`  ${subjects.length + 4} materias, ${tasks.length + vTasks.length} tareas, ${sessions.length} sesiones`);
  await mongoose.disconnect();
};

run().catch((err) => { console.error(err); process.exit(1); });
