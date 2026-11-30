import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import flechaAtras from "../assets/atras.png";

function leerRolDesdeJwt() {
  try {
    const rawToken =
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("authToken") ||
      "";
    if (!rawToken || !rawToken.includes(".")) return "";
    const payloadBase64 = rawToken.split(".")[1];
    const normalized = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
    const jsonStr = atob(normalized);
    const payload = JSON.parse(jsonStr);
    const r =
      payload?.rol ??
      payload?.role ??
      payload?.tipoUsuario ??
      payload?.tipo ??
      (Array.isArray(payload?.roles) ? payload.roles[0] : "") ??
      (Array.isArray(payload?.authorities) ? payload.authorities[0] : "");
    return typeof r === "string"
      ? r.replace(/^ROLE_/i, "").trim().toUpperCase()
      : "";
  } catch {
    return "";
  }
}

export function esRolAdmin(user) {
  const candidatos = [
    user?.rol,
    user?.role,
    user?.tipoUsuario,
    user?.tipo,
    user?.usuario?.rol,
    user?.usuario?.role,
    user?.usuario?.tipoUsuario,
    user?.data?.rol,
    user?.data?.role,
    leerRolDesdeJwt(),
  ];

  for (const val of candidatos) {
    if (typeof val === "string") {
      const limpio = val.replace(/^ROLE_/i, "").trim().toUpperCase();
      if (limpio === "ADMIN" || limpio === "ADMINISTRADOR") return true;
    }
  }

  const listas = [
    user?.roles,
    user?.authorities,
    user?.usuario?.roles,
    user?.usuario?.authorities,
  ].filter(Array.isArray);

  for (const lista of listas) {
    if (
      lista.some((item) => {
        const raw =
          typeof item === "string"
            ? item
            : item?.rol || item?.role || item?.authority || item?.nombre || "";
        const limpio = String(raw).replace(/^ROLE_/i, "").trim().toUpperCase();
        return limpio === "ADMIN" || limpio === "ADMINISTRADOR";
      })
    ) {
      return true;
    }
  }

  const matricula = String(
    user?.matricula || user?.codigo || user?.usuario?.matricula || ""
  )
    .trim()
    .toUpperCase();
  if (matricula.startsWith("ADMIN")) return true;

  return false;
}

