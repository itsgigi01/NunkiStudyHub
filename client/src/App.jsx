import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { MusicProvider } from "./context/MusicContext.jsx";
import { NotificationProvider } from "./context/NotificationContext.jsx";
import { PomodoroProvider } from "./context/PomodoroContext.jsx";
import Layout from "./components/organisms/Layout/Layout.jsx";
import Login from "./pages/Login/Login.jsx";
import Home from "./pages/Home/Home.jsx";
import Subjects from "./pages/Subjects/Subjects.jsx";
import SubjectDetail from "./pages/SubjectDetail/SubjectDetail.jsx";
import Tasks from "./pages/Tasks/Tasks.jsx";
import TaskDetail from "./pages/TaskDetail/TaskDetail.jsx";
import NotFound from "./pages/NotFound/NotFound.jsx";
import Register from "./pages/Register/Register.jsx";
import Calendar from "./pages/Calendar/Calendar.jsx";
import Pomodoro from "./pages/Pomodoro/Pomodoro.jsx";
import Settings from "./pages/Settings/Settings.jsx";

function ProtectedRoute({ children }) {
  const { isAuthed } = useAuth();
  return isAuthed ? children : <Navigate to="/login" replace />;
}

function PublicOnly({ children }) {
  const { isAuthed } = useAuth();
  return isAuthed ? <Navigate to="/home" replace /> : children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
              <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
              <Route element={<ProtectedRoute><MusicProvider><PomodoroProvider><Layout /></PomodoroProvider></MusicProvider></ProtectedRoute>}>
                <Route path="/home" element={<Home />} />
                <Route path="/subjects" element={<Subjects />} />
                <Route path="/subjects/:id" element={<SubjectDetail />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/tasks/:id" element={<TaskDetail />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/pomodoro" element={<Pomodoro />} />
                <Route path="/settings" element={<Settings />} />
                {/* Rutas desconocidas: 404 dentro del layout (no más redirección ciega a /home). */}
                <Route path="*" element={<NotFound />} />
              </Route>
              <Route path="/" element={<Navigate to="/home" replace />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
