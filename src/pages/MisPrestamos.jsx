import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getMyLoans } from "../services/loansService";
import AppShell, { esRolAdmin } from "../components/AppShell";

const BASE_URL = (
  import.meta.env?.VITE_API_URL || "https://proyecto-idgs9-v1.onrender.com"
).replace(/\/+$/, "");

const APP_TOKEN = "utr-idgs9-equipo-a2-e5c8c68e1ca5dad6c7185308";

const FILTROS = [
  { key: "TODOS", label: "Todos" },
  { key: "PRESTADOS", label: "Prestados / Activos" },
  { key: "DEVUELTOS", label: "Devueltos" },
];

function checkEsAdmin(user) {
  if (typeof esRolAdmin === "function") {
    return esRolAdmin(user);
  }
  if (!user) return false;
  const singleRole = user?.rol ?? user?.role ?? user?.tipoUsuario ?? "";
  if (
    typeof singleRole === "string" &&
    singleRole.trim().toUpperCase() === "ADMIN"
  ) {
    return true;
  }
  if (Array.isArray(user?.roles)) {
    return user.roles.some((r) => {
      const val =
        typeof r === "string"
          ? r
          : r?.nombre || r?.name || r?.rol || r?.role || "";
      return String(val).trim().toUpperCase() === "ADMIN";
    });
  }
  return false;
}

function getAuthToken() {
  const direct =
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("jwt") ||
    sessionStorage.getItem("token") ||
    "";
  if (direct) return direct.replace(/^Bearer\s+/i, "").trim();

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const val = localStorage.getItem(key) || "";
    if (val.startsWith("eyJ")) return val.trim();
    if (val.startsWith("{")) {
      try {
        const parsed = JSON.parse(val);
        const found =
          parsed?.token ||
          parsed?.accessToken ||
          parsed?.authToken ||
          parsed?.jwt ||
          parsed?.data?.token;
        if (typeof found === "string" && found.trim()) {
          return found.replace(/^Bearer\s+/i, "").trim();
        }
      } catch {
        // Ignorar JSON inválido
      }
    }
  }
  return "";
}

function extraerTituloLibro(loan) {
  if (typeof loan?.libro === "string") return loan.libro;
  return (
    loan?.libro?.titulo ||
    loan?.libro?.title ||
    loan?.book?.titulo ||
    loan?.book?.title ||
    loan?.libroTitulo ||
    loan?.titulo ||
    (loan?.bookId ? `Libro #${loan.bookId}` : "Libro")
  );
}

function extraerNombreUsuario(loan) {
  if (typeof loan?.usuario === "string") return loan.usuario;
  if (typeof loan?.user === "string") return loan.user;
  return (
    loan?.usuario?.nombre ||
    loan?.usuario?.name ||
    loan?.user?.nombre ||
    loan?.user?.name ||
    loan?.usuarioNombre ||
    loan?.nombreUsuario ||
    loan?.solicitante ||
    ""
  );
}

function extraerMatriculaUsuario(loan) {
  return (
    loan?.usuario?.matricula ||
    loan?.usuario?.codigo ||
    loan?.user?.matricula ||
    loan?.user?.codigo ||
    loan?.matricula ||
    ""
  );
}

