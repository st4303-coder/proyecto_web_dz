import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getBooks } from "../services/booksService";
import AppShell, { esRolAdmin } from "../components/AppShell";

const CATEGORIAS = [
  "Todas las categorías",
  "Software",
  "Literatura",
  "Redes",
  "Bases de Datos",
  "Programación Web",
  "Matemáticas",
  "Computación",
  "Física",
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

export default function Catalogo() {
  const navigate = useNavigate();
  const { user, handleLogout } = useAuth();
  const isAdmin = checkEsAdmin(user);

  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [categoria, setCategoria] = useState("Todas las categorías");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const cargarLibros = async (
    textoBusqueda = search,
    catSeleccionada = categoria
  ) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const catParam =
        catSeleccionada === "Todas las categorías" ? "" : catSeleccionada;
      const data = await getBooks({
        search: textoBusqueda,
        categoria: catParam,
      });
      setBooks(Array.isArray(data) ? data : []);
    } catch (err) {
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
        setErrorMsg("403 · Acceso restringido.");
        return;
      }
      setErrorMsg(msg || "No se pudo cargar el catálogo de libros.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarLibros(search, categoria);
  }, [search, categoria]);

  return (
    <AppShell activeKey="Catalogo" showBack={false}>
      <div style={styles.headerBlock}>
        <h1 style={styles.title}>Catálogo</h1>
        <p style={styles.subtitle}>Busca por título o autor</p>
      </div>

      <div style={styles.filterRow}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar libro o autor..."
          style={styles.searchInput}
        />

        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          style={styles.categorySelect}
        >
          {CATEGORIAS.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && <div style={styles.errorBanner}>{errorMsg}</div>}

      {loading ? (
        <p style={styles.mutedText}>Cargando libros...</p>
      ) : books.length === 0 ? (
        <div style={styles.emptyCard}>
          <p style={styles.mutedText}>
            No se encontraron libros con los filtros seleccionados.
          </p>
        </div>
      ) : (
        <div style={styles.booksGrid}>
          {books.map((book, idx) => {
            const id = book?.id ?? book?._id ?? idx;
            const stockDisp = Number(
              book?.stockDisponible ??
                book?.disponibles ??
                book?.stockTotal ??
                0
            );
            const disponible = stockDisp > 0;

            return (
              <article key={String(id)} style={styles.bookCard}>
                <div>
                  <span style={styles.categoryBadge}>
                    {book?.categoria || "General"}
                  </span>

                  <h2 style={styles.bookTitle}>
                    {book?.titulo || "Sin título"}
                  </h2>

                  <p style={styles.bookAuthor}>
                    {book?.autor || "Autor desconocido"}
                  </p>
                </div>

                <div style={styles.cardBottom}>
                  <p style={styles.bookIsbn}>ISBN {book?.isbn || "—"}</p>

                  <span
                    style={{
                      ...styles.stockBadge,
                      ...(disponible
                        ? styles.stockAvailable
                        : styles.stockOut),
                    }}
                  >
                    {disponible ? `Con stock (${stockDisp})` : "Sin stock"}
                  </span>

                  {isAdmin ? (
                    <div
                      style={{
                        ...styles.adminStockBanner,
                        ...(disponible
                          ? styles.adminStockOk
                          : styles.adminStockEmpty),
                      }}
                    >
                      {disponible
                        ? `Con stock · ${stockDisp} disponible${
                            stockDisp === 1 ? "" : "s"
                          }`
                        : "Sin stock"}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!disponible}
                      onClick={() =>
                        navigate("/solicitar-prestamo", {
                          state: { book },
                        })
                      }
                      style={{
                        ...styles.loanBtn,
                        ...(!disponible ? styles.loanBtnDisabled : {}),
                      }}
                    >
                      {disponible ? "Solicitar préstamo" : "Sin ejemplares"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

const styles = {
  headerBlock: { marginBottom: 16 },
  title: { margin: 0, fontSize: 28, fontWeight: 800, color: "#111827" },
  subtitle: { margin: "4px 0 0", fontSize: 14, color: "#6B7280" },
  filterRow: { display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" },
  searchInput: {
    flex: 1,
    minWidth: 260,
    height: 42,
    borderRadius: 10,
    border: "1px solid #E3E6EE",
    backgroundColor: "#FFFFFF",
    padding: "0 14px",
    fontSize: 14,
    color: "#111827",
  },
  categorySelect: {
    width: 220,
    height: 42,
    borderRadius: 10,
    border: "1px solid #E3E6EE",
    backgroundColor: "#FFFFFF",
    padding: "0 12px",
    fontSize: 14,
    color: "#111827",
    cursor: "pointer",
  },
  booksGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(235px, 1fr))",
    gap: 16,
  },
  bookCard: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 14,
    padding: 18,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    minHeight: 265,
  },
  categoryBadge: {
    display: "inline-block",
    backgroundColor: "#EEF2FF",
    color: "#1E3A8A",
    fontSize: 11.5,
    fontWeight: 600,
    padding: "3px 10px",
    borderRadius: 999,
    marginBottom: 14,
  },
  bookTitle: {
    margin: "0 0 12px",
    fontSize: 16,
    fontWeight: 700,
    color: "#111827",
    lineHeight: 1.3,
  },
  bookAuthor: { margin: 0, fontSize: 13.5, color: "#6B7280" },
  cardBottom: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 18,
  },
  bookIsbn: { margin: 0, fontSize: 12, color: "#6B7280" },
  stockBadge: {
    fontSize: 12,
    fontWeight: 600,
    padding: "3px 10px",
    borderRadius: 999,
  },
  stockAvailable: { backgroundColor: "#DCFCE7", color: "#15803D" },
  stockOut: { backgroundColor: "#FEF3C7", color: "#92400E" },
  adminStockBanner: {
    width: "100%",
    height: 38,
    borderRadius: 10,
    border: "1px solid transparent",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    fontWeight: 700,
    marginTop: 2,
  },
  adminStockOk: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
    color: "#15803D",
  },
  adminStockEmpty: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    color: "#B91C1C",
  },
  loanBtn: {
    width: "100%",
    height: 38,
    borderRadius: 10,
    border: "none",
    backgroundColor: "#1E3A8A",
    color: "#FFFFFF",
    fontWeight: 600,
    fontSize: 13.5,
    cursor: "pointer",
    marginTop: 2,
  },
  loanBtnDisabled: {
    backgroundColor: "#E5E7EB",
    color: "#9CA3AF",
    cursor: "not-allowed",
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