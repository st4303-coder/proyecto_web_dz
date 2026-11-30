import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ojoIcon from "../assets/ojo.png";
import invisibleIcon from "../assets/invisible.png";

export default function Login() {
  const { handleLogin, loading } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!formData.email.trim() || !formData.password.trim()) {
      setErrorMsg("Completa tu correo y contraseña.");
      return;
    }

    try {
      await handleLogin(formData);
      navigate("/catalogo");
    } catch (err) {
      setErrorMsg(err.message || "Correo o contraseña incorrectos.");
    }
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        minHeight: "100vh",
        background: "#F6F7FB",
      }}
    >
      <div
        style={{
          background: "linear-gradient(160deg, #1E3A8A, #16296B)",
          color: "#fff",
          padding: "56px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "16px",
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 18 }}>Biblioteca de la UTR</div>
        <h2 style={{ fontSize: 34, lineHeight: 1.2 }}>
          Todo el conocimiento, a un préstamo de distancia
        </h2>
        <p style={{ opacity: 0.85 }}>
          Consulta el catálogo y administra tus préstamos desde cualquier
          dispositivo.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          placeItems: "center",
          background: "#fff",
          padding: 32,
        }}
      >
        <div style={{ width: "100%", maxWidth: 380 }}>
          <h2 style={{ fontSize: 24, color: "#111827", marginBottom: 4 }}>
            Iniciar sesión
          </h2>
          <p style={{ color: "#4B5563", marginBottom: 18 }}>
            Accede con tu correo institucional
          </p>

          {errorMsg && (
            <div
              style={{
                background: "#FDE8E8",
                border: "1px solid #F3A5A5",
                color: "#B91C1C",
                padding: "10px 12px",
                borderRadius: 8,
                marginBottom: 14,
                fontSize: 13,
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 14 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 500,
                  marginBottom: 5,
                }}
              >
                Correo
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="st1234@utr.edu.mx"
                style={{
                  width: "100%",
                  height: 40,
                  border: "1px solid #E3E6EE",
                  borderRadius: 6,
                  padding: "0 12px",
                }}
              />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 500,
                  marginBottom: 5,
                }}
              >
                Contraseña
              </label>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  type={showPass ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  style={{
                    flex: 1,
                    height: 40,
                    border: "1px solid #E3E6EE",
                    borderRadius: 6,
                    padding: "0 12px",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={
                    showPass ? "Ocultar contraseña" : "Ver contraseña"
                  }
                  style={{
                    width: 40,
                    height: 40,
                    border: "1px solid #E3E6EE",
                    borderRadius: 6,
                    background: "#fff",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <img
                    src={showPass ? invisibleIcon : ojoIcon}
                    alt={showPass ? "Ocultar" : "Ver"}
                    style={{ width: 20, height: 20, objectFit: "contain" }}
                  />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                height: 40,
                borderRadius: 8,
                border: 0,
                background: loading ? "#E5E7EB" : "#1E3A8A",
                color: loading ? "#9CA3AF" : "#fff",
                fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: 16, color: "#4B5563" }}>
            ¿No tienes cuenta?{" "}
            <Link to="/register" style={{ color: "#1E3A8A", fontWeight: 600 }}>
              Regístrate
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