export default function AppShell({
  activeKey = "Catalogo",
  showBack = true,
  children,
}) {
  const navigate = useNavigate();
  const { user, handleLogout } = useAuth();

  const isAdmin = esRolAdmin(user);
  const rolDetectado =
    user?.rol ||
    user?.role ||
    user?.tipoUsuario ||
    user?.usuario?.rol ||
    user?.usuario?.role ||
    leerRolDesdeJwt() ||
    (isAdmin ? "ADMIN" : "USER");

  const rolTexto = String(rolDetectado)
    .replace(/^ROLE_/i, "")
    .trim()
    .toUpperCase();

  const nombreUsuario =
    user?.nombre ||
    user?.name ||
    user?.usuario?.nombre ||
    user?.usuario?.name ||
    user?.email ||
    "Usuario";

  const matriculaUsuario =
    user?.matricula ||
    user?.codigo ||
    user?.usuario?.matricula ||
    user?.usuario?.codigo ||
    "";

  const correoUsuario = user?.email || user?.usuario?.email || "";

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 900 : true
  );
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 900) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const irA = (path) => {
    if (!path) return;
    if (typeof window !== "undefined" && window.innerWidth < 900) {
      setSidebarOpen(false);
    }
    navigate(path);
  };

  const onCerrarSesion = async () => {
    setUserMenuOpen(false);
    await handleLogout?.();
    navigate("/login", { replace: true });
  };

  const onVolverAtras = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/catalogo");
    }
  };

  const iniciales =
    String(nombreUsuario)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] || "")
      .join("")
      .toUpperCase() || "US";

  return (
    <div style={styles.layout}>
      <aside
        style={{
          ...styles.sidebar,
          ...(sidebarOpen ? styles.sidebarOpen : styles.sidebarClosed),
        }}
      >
        <div style={styles.sidebarTop}>
          <div style={styles.brandRow}>
            <span style={styles.brandText}>Biblioteca UNI</span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              style={styles.closeSidebarBtn}
              aria-label="Contraer menú lateral"
              title="Ocultar menú"
            >
              ✕
            </button>
          </div>

          <nav style={styles.navList} aria-label="Menú principal">
            <button
              type="button"
              onClick={() => irA("/catalogo")}
              style={{
                ...styles.navItem,
                ...(activeKey === "Catalogo" ? styles.navItemActive : {}),
              }}
            >
              Catálogo
            </button>

            <button
              type="button"
              onClick={() => irA("/mis-prestamos")}
              style={{
                ...styles.navItem,
                ...(activeKey === "MisPrestamos" ? styles.navItemActive : {}),
              }}
            >
              Mis préstamos
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => irA("/crear-libro")}
                  style={{
                    ...styles.navItem,
                    ...(activeKey === "CrearLibro" ? styles.navItemActive : {}),
                  }}
                >
                  Crear libro
                </button>

                <button
                  type="button"
                  onClick={() => irA("/gestion-usuarios")}
                  style={{
                    ...styles.navItem,
                    ...(activeKey === "GestionUsuarios"
                      ? styles.navItemActive
                      : {}),
                  }}
                >
                  Usuarios
                </button>
              </>
            )}
          </nav>
        </div>
      </aside>

      <div style={styles.contentArea}>
        <header style={styles.topHeader}>
          <div style={styles.headerLeft}>
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                style={styles.toggleMenuBtn}
                aria-expanded={sidebarOpen}
                aria-label="Abrir menú lateral"
              >
                ☰ Menú
              </button>
            )}

            {showBack && (
              <button
                type="button"
                onClick={onVolverAtras}
                style={styles.backBtn}
              >
                <img
                  src={flechaAtras}
                  alt="Volver atrás"
                  style={styles.backIcon}
                />
                <span>Volver atrás</span>
              </button>
            )}
          </div>

          <div style={styles.userAnchor}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              style={styles.userCardBtn}
              aria-expanded={userMenuOpen}
            >
              <div style={styles.avatar}>{iniciales}</div>

              <div style={styles.userTextCol}>
                <span style={styles.welcomeLabel}>BIENVENIDO(A)</span>
                <strong style={styles.userName}>{nombreUsuario}</strong>
                {matriculaUsuario && (
                  <span style={styles.userMatricula}>
                    Matrícula: {matriculaUsuario}
                  </span>
                )}
              </div>

              <span style={styles.roleBadge}>{rolTexto}</span>
              <span style={styles.chevron}>{userMenuOpen ? "▴" : "▾"}</span>
            </button>

            {userMenuOpen && (
              <div style={styles.dropdownMenu}>
                <div style={styles.dropdownInfo}>
                  <div style={styles.dropdownName}>{nombreUsuario}</div>
                  {matriculaUsuario && (
                    <div style={styles.dropdownMeta}>
                      Matrícula: {matriculaUsuario}
                    </div>
                  )}
                  {correoUsuario && (
                    <div style={styles.dropdownMeta}>{correoUsuario}</div>
                  )}
                  <div style={styles.dropdownRoleRow}>
                    <span>Rol:</span>
                    <strong style={styles.dropdownRoleValue}>{rolTexto}</strong>
                  </div>
                </div>

                <div style={styles.dropdownDivider} />

                <button
                  type="button"
                  onClick={onCerrarSesion}
                  style={styles.dropdownLogoutBtn}
                >
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>

        <main style={styles.main}>{children}</main>
      </div>
    </div>
  );
}

