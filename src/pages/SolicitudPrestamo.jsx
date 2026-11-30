import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createBookLoan } from "../services/loansService";

function getMaxReturnDateISO() {
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 15);
  return maxDate.toISOString().split("T")[0];
}

export default function SolicitudPrestamo() {
  const { state } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const book = state?.book;

  const todayISO = new Date().toISOString().split("T")[0];
  const maxISO = getMaxReturnDateISO();

  const [fechaDevolucionEstimada, setFechaDevolucionEstimada] = useState(maxISO);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!book) {
    return (
      <div style={{ padding: 24 }}>
        <p>No seleccionaste ningún libro.</p>
        <button type="button" onClick={() => navigate("/catalogo")}>
          Volver al catálogo
        </button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!fechaDevolucionEstimada) {
      setErrorMsg("Selecciona una fecha estimada de devolución.");
      return;
    }
    if (fechaDevolucionEstimada < todayISO || fechaDevolucionEstimada > maxISO) {
      setErrorMsg("La fecha debe estar entre hoy y máximo 15 días.");
      return;
    }

    setLoading(true);
    try {
      await createBookLoan({
        bookId: book.id || book._id,
        userId: user?.id || user?._id,
        fechaDevolucionEstimada,
      });
      navigate("/mis-prestamos");
    } catch (err) {
      setErrorMsg(err.message || "No se pudo registrar el préstamo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: "24px auto", padding: 24, background: "#fff", borderRadius: 12, border: "1px solid #E3E6EE" }}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>Solicitar préstamo</h2>
      <p><strong>Libro:</strong> {book.titulo}</p>
      <p><strong>Autor:</strong> {book.autor}</p>
      <p style={{ marginBottom: 14 }}><strong>ISBN:</strong> {book.isbn}</p>

      <form onSubmit={handleSubmit}>
        <label style={{ display: "block", fontSize: 13, fontWeight: 500, marginBottom: 6 }}>
          Fecha de devolución estimada (máx. 15 días)
        </label>
        <input
          type="date"
          min={todayISO}
          max={maxISO}
          value={fechaDevolucionEstimada}
          onChange={(e) => setFechaDevolucionEstimada(e.target.value)}
          style={{ width: "100%", height: 40, border: "1px solid #E3E6EE", borderRadius: 6, padding: "0 10px" }}
        />

        {errorMsg && <p style={{ color: "#B91C1C", fontSize: 13, marginTop: 8 }}>{errorMsg}</p>}

        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button
            type="button"
            onClick={() => navigate("/catalogo")}
            style={{ flex: 1, height: 40, borderRadius: 8, border: "1px solid #E3E6EE", background: "#fff", cursor: "pointer" }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            style={{
              flex: 1,
              height: 40,
              borderRadius: 8,
              border: 0,
              background: "#1E3A8A",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {loading ? "Confirmando..." : "Confirmar préstamo"}
          </button>
        </div>
      </form>
    </div>
  );
}