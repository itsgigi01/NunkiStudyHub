# Nunki — documentación técnica

## 1. Arquitectura general

Nunki es una aplicación web dividida en dos paquetes independientes:

- `client/`: SPA en React 19 con Vite 8, JSX y Sass. Se ejecuta en el navegador y consume la API por HTTP.
- `server/`: API REST en Node.js con Express 4 y Mongoose 8, escrita en ES modules.

El cliente nunca accede a MongoDB. Todas las operaciones pasan por `client/src/services/api.js`,
una instancia de axios que agrega el token Bearer, desempaqueta las respuestas
`{ success, data }` y cierra la sesión cuando recibe un 401 (excepto en un login fallido,
donde el formulario muestra su propio error).

El servidor responde siempre con el mismo sobre: éxito → `{ success: true, data }`;
error → `{ success: false, message }`. `AppError` centraliza los códigos HTTP y
`errorMiddleware` convierte cualquier excepción en esa forma.

```
Navegador → React (pages/context/hooks) → services/*.js → axios (api.js)
          → Express (routes → controllers → services → models) → MongoDB
```

## 2. Autenticación y sesión

- **Registro** (`POST /auth/register`): exige `name`, `email` y `password`; valida el formato del
  correo, una contraseña de al menos 6 caracteres y que el correo no esté registrado (409 si ya existe).
  La contraseña se hashea con bcrypt (12 rondas) en el hook `pre("save")` del modelo.
- **Ingreso** (`POST /auth/login`): compara con `comparePassword`; ante credenciales inválidas
  responde 401 con un mensaje genérico.
- **Token:** JWT con solo el id del usuario, firmado con `JWT_SECRET` (obligatoria: sin ella el servidor no arranca) y con **1 día** de vida
  (`server/src/utils/jwt.js`). Al vencer, la API responde 401 y el cliente cierra la sesión.
- **Cliente:** `AuthContext` expone `login`, `register`, `logout` y `updateUser`. Login y registro comparten
  la misma persistencia (token y usuario en `localStorage`) y limpian la caché de datos.
  La pantalla `/register` pide los mismos campos que el modelo `User` y redirige a `/home`.

## 3. Modelo de datos

Todas las colecciones guardan `createdAt` y `updatedAt` (timestamps de Mongoose).

| Entidad | Campos principales | Observaciones |
| --- | --- | --- |
| **User** | `name`, `email` (único), `password`, `avatar`, `settings.pomodoro`, `settings.theme`, `playlists` | La contraseña se elimina al serializar. `settings.pomodoro` tiene `focusMin`, `shortBreakMin`, `longBreakMin` y `longBreakEvery`. Cada playlist tiene `name` y `spotifyUrl`. |
| **Subject** | `name`, `color`, `icon`, `professor`, `term`, `schedule`, `room`, `owner`, `members` | `owner` es quien creó la materia; `members` permite compartirla. `schedule` (horario) y `room` (aula) son opcionales. El color se elige de una paleta fija. El formulario ya no pide `icon`, pero el campo sigue en el modelo. |
| **Task** | `title`, `description`, `status`, `priority`, `type`, `dueDate`, `subject`, `owner`, `subtasks`, `estimatedMin`, `pomodorosDone` | `status`: `todo`/`in_progress`/`done`; `priority`: `low`/`medium`/`high`; `type`: `tp`/`parcial`/`lectura`/`estudio`. Las subtareas están embebidas (`title`, `done`). `dueDate` y `estimatedMin` (minutos) son opcionales. |
| **Comment** | `task`, `author`, `text` | El autor se popula con nombre y avatar al listar. Solo se puede borrar el propio comentario. |
| **PomodoroSession** | `user`, `task`, `type`, `durationMin`, `completed`, `startedAt` | `type`: `focus`/`short_break`/`long_break`. Solo cuentan en estadísticas las sesiones de enfoque completadas. |

### Alcance de los datos

