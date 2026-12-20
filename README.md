# Nunki

Nunki es un centro de estudio en español para estudiantes universitarios. Permite organizar
materias y tareas (con subtareas y comentarios), verlas en un calendario mensual o semanal y
registrar sesiones Pomodoro con estadísticas de enfoque. La interfaz tiene una estética
editorial cálida de papel, está pensada para escritorio y se adapta a tablet y celular.

## Funcionalidades

- **Cuenta:** registro, ingreso y sesión con token de 1 día. Tema claro u oscuro desde el botón de la barra superior.
- **Materias:** grilla de tarjetas con progreso y pendientes. Cada materia tiene su propia pantalla con
  métricas, tareas, y datos de cursada (docente, horario, aula, próxima entrega).
- **Tareas:** búsqueda y filtros (materia, estado, entrega) con carpetas colapsables por horizonte:
  Esta semana, Próximas, Sin fecha y Terminadas. Cada tarea tiene su propia pantalla con descripción,
  subtareas, comentarios, prioridad, fecha y tiempo estimado.
- **Calendario:** vista mensual y semanal con las tareas coloreadas por materia.
- **Pomodoro:** temporizador con duraciones configurables, vínculo con una tarea, reproductor de
  Spotify (playlists guardadas por usuario) y estadísticas (racha, tiempo por materia y gráfico de 7 y 30 días).
- **Configuración:** perfil (nombre y correo), cambio de contraseña y duraciones del Pomodoro.

## Stack

- **Cliente:** React 19, Vite 8, React Router 7, Sass y Recharts (gráficos cargados bajo demanda).
- **Servidor:** Node.js (ES modules), Express 4, Mongoose 8, JWT y bcrypt.
- **Base de datos:** MongoDB Atlas, en una base llamada `nunki`.
- **Requisitos:** Node.js `^20.19.0` o `>=22.12.0`, y una base de datos en MongoDB Atlas.

## Estructura

```
.
├── client/
│   └── src/
│       ├── components/          # atoms, molecules, organisms (JSX + SCSS por carpeta)
│       ├── context/             # Auth, Theme y Notification
│       ├── hooks/               # useForm, useModal, usePomodoro, useDialog
│       ├── pages/               # Login, Register, Home, Subjects, SubjectDetail, Tasks,
│       │                        # TaskDetail, Calendar, Pomodoro, Settings, NotFound
│       ├── services/            # api.js (axios) + un service por recurso
│       ├── styles/              # tokens de tema y estilos globales
│       └── utils/               # constantes y formateadores
├── server/
│   └── src/
│       ├── controllers/         # request/response
│       ├── database/            # conexión, seed y limpieza de huérfanos
│       ├── middlewares/         # autenticación y errores
│       ├── models/              # esquemas Mongoose
│       ├── routes/              # routers montados bajo /api
│       ├── services/            # acceso y estadísticas
│       └── utils/               # AppError y JWT
└── stitch/                      # HTML de referencia del diseño (ignorada por Git, no es parte de la app)
```

## Instalación y ejecución

```bash
# Servidor
cd server
cp .env.example .env
npm install
npm run dev          # http://localhost:4000

# Cliente (en otra terminal)
cd client
cp .env.example .env
npm install
npm run dev          # http://localhost:5173
```

Para producción, `npm run build` dentro de `client/` genera `client/dist` y `npm start`
dentro de `server/` levanta la API.

### Scripts

| Paquete | Script | Qué hace |
| --- | --- | --- |
| `client` | `npm run dev` | Servidor de desarrollo de Vite. |
| `client` | `npm run build` | Compila para producción en `client/dist`. |
| `client` | `npm run lint` | Revisa el código con ESLint. |
| `client` | `npm run preview` | Sirve el build compilado. |
| `server` | `npm run dev` | API con recarga automática. |
| `server` | `npm start` | API sin recarga. |
| `server` | `npm run seed` | Carga los datos de prueba (borra las colecciones). |
| `server` | `npm run clean:orphans` | Elimina registros que quedaron sin su materia o tarea. |

## Variables de entorno

