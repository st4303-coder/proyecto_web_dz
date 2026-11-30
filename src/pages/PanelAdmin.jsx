// src/pages/PanelAdmin.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getBooks, createBook, updateBook } from "../services/booksService";
import { getAllLoans, returnLoan } from "../services/loansService";
import AppShell, { esRolAdmin } from "../components/AppShell";

export default function PanelAdmin({ initialTab = "Libros" }) {
  const navigate = useNavigate();
  const { user, handleLogout } = useAuth();
  const isAdmin = esRolAdmin(user);

  const [activeTab, setActiveTab] = useState(initialTab);

  // Alta / edición de libros
  const [editingBookId, setEditingBookId] = useState(null);
  const [isbn, setIsbn] = useState("");
  const [titulo, setTitulo] = useState("");
  const [autor, setAutor] = useState("");
  const [categoria, setCategoria] = useState("Software");
  const [stockTotal, setStockTotal] = useState("1");
  const [books, setBooks] = useState([]);
  const [savingBook, setSavingBook] = useState(false);

  // Préstamos activos y devolución
  const [loans, setLoans] = useState([]);
  const [loanSearch, setLoanSearch] = useState("");
  const [soloVencidos, setSoloVencidos] = useState(false);
  const [observaciones, setObservaciones] = useState({});
  const [returningId, setReturningId] = useState(null);

  // Usuarios
  const [userSearch, setUserSearch] = useState("");

  // Mensajes y carga
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const manejarError = async (err) => {
    const status = Number(
      err?.status ?? err?.statusCode ?? err?.response?.status ?? 0
    );
    const msg = String(err?.message || "");
    if (status === 401 || msg.includes("401")) {
      setErrorMsg("401 · Sesión expirada o no autenticada.");
      await handleLogout?.();
      navigate("/login", { replace: true });
      return;
    }
    if (status === 403 || msg.includes("403")) {
      setErrorMsg("403 · Acceso restringido (requiere rol ADMIN).");
      return;
    }
    setErrorMsg(msg || "Error en la operación.");
  };

  const cargarLibros = async () => {
    try {
      const data = await getBooks();
      setBooks(Array.isArray(data) ? data : []);
    } catch (err) {
      await manejarError(err);
    }
  };

  const cargarPrestamos = async () => {
    setLoading(true);
    try {
      const data = await getAllLoans();
      setLoans(Array.isArray(data) ? data : []);
    } catch (err) {
      await manejarError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    setErrorMsg("");
    if (activeTab === "Libros") cargarLibros();
    if (activeTab === "Préstamos") cargarPrestamos();
  }, [activeTab, isAdmin]);

  const limpiarFormularioLibro = () => {
    setEditingBookId(null);
    setIsbn("");
    setTitulo("");
    setAutor("");
    setCategoria("Software");
    setStockTotal("1");
  };

  const iniciarEdicionLibro = (book) => {
    setEditingBookId(book?.id ?? book?._id);
    setIsbn(book?.isbn || "");
    setTitulo(book?.titulo || "");
    setAutor(book?.autor || "");
    setCategoria(book?.categoria || "Software");
    setStockTotal(String(book?.stockTotal ?? book?.stockDisponible ?? 1));
    setStatusMsg("");
    setErrorMsg("");
  };

  const handleSubmitLibro = async (e) => {
    e.preventDefault();
    if (!isAdmin) {
      setErrorMsg("403 · Acceso restringido.");
      return;
    }
    const stockNum = Number(stockTotal);
    if (!titulo.trim() || !autor.trim() || !stockNum || stockNum < 1) {
      setErrorMsg("Completa título, autor y stock total (mínimo 1).");
      return;
    }
    if (!editingBookId && !isbn.trim()) {
      setErrorMsg("Completa el ISBN para registrar el libro.");
      return;
    }

    setSavingBook(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      if (editingBookId) {
        await updateBook(editingBookId, {
          titulo: titulo.trim(),
          autor: autor.trim(),
          stockTotal: stockNum,
        });
        setStatusMsg("Libro actualizado correctamente.");
      } else {
        await createBook({
          isbn: isbn.trim(),
          titulo: titulo.trim(),
          autor: autor.trim(),
          categoria,
          stockTotal: stockNum,
        });
        setStatusMsg("Libro guardado correctamente.");
      }
      limpiarFormularioLibro();
      await cargarLibros();
    } catch (err) {
      await manejarError(err);
    } finally {
      setSavingBook(false);
    }
  };

  const handleDevolver = async (loan) => {
    if (!isAdmin) {
      setErrorMsg("403 · Acceso restringido.");
      return;
    }
    const loanId = loan?.loanId ?? loan?.id ?? loan?._id;
    if (!loanId) return;

    setReturningId(loanId);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await returnLoan(loanId, {
        observaciones: observaciones[loanId] || "",
      });
      setStatusMsg(`Devolución registrada para el préstamo #${loanId}.`);
      await cargarPrestamos();
    } catch (err) {
      await manejarError(err);
    } finally {
      setReturningId(null);
    }
  };

  const prestamosFiltrados = loans.filter((l) => {
    const estatus = String(l?.estatus || l?.estado || "").toUpperCase();
    const libroTexto =
      typeof l?.libro === "string" ? l.libro : l?.libro?.titulo || "";
    const usuarioTexto =
      typeof l?.usuario === "string" ? l.usuario : l?.usuario?.nombre || "";
    const q = loanSearch.trim().toLowerCase();
    const matchSearch =
      !q || `${libroTexto} ${usuarioTexto}`.toLowerCase().includes(q);
    const matchVencido = !soloVencidos || estatus.includes("VENC");
    return matchSearch && matchVencido;
  });

  const prestadosActivosCount = loans.filter(
    (l) => !String(l?.estatus || l?.estado || "").toUpperCase().includes("DEVU")
  ).length;

  return (
    <AppShell activeKey="PanelAdmin" showBack={true}>
      {!isAdmin ? (
        <div style={styles.card}>
          <div style={styles.errorText}>403 · Acceso restringido</div>
          <h2 style={styles.sectionTitle}>Solo para administradores</h2>
          <p style={styles.muted}>
            Tu cuenta actual no tiene permisos para acceder al panel de biblioteca.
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
          <h1 style={styles.pageTitle}>Panel de biblioteca</h1>
          <p style={styles.muted}>
            Administración de libros, préstamos y usuarios
          </p>

          <div style={styles.statsRow}>
            <div style={styles.statCard}>
              <span style={styles.statLabel}>Libros</span>
              <strong style={styles.statValue}>{books.length}</strong>
            </div>
            <div style={styles.statCard}>
              <span style={styles.statLabel}>Prestados</span>
              <strong style={styles.statValue}>{prestadosActivosCount}</strong>
            </div>
            <div style={styles.statCard}>
              <span style={styles.statLabel}>Total préstamos</span>
              <strong style={styles.statValue}>{loans.length}</strong>
            </div>
          </div>

          <div style={styles.tabsBar}>
            {["Libros", "Préstamos", "Usuarios"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                style={{
                  ...styles.tabBtn,
                  ...(activeTab === tab ? styles.tabBtnActive : {}),
                }}
              >
                {tab === "Préstamos" ? "Préstamos activos" : tab}
              </button>
            ))}
          </div>

          {statusMsg && <div style={styles.successBox}>{statusMsg}</div>}
          {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

          {activeTab === "Libros" && (
            <div style={styles.twoCol}>
              <form onSubmit={handleSubmitLibro} style={styles.card}>
                <h2 style={styles.sectionTitle}>
                  {editingBookId ? "Editar libro" : "Registrar libro"}
                </h2>

                <label style={styles.label}>ISBN</label>
                <input
                  type="text"
                  value={isbn}
                  disabled={Boolean(editingBookId)}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="978-..."
                  style={styles.input}
                />

                <label style={styles.label}>Título</label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Título"
                  style={styles.input}
                />

                <label style={styles.label}>Autor</label>
                <input
                  type="text"
                  value={autor}
                  onChange={(e) => setAutor(e.target.value)}
                  placeholder="Autor"
                  style={styles.input}
                />

                <label style={styles.label}>Categoría</label>
                <select
                  value={categoria}
                  disabled={Boolean(editingBookId)}
                  onChange={(e) => setCategoria(e.target.value)}
                  style={styles.input}
                >
                  <option value="Software">Software</option>
                  <option value="Matemáticas">Matemáticas</option>
                  <option value="Computación">Computación</option>
                  <option value="Física">Física</option>
                  <option value="Redes">Redes</option>
                </select>

                <label style={styles.label}>Stock total</label>
                <input
                  type="number"
                  min="1"
                  value={stockTotal}
                  onChange={(e) => setStockTotal(e.target.value)}
                  style={styles.input}
                />

                <div style={styles.btnRow}>
                  <button
                    type="submit"
                    disabled={savingBook}
                    style={styles.primaryBtn}
                  >
                    {savingBook
                      ? "Guardando..."
                      : editingBookId
                      ? "Actualizar libro"
                      : "Guardar libro"}
                  </button>
                  <button
                    type="button"
                    onClick={limpiarFormularioLibro}
                    style={styles.secondaryBtn}
                  >
                    Limpiar
                  </button>
                </div>
              </form>

              <div style={styles.card}>
                <h2 style={styles.sectionTitle}>Libros recientes</h2>
                {books.map((book, i) => {
                  const id = book?.id ?? book?._id ?? i;
                  const disp = book?.stockDisponible ?? book?.stockTotal ?? 0;
                  return (
                    <div key={String(id)} style={styles.recentRow}>
                      <div>
                        <div style={styles.rowMain}>{book?.titulo}</div>
                        <div style={styles.rowSub}>
                          {book?.autor} · ISBN {book?.isbn || "—"}
                        </div>
                      </div>
                      <div style={styles.rightActions}>
                        <span style={styles.stockChip}>
                          {disp > 0 ? `Disponible · ${disp}` : "Agotado"}
                        </span>
                        <button
                          type="button"
                          onClick={() => iniciarEdicionLibro(book)}
                          style={styles.smallBtn}
                        >
                          Editar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "Préstamos" && (
            <div style={styles.card}>
              <div style={styles.filterBar}>
                <input
                  type="text"
                  value={loanSearch}
                  onChange={(e) => setLoanSearch(e.target.value)}
                  placeholder="Buscar usuario o libro"
                  style={{ ...styles.input, flex: 1 }}
                />
                <label style={styles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={soloVencidos}
                    onChange={(e) => setSoloVencidos(e.target.checked)}
                  />
                  Solo vencidos
                </label>
              </div>

              {loading ? (
                <p style={styles.muted}>Cargando préstamos...</p>
              ) : (
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>USUARIO</th>
                        <th style={styles.th}>LIBRO</th>
                        <th style={styles.th}>LÍMITE</th>
                        <th style={styles.th}>OBSERVACIONES</th>
                        <th style={styles.th}>ACCIÓN</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prestamosFiltrados.map((loan, idx) => {
                        const loanId = loan?.loanId ?? loan?.id ?? idx;
                        const devuelto = String(
                          loan?.estatus || loan?.estado || ""
                        )
                          .toUpperCase()
                          .includes("DEVU");
                        const libroName =
                          typeof loan?.libro === "string"
                            ? loan.libro
                            : loan?.libro?.titulo || "Libro";
                        const userName =
                          typeof loan?.usuario === "string"
                            ? loan.usuario
                            : loan?.usuario?.nombre || "Usuario";
                        const limite =
                          loan?.fechaDevolucionEstimada ||
                          loan?.fechaLimite ||
                          "—";

                        return (
                          <tr key={String(loanId)}>
                            <td style={styles.td}>{userName}</td>
                            <td style={styles.td}>{libroName}</td>
                            <td style={styles.td}>{limite}</td>
                            <td style={styles.td}>
                              {devuelto ? (
                                <span style={styles.muted}>Devuelto</span>
                              ) : (
                                <input
                                  type="text"
                                  value={observaciones[loanId] || ""}
                                  onChange={(e) =>
                                    setObservaciones((prev) => ({
                                      ...prev,
                                      [loanId]: e.target.value,
                                    }))
                                  }
                                  placeholder="Estado del libro..."
                                  style={styles.miniInput}
                                />
                              )}
                            </td>
                            <td style={styles.td}>
                              {!devuelto && (
                                <button
                                  type="button"
                                  disabled={returningId === loanId}
                                  onClick={() => handleDevolver(loan)}
                                  style={styles.primaryBtn}
                                >
                                  {returningId === loanId
                                    ? "Registrando..."
                                    : "Registrar devolución"}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "Usuarios" && (
            <div style={styles.card}>
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Buscar por nombre o matrícula"
                style={styles.input}
              />
              <p style={styles.muted}>
                Aún no hay endpoint de usuarios/roles en tu tabla de rutas actual.
              </p>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}

const styles = {
  pageTitle: { margin: 0, fontSize: 26, fontWeight: 800, color: "#111827" },
  sectionTitle: { margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: "#111827" },
  muted: { margin: "4px 0 0", fontSize: 13.5, color: "#6B7280" },
  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 14,
    margin: "18px 0",
  },
  statCard: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 12,
    padding: 16,
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  statLabel: { fontSize: 12.5, color: "#6B7280", fontWeight: 600 },
  statValue: { fontSize: 24, color: "#111827" },
  tabsBar: {
    display: "inline-flex",
    gap: 6,
    borderBottom: "1px solid #E3E6EE",
    marginBottom: 16,
    paddingBottom: 6,
  },
  tabBtn: {
    padding: "8px 14px",
    border: "none",
    borderRadius: 8,
    background: "transparent",
    fontWeight: 600,
    color: "#4B5563",
    cursor: "pointer",
  },
  tabBtnActive: { backgroundColor: "#EEF2FF", color: "#1E3A8A" },
  twoCol: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 18,
  },
  card: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 12,
    padding: 18,
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  label: { fontSize: 12.5, fontWeight: 600, color: "#111827" },
  input: {
    height: 38,
    borderRadius: 8,
    border: "1px solid #D1D5DB",
    padding: "0 10px",
    fontSize: 13.5,
  },
  miniInput: {
    height: 34,
    borderRadius: 8,
    border: "1px solid #D1D5DB",
    padding: "0 10px",
    fontSize: 13,
    minWidth: 160,
  },
  btnRow: { display: "flex", gap: 8, marginTop: 6 },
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
  secondaryBtn: {
    height: 38,
    padding: "0 14px",
    borderRadius: 8,
    border: "1px solid #D1D5DB",
    backgroundColor: "#FFFFFF",
    color: "#374151",
    fontWeight: 600,
    cursor: "pointer",
  },
  smallBtn: {
    padding: "5px 10px",
    borderRadius: 7,
    border: "1px solid #D1D5DB",
    backgroundColor: "#FFFFFF",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  },
  recentRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 0",
    borderBottom: "1px solid #F3F4F6",
    gap: 10,
  },
  rowMain: { fontSize: 14, fontWeight: 700, color: "#111827" },
  rowSub: { fontSize: 12, color: "#6B7280" },
  rightActions: { display: "flex", alignItems: "center", gap: 8 },
  stockChip: {
    fontSize: 11.5,
    fontWeight: 700,
    padding: "3px 8px",
    borderRadius: 999,
    backgroundColor: "#DCFCE7",
    color: "#15803D",
  },
  filterBar: { display: "flex", alignItems: "center", gap: 14, marginBottom: 8 },
  checkLabel: { display: "flex", alignItems: "center", gap: 6, fontSize: 13 },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13.5 },
  th: {
    textAlign: "left",
    padding: "10px 8px",
    borderBottom: "1px solid #E5E7EB",
    color: "#6B7280",
    fontSize: 11.5,
  },
  td: { padding: "10px 8px", borderBottom: "1px solid #F3F4F6", color: "#111827" },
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