const styles = {
  layout: {
    display: "flex",
    minHeight: "100vh",
    backgroundColor: "#F6F7FB",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  },
  sidebar: {
    position: "relative",
    zIndex: 20,
    backgroundColor: "#FFFFFF",
    borderRight: "1px solid #E3E6EE",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    overflow: "hidden",
    transition: "width 0.2s ease, padding 0.2s ease",
    flexShrink: 0,
  },
  sidebarOpen: { width: 228, padding: 18 },
  sidebarClosed: { width: 0, padding: 0, borderRight: "none" },
  sidebarTop: { display: "flex", flexDirection: "column", minWidth: 192 },
  brandRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 8,
  },
  brandText: { fontWeight: 800, fontSize: 16, color: "#111827" },
  closeSidebarBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    border: "1px solid #E3E6EE",
    backgroundColor: "#F8FAFC",
    color: "#374151",
    fontWeight: 700,
    cursor: "pointer",
  },
  navList: { display: "flex", flexDirection: "column", gap: 6 },
  navItem: {
    textAlign: "left",
    padding: "10px 12px",
    borderRadius: 10,
    border: "none",
    backgroundColor: "transparent",
    color: "#374151",
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  navItemActive: {
    backgroundColor: "#EEF2FF",
    color: "#1E3A8A",
    fontWeight: 700,
  },
  logoutBtn: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "none",
    backgroundColor: "#FDE8E8",
    color: "#B91C1C",
    fontWeight: 600,
    fontSize: 13.5,
    cursor: "pointer",
    marginTop: 16,
  },
  contentArea: { flex: 1, display: "flex", flexDirection: "column", minWidth: 0 },
  topHeader: {
    minHeight: 64,
    backgroundColor: "#FFFFFF",
    borderBottom: "1px solid #E3E6EE",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 24px",
    gap: 12,
    flexWrap: "wrap",
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  toggleMenuBtn: {
    padding: "8px 14px",
    borderRadius: 10,
    border: "1px solid #E3E6EE",
    backgroundColor: "#EEF2FF",
    color: "#1E3A8A",
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer",
  },
  backBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 14px",
    borderRadius: 10,
    border: "1px solid #E3E6EE",
    backgroundColor: "#FFFFFF",
    color: "#111827",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
  },
  backIcon: {
    width: 15,
    height: 15,
    objectFit: "contain",
    display: "block",
  },
  userAnchor: { position: "relative", zIndex: 40 },
  userCardBtn: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 12,
    padding: "6px 12px",
    cursor: "pointer",
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: "#EEF2FF",
    color: "#1E3A8A",
    fontWeight: 700,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
  },
  userTextCol: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    lineHeight: 1.2,
  },
  welcomeLabel: {
    fontSize: 9.5,
    fontWeight: 700,
    color: "#1E3A8A",
    letterSpacing: 0.4,
  },
  userName: { fontSize: 13, fontWeight: 700, color: "#111827" },
  userMatricula: { fontSize: 11, color: "#6B7280" },
  roleBadge: {
    fontSize: 11,
    fontWeight: 700,
    color: "#92400E",
    backgroundColor: "#FEF3C7",
    padding: "3px 8px",
    borderRadius: 999,
  },
  chevron: { fontSize: 12, color: "#6B7280" },
  dropdownMenu: {
    position: "absolute",
    top: "calc(100% + 8px)",
    right: 0,
    width: 240,
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 12,
    padding: 12,
    boxShadow: "0 10px 25px rgba(15, 23, 42, 0.08)",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    zIndex: 50,
  },
  dropdownInfo: { display: "flex", flexDirection: "column", gap: 3 },
  dropdownName: { fontSize: 14, fontWeight: 700, color: "#111827" },
  dropdownMeta: { fontSize: 12, color: "#6B7280", wordBreak: "break-word" },
  dropdownRoleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
    fontSize: 12,
    color: "#4B5563",
  },
  dropdownRoleValue: { color: "#1E3A8A", fontSize: 12 },
  dropdownDivider: { height: 1, backgroundColor: "#E3E6EE", margin: "2px 0" },
  dropdownActionBtn: {
    width: "100%",
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #E3E6EE",
    backgroundColor: "#F8FAFC",
    color: "#111827",
    fontWeight: 600,
    fontSize: 13,
    textAlign: "left",
    cursor: "pointer",
  },
  dropdownLogoutBtn: {
    width: "100%",
    padding: "8px 12px",
    borderRadius: 8,
    border: "none",
    backgroundColor: "#FDE8E8",
    color: "#B91C1C",
    fontWeight: 600,
    fontSize: 13,
    textAlign: "left",
    cursor: "pointer",
  },
  main: { maxWidth: 1340, width: "100%", margin: "0 auto", padding: 24 },
};