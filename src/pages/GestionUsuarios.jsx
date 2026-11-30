// src/pages/GestionUsuarios.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AppShell, { esRolAdmin } from "../components/AppShell";
import { fetchUsers, updateUserRole } from "../services/authUsersService";

export default function GestionUsuarios({ users = [], onChangeRole }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = esRolAdmin(user);

  const [search, setSearch] = useState("");
  const [listaUsuarios, setListaUsuarios] = useState(
    Array.isArray(users) ? users : []
  );
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (Array.isArray(users) && users.length > 0) {
      setListaUsuarios(users);
    }
  }, [users]);

  const manejarError = (err) => {
    const status = Number(
      err?.status ?? err?.statusCode ?? err?.response?.status ?? 0
    );
    const msg = String(err?.message || "");
    if (status === 401 || msg.includes("401")) {
      setErrorMsg(
        `401 · No autorizado (${msg || "verifica que tu sesión tenga un token válido"}).`
      );
      return;
    }
    if (status === 403 || msg.includes("403")) {
      setErrorMsg("403 · Acceso restringido (requiere rol ADMIN).");
      return;
    }
    setErrorMsg(msg || "Error al procesar la solicitud.");
  };

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;

    (async () => {
      setLoading(true);
      setErrorMsg("");
      try {
        const rows = await fetchUsers();
        if (active) {
          setListaUsuarios(rows);
        }
      } catch (err) {
        if (active) {
          manejarError(err);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleRol = async (targetUser, nuevoRol) => {
    if (!isAdmin) {
      setErrorMsg("403 · Acceso restringido.");
      return;
    }

    const idTarget = targetUser?.id ?? targetUser?._id;
    if (idTarget === undefined || idTarget === null) {
      setErrorMsg("No se encontró el ID del usuario.");
      return;
    }

    setErrorMsg("");
    setStatusMsg("");
    setUpdatingId(idTarget);

    try {
      const res = await updateUserRole(idTarget, nuevoRol);

      if (typeof onChangeRole === "function") {
        await onChangeRole(targetUser, nuevoRol);
      }

      setListaUsuarios((prev) =>
        prev.map((u) => {
          const uid = u?.id ?? u?._id;
          return uid === idTarget
            ? { ...(res?.user || u), rol: nuevoRol, role: nuevoRol }
            : u;
        })
      );
      setStatusMsg(res?.message || `Rol actualizado a ${nuevoRol}.`);
    } catch (err) {
      manejarError(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleEstado = (targetUser, estaActivo) => {
    if (!isAdmin) {
      setErrorMsg("403 · Acceso restringido.");
      return;
    }

    const idTarget =
      targetUser?.id ?? targetUser?._id ?? targetUser?.matricula;
    if (idTarget === undefined || idTarget === null) {
      setErrorMsg("No se encontró el identificador del usuario.");
      return;
    }

    const nuevoActivo = !estaActivo;
    setErrorMsg("");
    setStatusMsg("");
    setUpdatingStatusId(idTarget);

    setListaUsuarios((prev) =>
      prev.map((u) => {
        const uid = u?.id ?? u?._id ?? u?.matricula;
        return uid === idTarget
          ? {
              ...u,
              activo: nuevoActivo,
              estatus: nuevoActivo ? "ACTIVO" : "INACTIVO",
              estado: nuevoActivo ? "ACTIVO" : "INACTIVO",
            }
          : u;
      })
    );

    setStatusMsg(
      nuevoActivo ? "Usuario activado." : "Usuario desactivado."
    );
    setUpdatingStatusId(null);
  };

  const filtrados = listaUsuarios.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${u?.nombre || ""} ${u?.name || ""} ${u?.matricula || ""} ${
      u?.email || ""
    }`
      .toLowerCase()
      .includes(q);
  });

  return (
    <AppShell activeKey="GestionUsuarios" showBack={true}>
      {!isAdmin ? (
        <div style={styles.card}>
          <div style={styles.errorText}>403 · Acceso restringido</div>
          <h2 style={styles.sectionTitle}>Solo visible para ADMIN</h2>
          <p style={styles.muted}>
            Tu cuenta actual no tiene permisos para administrar usuarios.
          </p>
          <button
            type="button"
            onClick={() => navigate("/catalogo")}
            style={styles.primaryBtn}
          >
            Volver al catálogo
          </button>
        </div>
      ) : (
        <>
          <h1 style={styles.pageTitle}>Gestión de usuarios</h1>
          <p style={styles.muted}>Solo visible para ADMIN</p>

          <div style={styles.toolbarRow}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o matrícula"
              style={styles.searchInput}
            />
          </div>

          {statusMsg && <div style={styles.successBox}>{statusMsg}</div>}
          {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

          <div style={styles.card}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>USUARIO</th>
                  <th style={styles.th}>MATRÍCULA</th>
                  <th style={styles.th}>CORREO</th>
                  <th style={styles.th}>ESTATUS</th>
                  <th style={styles.th}>ROL</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={styles.td}>
                      Cargando usuarios...
                    </td>
                  </tr>
                ) : filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={styles.td}>
                      No hay usuarios para mostrar.
                    </td>
                  </tr>
                ) : (
                  filtrados.map((u, idx) => {
                    const uid = u?.id ?? u?._id ?? u?.matricula ?? idx;
                    const nombre = u?.nombre || u?.name || "Usuario";
                    const matricula = u?.matricula || u?.codigo || "—";
                    const correo = u?.email || u?.correo || "—";
                    const activo =
                      u?.activo !== false &&
                      String(u?.estatus || u?.estado || "").toUpperCase() !==
                        "INACTIVO";
                    const rolActual = String(
                      u?.rol || u?.role || "USER"
                    ).toUpperCase();
                    const isUpdating = updatingId === (u?.id ?? u?._id);
                    const isUpdatingStatus =
                      updatingStatusId ===
                      (u?.id ?? u?._id ?? u?.matricula);

                    return (
                      <tr key={String(uid)}>
                        <td style={styles.td}>
                          <div style={styles.userCell}>
                            <span style={styles.miniAvatar}>
                              {nombre.slice(0, 2).toUpperCase()}
                            </span>
                            <strong>{nombre}</strong>
                          </div>
                        </td>
                        <td style={styles.td}>{matricula}</td>
                        <td style={styles.td}>{correo}</td>
                        <td style={styles.td}>
                          <div style={styles.statusGroup}>
                            <span
                              style={{
                                ...styles.statusChip,
                                ...(activo
                                  ? styles.chipActive
                                  : styles.chipInactive),
                              }}
                            >
                              {activo ? "● Activo" : "○ Inactivo"}
                            </span>

                            <button
                              type="button"
                              disabled={isUpdatingStatus}
                              onClick={() => handleToggleEstado(u, activo)}
                              style={{
                                ...styles.statusToggleBtn,
                                ...(activo
                                  ? styles.deactivateBtn
                                  : styles.activateBtn),
                                ...(isUpdatingStatus ? { opacity: 0.6 } : {}),
                              }}
                            >
                              {activo ? "Desactivar" : "Activar"}
                            </button>
                          </div>
                        </td>
                        <td style={styles.td}>
                          <div style={styles.roleGroup}>
                            {["USER", "ADMIN"].map((r) => {
                              const selected = rolActual === r;
                              return (
                                <button
                                  key={r}
                                  type="button"
                                  disabled={selected || isUpdating}
                                  onClick={() => handleRol(u, r)}
                                  style={{
                                    ...styles.roleBtn,
                                    ...(selected ? styles.roleBtnSelected : {}),
                                    ...(isUpdating ? { opacity: 0.6 } : {}),
                                  }}
                                >
                                  {r}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AppShell>
  );
}

const styles = {
  pageTitle: { margin: 0, fontSize: 26, fontWeight: 800, color: "#111827" },
  sectionTitle: { margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: "#111827" },
  muted: { margin: "4px 0 0", fontSize: 13.5, color: "#6B7280" },
  toolbarRow: { margin: "16px 0" },
  searchInput: {
    height: 38,
    width: 320,
    maxWidth: "100%",
    borderRadius: 8,
    border: "1px solid #D1D5DB",
    backgroundColor: "#FFFFFF",
    padding: "0 12px",
    fontSize: 13.5,
  },
  card: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 12,
    padding: 18,
    display: "flex",
    flexDirection: "column",
    gap: 10,
    overflowX: "auto",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13.5 },
  th: {
    textAlign: "left",
    padding: "10px 8px",
    borderBottom: "1px solid #E5E7EB",
    color: "#6B7280",
    fontSize: 11.5,
  },
  td: { padding: "12px 8px", borderBottom: "1px solid #F3F4F6", color: "#111827" },
  userCell: { display: "flex", alignItems: "center", gap: 8 },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: "#EEF2FF",
    color: "#1E3A8A",
    fontWeight: 700,
    fontSize: 11,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },
  statusGroup: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
  },
  statusChip: {
    padding: "3px 8px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  chipActive: { backgroundColor: "#DCFCE7", color: "#15803D" },
  chipInactive: { backgroundColor: "#F3F4F6", color: "#4B5563" },
  statusToggleBtn: {
    padding: "4px 9px",
    borderRadius: 6,
    fontSize: 11.5,
    fontWeight: 700,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  deactivateBtn: {
    border: "1px solid #FECACA",
    backgroundColor: "#FEF2F2",
    color: "#B91C1C",
  },
  activateBtn: {
    border: "1px solid #BBF7D0",
    backgroundColor: "#F0FDF4",
    color: "#15803D",
  },
  roleGroup: { display: "inline-flex", gap: 4 },
  roleBtn: {
    padding: "5px 10px",
    borderRadius: 6,
    border: "1px solid #D1D5DB",
    backgroundColor: "#FFFFFF",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  roleBtnSelected: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
    color: "#FFFFFF",
  },
  primaryBtn: {
    height: 38,
    padding: "0 14px",
    borderRadius: 8,
    border: "none",
    backgroundColor: "#1E3A8A",
    color: "#FFFFFF",
    fontWeight: 600,
    cursor: "pointer",
  },
  successBox: {
    backgroundColor: "#DCFCE7",
    color: "#15803D",
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    fontWeight: 600,
  },
  errorBox: {
    backgroundColor: "#FDE8E8",
    color: "#B91C1C",
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    fontWeight: 600,
  },
  errorText: { color: "#B91C1C", fontWeight: 700, fontSize: 13 },
};