No hay roles. `authMiddleware` obtiene las materias donde el usuario es `owner` o `member`, y cada
consulta de tareas, comentarios o sesiones se restringe a ese conjunto o al propio usuario. Esto
evita filtrar datos entre cuentas sin un sistema de permisos.

## 4. Endpoints

Base: `/api`. Autenticación con `Authorization: Bearer <token>`, salvo los tres públicos.

| Método | Ruta | Uso |
| --- | --- | --- |
| `GET` | `/health` | Estado del servidor (público). |
| `POST` | `/auth/login` | Ingreso; devuelve token y usuario (público). |
| `POST` | `/auth/register` | Registro; devuelve token y usuario (público). |
| `GET` | `/auth/me` | Usuario autenticado. |
| `PATCH` | `/users/me` | Nombre, correo y `settings` (duraciones y tema). |
| `PATCH` | `/users/me/password` | Cambio de contraseña con la actual. |
| `GET` | `/users/me/playlists` | Listas guardadas. |
| `POST` | `/users/me/playlists` | Guarda una playlist; valida el link de Spotify. |
| `DELETE` | `/users/me/playlists/:id` | Borra una playlist. |
| `GET` | `/subjects` | Materias con `pendingCount` y `progress`. |
| `POST` | `/subjects` | Crea una materia. |
| `GET` | `/subjects/:id` | Detalle de una materia (404 si no existe o no es accesible). |
| `PUT` / `DELETE` | `/subjects/:id` | Edita o elimina (elimina también sus tareas y comentarios). |
| `GET` | `/tasks` | Filtra por `subject`, `status`, `from`, `to` y `q`. |
| `POST` | `/tasks` | Crea una tarea. |
| `GET` / `PUT` / `DELETE` | `/tasks/:id` | Detalle, edición y borrado. |
| `PATCH` | `/tasks/:id/status` | Cambia el estado. |
| `GET` / `POST` | `/tasks/:id/comments` | Lista y agrega comentarios. |
| `DELETE` | `/comments/:id` | Borra un comentario propio. |
| `POST` | `/pomodoros` | Registra una sesión; incrementa `pomodorosDone` si es enfoque completado con tarea. |
| `GET` | `/pomodoros/stats?range=7d` o `30d` | Resumen diario, por materia y racha. |

Un `:id` con formato inválido responde 400 y uno inexistente 404; el cliente trata ambos como "no encontrado".

## 5. Rutas del cliente

Definidas en `client/src/App.jsx`:

| Ruta | Componente | Acceso |
| --- | --- | --- |
| `/login`, `/register` | `Login`, `Register` | Solo sin sesión (`PublicOnly`; con sesión redirige a `/home`). |
| `/home` | `Home` | Con sesión. |
| `/subjects` | `Subjects` | Con sesión. Solo grilla; cada tarjeta enlaza a `/subjects/:id`. |
| `/subjects/:id` | `SubjectDetail` | Con sesión. |
| `/tasks` | `Tasks` | Con sesión. |
| `/tasks/:id` | `TaskDetail` | Con sesión. |
| `/calendar`, `/pomodoro`, `/settings` | `Calendar`, `Pomodoro`, `Settings` | Con sesión. |
| `/` | — | Redirige a `/home`. |
| `*` | `NotFound` | Página 404 **dentro** del layout (con sesión); sin sesión, el guard lleva a `/login`. |

**Resolución de rutas:** `/subjects/:id` y `/tasks/:id` están declaradas antes del comodín `*`, que muestra
un 404 dentro del layout. React Router compara sin distinguir mayúsculas, así que `/Tasks/123` también resuelve.

### Pantallas de detalle

- **Materia** (`SubjectDetail`): breadcrumb, encabezado con el color de la materia, métricas
  (tareas pendientes y tiempo enfocado), lista de tareas enlazadas a `/tasks/:id` y columna lateral con la
  información de cursada y "Estudiar esta materia" (abre Pomodoro con la próxima tarea pendiente).
  El tiempo enfocado se estima como pomodoros hechos × minutos de foco del usuario.
