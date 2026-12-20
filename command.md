# Nunki — guía para la presentación

## 1. En una frase

**Nunki** es un centro de estudio en español para estudiantes universitarios: organiza materias y tareas,
las muestra en un calendario y mide el tiempo de estudio con un Pomodoro y sus estadísticas.

## 2. Datos rápidos

| | |
| --- | --- |
| **App en línea** | https://nunkistudyhub.vercel.app |
| **API** | https://nunkistudyhub.onrender.com (estado en `/api/health`) |
| **Repositorio** | https://github.com/itsgigi01/NunkiStudyHub |
| **Cliente** | React 19, Vite 8, React Router 7, Sass, Recharts |
| **Servidor** | Node.js, Express 4, Mongoose 8, JWT, bcrypt |
| **Base de datos** | MongoDB Atlas |
| **Despliegue** | Vercel (cliente) + Render (API) + Atlas (datos) |

## 3. Antes de empezar (5 minutos antes)

- Abrí `https://nunkistudyhub.onrender.com/api/health` y esperá a que responda `"status":"ok"`.
  El servidor gratuito de Render se duerme si nadie lo usa, y la primera petición puede tardar casi un minuto.
- Iniciá sesión una vez y dejá la app abierta en `/home`.
- Tené a mano un usuario de prueba (contraseña de todos: `nunki1234`):

| Usuario | Correo | Pomodoro (foco / descanso corto / largo) |
| --- | --- | --- |
| Camila Torres | `camila@nunki.dev` | 25 / 5 / 15 min |
| Julián Pérez | `julian@nunki.dev` | 30 / 5 / 20 min |
| Valentina Ríos | `valentina@nunki.dev` | 45 / 10 / 30 min |

- Valentina tiene los datos más completos: 4 materias, 10 tareas y sesiones de Pomodoro de distintas
  duraciones. Si querés cargar todos los datos de prueba, `npm run seed` los crea, pero **borra toda la base**.

## 4. Comandos

### Correr el proyecto en la computadora

```bash
# Servidor (terminal 1)
cd server
npm install
npm run dev          # http://localhost:4000

# Cliente (terminal 2)
cd client
npm install
npm run dev          # http://localhost:5173
```

Cada paquete necesita su `.env` (copiar desde `.env.example`). El del servidor lleva la URI de Atlas
(`MONGO_URI`) y el `JWT_SECRET`.

### Otros comandos útiles

| Dónde | Comando | Para qué |
| --- | --- | --- |
| `client/` | `npm run build` | Compilar para producción. |
| `client/` | `npm run lint` | Revisar el código. |
| `server/` | `npm start` | Levantar la API sin recarga automática. |
| `server/` | `npm run seed` | Cargar datos de prueba (**borra la base**). |
| `server/` | `npm run clean:orphans` | Borrar registros que perdieron su materia o tarea. |

## 5. Guion de la demo (unos 8 minutos)

1. **Registro e ingreso** (`/register`, `/login`). Mostrar que el registro pide nombre, correo y contraseña,
   y que al terminar lleva al inicio. Ingresar con Valentina.
2. **Inicio** (`/home`). Tareas de la semana y resumen del enfoque de hoy.
3. **Materias** (`/subjects`). Grilla de tarjetas con color, pendientes y progreso. Abrir "Programación Web".
4. **Detalle de materia** (`/subjects/:id`). Métricas (pendientes y tiempo enfocado), lista de tareas, datos de
   cursada (docente, horario, aula, próxima entrega) y el botón **Estudiar esta materia**.
5. **Tareas** (`/tasks`). Búsqueda y filtros por materia, estado y entrega. Las carpetas Esta semana, Próximas,
   Sin fecha y Terminadas. Cambiar el estado con el selector rápido y tildar una tarea.
6. **Detalle de tarea** (`/tasks/:id`). Subtareas interactivas, comentarios y la columna lateral (estado,
   fecha, prioridad, tiempo estimado). Tocar **Iniciar pomodoro**.
7. **Pomodoro** (`/pomodoro`). Iniciar un enfoque con la tarea elegida, mostrar los tiempos configurables, la
   playlist de Spotify y las estadísticas (racha, tiempo por materia, gráficos de 7 y 30 días).
8. **Calendario** (`/calendar`). Vista mensual y semanal, con las tareas coloreadas por materia.
9. **Configuración** (`/settings`). Cambiar la duración del Pomodoro y pasar al **tema oscuro**.
10. **Dirección que no existe** (por ejemplo `/tasks/inexistente`). Mostrar el estado "no encontrada".

**Consejo:** el reproductor de Spotify vive dentro de la pantalla de Pomodoro, así que la música se corta al
cambiar de pantalla. Conviene mostrar esa parte al final de la demo, o quedarse en Pomodoro mientras suena.

## 6. Puntos técnicos para destacar

- **Arquitectura en capas:** React → servicios (axios) → Express (rutas → controladores → servicios → modelos) → MongoDB.
- **Autenticación:** JWT con 1 día de vida; contraseñas con bcrypt (12 rondas); rutas privadas protegidas
  en el cliente y en la API.
- **Datos por usuario:** cada consulta se limita a las materias propias o compartidas, sin sistema de roles.
- **Diseño:** estética editorial cálida de papel, con tokens de color claro y oscuro, y tipografías
  Fraunces, DM Sans y Chivo Mono.
- **Rutas dedicadas:** cada materia y cada tarea tienen su propia dirección, con estados de carga, error y 404.
- **Estadísticas calculadas en el servidor:** agregaciones de MongoDB agrupadas por día en hora de Buenos Aires.
- **Pomodoro preciso:** el temporizador usa marcas de tiempo, así que sigue exacto aunque la pestaña esté en segundo plano.
- **Rendimiento:** los gráficos (Recharts) se cargan bajo demanda, y los servicios tienen una caché mínima.
- **Accesibilidad:** foco atrapado en los diálogos, cierre con Esc y navegación completa por teclado.
- **Despliegue:** Vercel reenvía `/api` a Render, así que el navegador habla con un único dominio.

## 7. Preguntas que pueden hacer

- **¿Por qué hay un Pomodoro dentro de un gestor de tareas?** Porque el tiempo de estudio queda ligado a cada
  tarea y a cada materia, y alimenta las estadísticas.
- **¿Cómo se protegen los datos de cada persona?** Con el token en cada petición y filtrando todas las consultas
  por el usuario y sus materias.
- **¿Qué pasa cuando vence la sesión?** La API responde 401 y la app cierra la sesión y vuelve al ingreso.
- **¿Se puede compartir una materia?** El modelo ya lo permite con `members`; falta una pantalla para invitar.
- **¿Qué mejorarían?** Mantener la música al navegar entre pantallas, notificaciones de entregas y una app móvil.

## 8. Documentación

- `README.md`: instalación, variables, usuarios de prueba, rutas, API y despliegue.
- `DOCUMENTACION.md`: arquitectura, modelo de datos, endpoints, decisiones técnicas y despliegue.
