import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Catalogo from "./pages/Catalogo";
import SolicitudPrestamo from "./pages/SolicitudPrestamo";
import MisPrestamos from "./pages/MisPrestamos";
import CrearLibro from "./pages/CrearLibro";
import GestionUsuarios from "./pages/GestionUsuarios";

function esRolAdmin(user) {
  if (!user) return false;
  const r = user?.rol ?? user?.role ?? user?.tipoUsuario ?? "";
  if (typeof r === "string" && r.trim().toUpperCase() === "ADMIN") return true;
  if (Array.isArray(user?.roles)) {
    return user.roles.some(
      (item) =>
        String(typeof item === "string" ? item : item?.rol || item?.role || "")
          .trim()
          .toUpperCase() === "ADMIN"
    );
  }
  return false;
}

function PrivateRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!esRolAdmin(user)) {
    return <Navigate to="/catalogo" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/catalogo"
            element={
              <PrivateRoute>
                <Catalogo />
              </PrivateRoute>
            }
          />
          <Route
            path="/solicitar-prestamo"
            element={
              <PrivateRoute>
                <SolicitudPrestamo />
              </PrivateRoute>
            }
          />
          <Route
            path="/mis-prestamos"
            element={
              <PrivateRoute>
                <MisPrestamos />
              </PrivateRoute>
            }
          />
          <Route
            path="/panel-admin"
            element={
              <AdminRoute>
                <Navigate to="/crear-libro" replace />
              </AdminRoute>
            }
          />
          <Route
            path="/crear-libro"
            element={
              <AdminRoute>
                <CrearLibro />
              </AdminRoute>
            }
          />
          <Route
            path="/gestion-usuarios"
            element={
              <AdminRoute>
                <GestionUsuarios />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}