- **Tarea** (`TaskDetail`): breadcrumb, píldora de materia que enlaza a la materia, descripción,
  subtareas interactivas y comentarios; la columna lateral muestra estado (selector), fecha, prioridad,
  tiempo estimado e "Iniciar pomodoro".
- **Estados de carga y error:** ambas usan `StateBlock` (cargando, no encontrado, error con "Reintentar").
- **Tareas** (`Tasks`): las tareas se agrupan en cliente por horizonte. "Esta semana" llega hasta el domingo
  e incluye las vencidas sin terminar; "Terminadas" agrupa las de estado `done`; "Sin fecha" las que no tienen
  `dueDate`. Los filtros de materia, estado y búsqueda van al servidor; el de entrega se aplica en cliente.

## 6. Carpetas

### Servidor

- `models/`: esquemas Mongoose y validaciones de dominio.
- `controllers/`: leen `req`, validan y responden.
- `services/`: acceso con permisos (`access.service.js`) y agregación de estadísticas (`pomodoro.service.js`).
- `routes/`: un Router por recurso; todos menos `auth` van detrás de `authMiddleware`.
- `middlewares/`: autenticación JWT y manejo centralizado de errores.
- `database/`: conexión a MongoDB, `seed.js` y `cleanOrphans.js` (solo se ejecutan de forma explícita).
- `utils/`: `AppError` y firma/verificación de JWT.

### Cliente

- `components/atoms|molecules|organisms`: un componente por carpeta, con `Component.jsx` y `Component.scss`.
  Átomos: Input, Select, Button, Badge, Avatar, Modal y Spinner. Moléculas: `TaskFormModal`, `SubjectForm`,
  `SearchBar`, `Breadcrumb`, `StateBlock` y `SessionCharts`. Organismos: Layout, Navbar, Sidebar y TaskPanel.
- `context/`: `AuthContext`, `ThemeContext` (tema claro/oscuro), `NotificationContext` (toasts con `useNotify`) y `PomodoroContext`, que aloja el temporizador en el layout
  para que siga corriendo, y guarde la sesión al terminar, aunque se cambie de pantalla (la barra superior muestra el
  tiempo restante fuera de Pomodoro). Recargar la página lo reinicia.
  `MusicContext` guarda la playlist elegida y `MiniPlayer` (en el layout) mantiene montado el `<iframe>` de Spotify, que
  queda como reproductor flotante abajo a la izquierda (minimizable) y no se corta al cambiar de pantalla.
- `hooks/`: `useForm`, `useModal`, `usePomodoro` y `useDialog` (Esc y foco atrapado en diálogos).
- `pages/`: una carpeta por pantalla, con su JSX y SCSS.
- `services/`: axios base más un archivo por recurso, con una caché mínima (`cache.js`).
- `utils/`: constantes (colores, estados, prioridades, duraciones) y formateadores.
- `styles/`: tokens de color para tema claro/oscuro, estilos globales y `_detail.scss` (piezas compartidas
  de las pantallas de detalle: breadcrumb, tarjetas, píldoras, métricas).
- `stitch/` (raíz): HTML de referencia del diseño. No forman parte de la app y están ignorados por Git; los tokens de color y tipografía
  ya viven en `styles/global.scss` (Fraunces, DM Sans, Chivo Mono y Material Symbols).

## 7. Decisiones principales

1. **Atomic design simple.** Cada componente vive en su carpeta con su estilo; no hay librería de UI ni
   gestor de estado global más allá de React Context.
2. **Un solo punto HTTP.** `api.js` desempaqueta el sobre del servidor para que los servicios devuelvan
   directamente `data`, y maneja el 401 de forma centralizada.
3. **Sesión de 1 día.** El JWT solo contiene el id del usuario, por eso cambiar correo o contraseña no
   invalida el token. Los cambios se reflejan en `AuthContext` con `updateUser`.