`server/.env`:

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto de la API | `4000` |
| `MONGO_URI` | URI de conexión a MongoDB Atlas (el nombre de la base va al final del path) | `mongodb+srv://usuario:clave@cluster.mongodb.net/nunki` |
| `JWT_SECRET` | Secreto para firmar los tokens. **Obligatoria**: si falta, el servidor no arranca (`Falta la variable de entorno JWT_SECRET`) | un valor propio, largo y aleatorio |
| `CLIENT_URL` | Origen del cliente permitido por CORS, sin barra final | `http://localhost:5173` (desarrollo) |
| `NODE_ENV` | Entorno informado por `/api/health` | `development` |

`client/.env`:

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `VITE_API_URL` | Base de la API (opcional). Sin definir: `http://localhost:4000/api` en desarrollo y `/api` en producción | `http://localhost:4000/api` |

Los archivos `.env` están ignorados por Git; los ejemplos versionados son `.env.example`.

## Datos de prueba

```bash
cd server
npm run seed
```

El seed **borra las colecciones** y las recarga con datos de ejemplo. Solo ejecutarlo sobre
una base de prueba. Todas las cuentas usan la contraseña `nunki1234`:

| Usuario | Correo | Pomodoro (foco / descanso corto / largo) |
| --- | --- | --- |
| Camila Torres | `camila@nunki.dev` | 25 / 5 / 15 min |
| Julián Pérez | `julian@nunki.dev` | 30 / 5 / 20 min |
| Valentina Ríos | `valentina@nunki.dev` | 45 / 10 / 30 min |

Valentina trae cuatro materias (Programación Web, Base de Datos, Álgebra e Inglés), diez tareas y
sesiones de Pomodoro de distintas duraciones (de 15 a 90 minutos de enfoque).

## Despliegue

| Parte | Servicio | Dirección |
| --- | --- | --- |
| Base de datos | MongoDB Atlas | — |
| API | Render (Root Directory `server`, `npm install` / `npm start`) | `https://nunkistudyhub.onrender.com` |
| Cliente | Vercel (Root Directory `client`) | `https://nunkistudyhub.vercel.app` |

El cliente llama a `/api` en su propio dominio y `client/vercel.json` reenvía esas peticiones a la API de
Render; el resto de las rutas se resuelve con `index.html` para que las direcciones directas (por ejemplo
`/tasks/123`) funcionen al recargar. El estado de la API se consulta en `/api/health`.

Variables de la API en Render: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` y `NODE_ENV=production`.
En Atlas, **Network Access** debe permitir la conexión desde Render.

## Rutas de la aplicación

| Ruta | Pantalla |
| --- | --- |
| `/login`, `/register` | Ingreso y registro (solo sin sesión). |
| `/home` | Inicio. |
| `/subjects` | Grilla de materias. |
| `/subjects/:id` | Detalle de una materia. |
| `/tasks` | Tareas con filtros y carpetas. |
| `/tasks/:id` | Detalle de una tarea. |
| `/calendar`, `/pomodoro`, `/settings` | Calendario, Pomodoro y configuración. |

Una dirección que no existe muestra una página 404 dentro de la aplicación. Si el `:id` de una
materia o tarea no existe, se muestra "no encontrada" con un enlace para volver.

## API

Base: `/api`. Todas las rutas requieren `Authorization: Bearer <token>`, excepto
`POST /auth/login`, `POST /auth/register` y `GET /health`. El token dura 1 día.

- `GET /health` — estado del servidor.
- `POST /auth/login`, `POST /auth/register`, `GET /auth/me` — autenticación y usuario actual.
- `PATCH /users/me`, `PATCH /users/me/password` — datos, ajustes y contraseña.
- `GET|POST|DELETE /users/me/playlists` — listas de Spotify del usuario.
- `GET|POST /subjects`, `GET|PUT|DELETE /subjects/:id` — materias.
- `GET|POST /tasks`, `GET|PUT|DELETE /tasks/:id`, `PATCH /tasks/:id/status` — tareas.
  `GET /tasks` acepta `subject`, `status`, `from`, `to` y `q`.
- `GET|POST /tasks/:id/comments`, `DELETE /comments/:id` — comentarios.
- `POST /pomodoros`, `GET /pomodoros/stats?range=7d|30d` — sesiones y estadísticas.

Las respuestas correctas usan `{ "success": true, "data": ... }` y los errores
`{ "success": false, "message": "..." }`. El detalle técnico está en `DOCUMENTACION.md`.
