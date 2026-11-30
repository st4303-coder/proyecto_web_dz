import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getBooks, createBook, updateBook } from "../services/booksService";
import AppShell, { esRolAdmin } from "../components/AppShell";

const CATEGORIAS = [
  "Software",
  "Literatura",
  "Redes",
  "Bases de Datos",
  "Programación Web",
  "Matemáticas",
  "Computación",
  "Física",
  "Ingeniería",
  "Química",
];

export default function CrearLibro() {
  const navigate = useNavigate();
  const { user, handleLogout } = useAuth();
  const isAdmin = esRolAdmin(user);

  const [editingBookId, setEditingBookId] = useState(null);
  const [isbn, setIsbn] = useState("");
  const [titulo, setTitulo] = useState("");
  const [autor, setAutor] = useState("");
  const [categoria, setCategoria] = useState("Software");
  const [stockTotal, setStockTotal] = useState("1");
  const [books, setBooks] = useState([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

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
    setErrorMsg(msg || "Error al guardar el libro.");
  };

  const cargarLibros = async () => {
    try {
      const data = await getBooks();
      setBooks(Array.isArray(data) ? data : []);
    } catch (err) {
      await manejarError(err);
    }
  };

  useEffect(() => {
    if (isAdmin) cargarLibros();
  }, [isAdmin]);

  const limpiar = () => {
    setEditingBookId(null);
    setIsbn("");
    setTitulo("");
    setAutor("");
    setCategoria("Software");
    setStockTotal("1");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) {
      setErrorMsg("403 · Acceso restringido.");
      return;
    }
    const stockNum = Number(stockTotal);
    if (!titulo.trim() || !autor.trim() || !stockNum || stockNum < 1) {
      setErrorMsg("Completa título, autor y un stock total válido (mínimo 1).");
      return;
    }
    if (!editingBookId && !isbn.trim()) {
      setErrorMsg("Completa el ISBN del libro.");
      return;
    }

    setSaving(true);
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
        setStatusMsg("Libro creado correctamente.");
      }
      limpiar();
      await cargarLibros();
    } catch (err) {
      await manejarError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell activeKey="CrearLibro" showBack={true}>
      {!isAdmin ? (
        <div style={styles.card}>
          <div style={styles.errorText}>403 · Acceso restringido</div>
          <h2 style={styles.sectionTitle}>Solo para administradores</h2>
          <p style={styles.muted}>
            Tu cuenta actual no tiene permisos para crear o editar libros.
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
          <h1 style={styles.pageTitle}>
            {editingBookId ? "Editar libro" : "Registrar libro"}
          </h1>

          {statusMsg && <div style={styles.successBox}>{statusMsg}</div>}
          {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

          <div style={styles.twoCol}>
            <form onSubmit={handleSubmit} style={styles.card}>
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
                placeholder="Título del libro"
                style={styles.input}
              />

              <label style={styles.label}>Autor</label>
              <input
                type="text"
                value={autor}
                onChange={(e) => setAutor(e.target.value)}
                placeholder="Nombre del autor"
                style={styles.input}
              />

              <label style={styles.label}>Categoría</label>
              <select
                value={categoria}
                disabled={Boolean(editingBookId)}
                onChange={(e) => setCategoria(e.target.value)}
                style={styles.input}
              >
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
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
                <button type="submit" disabled={saving} style={styles.primaryBtn}>
                  {saving
                    ? "Guardando..."
                    : editingBookId
                    ? "Actualizar libro"
                    : "Guardar libro"}
                </button>
                <button type="button" onClick={limpiar} style={styles.secondaryBtn}>
                  Limpiar
                </button>
              </div>
            </form>

            <div style={styles.card}>
              <h2 style={styles.sectionTitle}>Libros recientes</h2>
              {books.map((book, idx) => {
                const id = book?.id ?? book?._id ?? idx;
                return (
                  <div key={String(id)} style={styles.recentRow}>
                    <div>
                      <div style={styles.rowMain}>{book?.titulo}</div>
                      <div style={styles.rowSub}>
                        {book?.autor} · ISBN {book?.isbn || "—"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBookId(book?.id ?? book?._id);
                        setIsbn(book?.isbn || "");
                        setTitulo(book?.titulo || "");
                        setAutor(book?.autor || "");
                        setCategoria(book?.categoria || "Software");
                        setStockTotal(
                          String(book?.stockTotal ?? book?.stockDisponible ?? 1)
                        );
                      }}
                      style={styles.smallBtn}
                    >
                      Editar
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}

const styles = {
  pageTitle: { margin: "0 0 16px", fontSize: 26, fontWeight: 800, color: "#111827" },
  sectionTitle: { margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: "#111827" },
  muted: { margin: "4px 0 8px", fontSize: 13.5, color: "#6B7280" },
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