4. **Estadísticas en servidor.** La agregación agrupa por día local de Argentina
   (`America/Argentina/Buenos_Aires`) con `$dateToString`, calcula la racha de días consecutivos (sobre
   los últimos 31 días) y los tiempos por materia con el color guardado en cada materia. El endpoint acepta
   un parámetro `tz`, pero el cliente no lo envía: se usa siempre la zona de Buenos Aires.
5. **Calendario sin librería.** La grilla mensual y la tira semanal se construyen con CSS Grid; las tareas
   se colorean con el color de su materia y los días sin fecha se listan aparte.
6. **Pomodoro preciso.** El temporizador se basa en marcas de tiempo (`Date.now()`) para seguir exacto en
   pestañas en segundo plano. Actualiza el título del documento y avisa con Web Audio y Notification API.
7. **Gráficos bajo demanda.** Recharts se carga con `React.lazy` desde `SessionCharts`.
8. **Tema claro y oscuro.** Se cambia con el botón de la barra superior. `ThemeContext` lo guarda en `localStorage`
   (`nunki_theme`) y lo aplica con variables CSS (`data-theme` en `<html>`). El modelo `User` admite `settings.theme`,
   pero la interfaz hoy no lo envía al servidor.
9. **Accesibilidad y responsive.** Los diálogos atrapan el foco y cierran con Esc; los modales tienen alto
   máximo con scroll interno; el layout usa una columna y drawer lateral por debajo de 1024px.
10. **CSS global compartido.** Los estilos de cada pantalla son globales (no hay CSS Modules), así que los
    nombres de clase deben ser únicos entre pantallas. Las piezas compartidas viven en `styles/_detail.scss`
    y las de cada pantalla llevan prefijo propio (`folder-row-*` en Tareas, `task-row` es de Inicio).
11. **Seed explícito.** `npm run seed` borra y recarga las colecciones; nunca se ejecuta al iniciar el servidor.
12. **Spotify.** El reproductor es un `<iframe>` embebido en la pantalla de Pomodoro. Las playlists se guardan
    por usuario y se convierten a la URL de embed de Spotify.

## 8. Despliegue

```
Navegador → Vercel (client, estáticos) ──/api/*──► Render (server, Express) → MongoDB Atlas
```

- **Base de datos:** MongoDB Atlas. La API se conecta con `MONGO_URI`; Atlas debe permitir la conexión desde Render
  (Network Access).
- **API (Render):** Root Directory `server`, build `npm install`, start `npm start`. Variables: `MONGO_URI`,
  `JWT_SECRET`, `CLIENT_URL` y `NODE_ENV=production`. Render define `PORT`. Estado en `/api/health`.
- **Cliente (Vercel):** Root Directory `client`. `client/vercel.json` reescribe `/api/:path*` hacia la API de Render
  y el resto hacia `index.html`. Con esa reescritura el navegador solo habla con el dominio de Vercel, y en
  producción `API_URL` vale `/api` si no se define `VITE_API_URL` (`utils/constants.js`).
- **CORS:** la API acepta el origen de `CLIENT_URL`, que debe coincidir exactamente con el dominio del cliente
  (sin barra final).

## 9. Configuración y prueba

Copiar `.env.example` como `.env` en `server/` y en `client/`, completar `MONGO_URI` con la URI de Atlas,
instalar dependencias en ambos paquetes y ejecutar `npm run dev` en cada uno. Los valores y los usuarios de
prueba están en `README.md`. Para verificar el cliente: `npm run lint` y `npm run build` dentro de `client/`.

## 10. Archivos ignorados por Git

`.gitignore` excluye dependencias (`node_modules/`), compilados (`dist/`, `.vite/`), variables de entorno
(`.env`, `.env.*`, salvo `.env.example`), logs, cobertura, cachés de herramientas, archivos de editor y del
sistema operativo, la carpeta `stitch/` (HTML de referencia del diseño) y la configuración local de Claude Code (`.claude/settings.local.json`).