export default function MisPrestamos() {
  const navigate = useNavigate();
  const { user, handleLogout } = useAuth();
  const isAdmin = checkEsAdmin(user);

  const [loans, setLoans] = useState([]);
  const [search, setSearch] = useState("");
  const [filtro, setFiltro] = useState("TODOS");
  const [observaciones, setObservaciones] = useState({});
  const [returningId, setReturningId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const manejarError = async (err) => {
    const status = Number(
      err?.status ?? err?.statusCode ?? err?.response?.status ?? 0
    );
    const msg = String(err?.message || "");
    if (status === 401 || msg.includes("401")) {
      await handleLogout?.();
      navigate("/login", { replace: true });
      return;
    }
    if (status === 403 || msg.includes("403")) {
      setErrorMsg("403 · Acceso restringido (requiere rol ADMIN).");
      return;
    }
    setErrorMsg(msg || "No se pudo completar la operación.");
  };

  const cargarPrestamos = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await getMyLoans();
      const lista = Array.isArray(data)
        ? data
        : data?.loans || data?.data || [];
      setLoans(lista);
    } catch (err) {
      await manejarError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPrestamos();
  }, []);

  const handleRegistrarDevolucion = async (loan) => {
    const loanId =
      loan?.loanId ?? loan?.id ?? loan?._id ?? loan?.prestamoId;
    if (!loanId || !isAdmin) return;

    setErrorMsg("");
    setStatusMsg("");
    setReturningId(loanId);

    try {
      const jwt = getAuthToken();
      const headers = {
        "Content-Type": "application/json",
        "x-api-token": APP_TOKEN,
      };
      if (jwt) {
        headers.Authorization = `Bearer ${jwt}`;
      }

      const res = await fetch(
        `${BASE_URL}/api/loans/books/${loanId}/return`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            observaciones:
              (observaciones[loanId] || "").trim() ||
              "Devuelto desde panel web",
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data?.message || `Error HTTP ${res.status}`);
        err.status = res.status;
        err.data = data;
        throw err;
      }

      setLoans((prev) =>
        prev.map((item) => {
          const itemId =
            item?.loanId ?? item?.id ?? item?._id ?? item?.prestamoId;
          return itemId === loanId
            ? {
                ...item,
                estatus: "DEVUELTO",
                estado: "DEVUELTO",
                fechaDevolucionReal:
                  data?.fechaDevolucionReal ||
                  new Date().toISOString().slice(0, 10),
              }
            : item;
        })
      );
      setStatusMsg(data?.message || "Devolución registrada correctamente.");
    } catch (err) {
      await manejarError(err);
    } finally {
      setReturningId(null);
    }
  };

  const prestamosFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase();

    return loans.filter((loan) => {
      const estatusRaw = String(
        loan?.estatus || loan?.estado || loan?.status || "PRESTADO"
      ).toUpperCase();
      const esDevuelto = estatusRaw.includes("DEVU");

      if (filtro === "PRESTADOS" && esDevuelto) return false;
      if (filtro === "DEVUELTOS" && !esDevuelto) return false;

      if (!q) return true;

      const tituloLibro = extraerTituloLibro(loan);
      const nombreUser = extraerNombreUsuario(loan);
      const matriculaUser = extraerMatriculaUsuario(loan);
      const texto = `${tituloLibro} ${nombreUser} ${matriculaUser}`.toLowerCase();
      return texto.includes(q);
    });
  }, [loans, filtro, search]);

  return (
    <AppShell activeKey="MisPrestamos" showBack={true}>
      <div style={styles.actionHeader}>
        <div style={styles.titleBlock}>
          <h1 style={styles.title}>Mis préstamos</h1>
          <p style={styles.subtitle}>
            Consulta tus libros actualmente prestados y tu historial de devueltos
          </p>
        </div>

        <button
          type="button"
          onClick={cargarPrestamos}
          disabled={loading}
          style={styles.secondaryPillBtn}
        >
          {loading ? "Actualizando..." : "Actualizar"}
        </button>
      </div>

      <div style={styles.controlsRow}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            isAdmin
              ? "Buscar por libro, usuario o matrícula..."
              : "Buscar por título del libro..."
          }
          style={styles.searchInput}
        />

        <div style={styles.tabsRow}>
          {FILTROS.map((item) => {
            const active = filtro === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFiltro(item.key)}
                style={{
                  ...styles.filterPill,
                  ...(active ? styles.filterPillActive : {}),
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {statusMsg && <div style={styles.successBanner}>{statusMsg}</div>}
      {errorMsg && <div style={styles.errorBanner}>{errorMsg}</div>}

      {loading ? (
        <p style={styles.mutedText}>Cargando préstamos...</p>
      ) : prestamosFiltrados.length === 0 ? (
        <div style={styles.emptyCard}>
          <p style={styles.mutedText}>
            No hay préstamos con los filtros o búsqueda actuales.
          </p>
        </div>
      ) : (
        <div style={styles.loansGrid}>
          {prestamosFiltrados.map((loan, idx) => {
            const loanId =
              loan?.loanId ?? loan?.id ?? loan?._id ?? loan?.prestamoId ?? idx;
            const estatusRaw = String(
              loan?.estatus || loan?.estado || loan?.status || "PRESTADO"
            ).toUpperCase();
            const esDevuelto = estatusRaw.includes("DEVU");

            const tituloLibro = extraerTituloLibro(loan);
            const nombreUser = extraerNombreUsuario(loan);
            const matriculaUser = extraerMatriculaUsuario(loan);
            const usuarioTexto = [nombreUser, matriculaUser]
              .filter(Boolean)
              .join(" · ");

            const fechaPrestamo = loan?.fechaPrestamo || loan?.createdAt || "—";
            const fechaLimite =
              loan?.fechaDevolucionEstimada ||
              loan?.fechaLimite ||
              loan?.fechaDevolucion ||
              "—";
            const isReturning = returningId === loanId;

            return (
              <article key={String(loanId)} style={styles.loanCard}>
                <span
                  style={{
                    ...styles.statusBadge,
                    ...(esDevuelto ? styles.badgeReturned : styles.badgeLoaned),
                  }}
                >
                  {esDevuelto ? "Devuelto" : "Prestado"}
                </span>

                <h2 style={styles.bookTitle}>{tituloLibro}</h2>

                {usuarioTexto && (
                  <p style={styles.userLine}>
                    <strong>Usuario:</strong> {usuarioTexto}
                  </p>
                )}

                <div style={styles.metaList}>
                  <p style={styles.metaLine}>
                    <strong>Préstamo:</strong> {fechaPrestamo}
                  </p>
                  <p style={styles.metaLine}>
                    <strong>Límite / Devolución:</strong> {fechaLimite}
                  </p>
                </div>

                {isAdmin && !esDevuelto && (
                  <div style={styles.returnBox}>
                    <input
                      type="text"
                      value={observaciones[loanId] || ""}
                      onChange={(e) =>
                        setObservaciones((prev) => ({
                          ...prev,
                          [loanId]: e.target.value,
                        }))
                      }
                      placeholder="Observaciones (opcional)..."
                      style={styles.obsInput}
                    />
                    <button
                      type="button"
                      disabled={isReturning}
                      onClick={() => handleRegistrarDevolucion(loan)}
                      style={{
                        ...styles.returnBtn,
                        ...(isReturning ? styles.btnDisabled : {}),
                      }}
                    >
                      {isReturning
                        ? "Registrando..."
                        : "Registrar devolución"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

const styles = {
  actionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
    gap: 12,
    flexWrap: "wrap",
  },
  secondaryPillBtn: {
    padding: "9px 16px",
    borderRadius: 10,
    border: "1px solid #E3E6EE",
    backgroundColor: "#FFFFFF",
    color: "#111827",
    fontWeight: 600,
    fontSize: 13.5,
    cursor: "pointer",
  },
  titleBlock: { margin: 0 },
  title: { margin: 0, fontSize: 28, fontWeight: 800, color: "#111827" },
  subtitle: { margin: "4px 0 0", fontSize: 14, color: "#6B7280" },
  controlsRow: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    marginBottom: 20,
  },
  searchInput: {
    height: 40,
    maxWidth: 420,
    width: "100%",
    borderRadius: 10,
    border: "1px solid #E3E6EE",
    backgroundColor: "#FFFFFF",
    padding: "0 14px",
    fontSize: 13.5,
    color: "#111827",
  },
  tabsRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  filterPill: {
    padding: "8px 16px",
    borderRadius: 999,
    border: "1px solid #E3E6EE",
    backgroundColor: "#FFFFFF",
    color: "#374151",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
  },
  filterPillActive: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
    color: "#FFFFFF",
  },
  loansGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: 16,
  },
  loanCard: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 14,
    padding: 18,
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  statusBadge: {
    alignSelf: "flex-start",
    padding: "3px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700,
  },
  badgeLoaned: { backgroundColor: "#EEF2FF", color: "#1E3A8A" },
  badgeReturned: { backgroundColor: "#DCFCE7", color: "#15803D" },
  bookTitle: { margin: "2px 0", fontSize: 17, fontWeight: 700, color: "#111827" },
  userLine: { margin: 0, fontSize: 13, color: "#1E3A8A" },
  metaList: { display: "flex", flexDirection: "column", gap: 4 },
  metaLine: { margin: 0, fontSize: 13, color: "#4B5563" },
  returnBox: {
    marginTop: 6,
    paddingTop: 10,
    borderTop: "1px solid #F3F4F6",
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  obsInput: {
    height: 36,
    borderRadius: 8,
    border: "1px solid #E3E6EE",
    padding: "0 10px",
    fontSize: 12.5,
    color: "#111827",
  },
  returnBtn: {
    height: 38,
    borderRadius: 10,
    border: "none",
    backgroundColor: "#1E3A8A",
    color: "#FFFFFF",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
  },
  btnDisabled: {
    opacity: 0.65,
    cursor: "not-allowed",
  },
  successBanner: {
    backgroundColor: "#DCFCE7",
    color: "#15803D",
    padding: "10px 14px",
    borderRadius: 10,
    marginBottom: 16,
    fontWeight: 600,
    fontSize: 13.5,
  },
  errorBanner: {
    backgroundColor: "#FDE8E8",
    color: "#B91C1C",
    padding: "10px 14px",
    borderRadius: 10,
    marginBottom: 16,
    fontWeight: 600,
    fontSize: 13.5,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 14,
    padding: 24,
  },
  mutedText: { margin: 0, fontSize: 14, color: "#6B7280" },
};