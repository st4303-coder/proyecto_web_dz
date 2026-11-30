import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ojoIcon from "../assets/ojo.png";
import invisibleIcon from "../assets/invisible.png";

export default function Register() {
  const { handleRegister, loading } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    nombre: "",
    matricula: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const { nombre, matricula, email, password, confirmPassword } = formData;
    if (!nombre.trim() || !matricula.trim() || !email.trim() || !password.trim()) {
      setErrorMsg("Todos los campos son obligatorios.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Las contraseñas no coinciden.");
      return;
    }

    try {
      await handleRegister({ nombre, matricula, email, password });
      navigate("/login");
    } catch (err) {
      setErrorMsg(err.message || "No se pudo completar el registro.");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brand}>Biblioteca de la UTR</div>
        <h2 style={styles.title}>Crear cuenta</h2>
        <p style={styles.subtitle}>Completa tus datos institucionales para comenzar</p>

        {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Nombre completo</label>
            <input
              type="text"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              placeholder="Ej. Ana López Ruiz"
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Matrícula</label>
            <input
              type="text"
              name="matricula"
              value={formData.matricula}
              onChange={handleChange}
              placeholder="Ej. 1234"
              style={{ ...styles.input, fontFamily: "monospace" }}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Correo institucional</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="st1234@utr.edu.mx"
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Contraseña</label>
            <div style={styles.passWrapper}>
              <input
                type={showPass ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Crea una contraseña"
                style={styles.passInput}
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label={showPass ? "Ocultar contraseña" : "Ver contraseña"}
                style={styles.eyeBtn}
              >
                <img
                  src={showPass ? invisibleIcon : ojoIcon}
                  alt={showPass ? "Ocultar" : "Ver"}
                  style={styles.eyeImg}
                />
              </button>
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Confirmar contraseña</label>
            <div style={styles.passWrapper}>
              <input
                type={showConfirmPass ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repite tu contraseña"
                style={styles.passInput}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPass((p) => !p)}
                aria-label={showConfirmPass ? "Ocultar confirmación" : "Ver confirmación"}
                style={styles.eyeBtn}
              >
                <img
                  src={showConfirmPass ? invisibleIcon : ojoIcon}
                  alt={showConfirmPass ? "Ocultar" : "Ver"}
                  style={styles.eyeImg}
                />
              </button>
            </div>
          </div>

          <div style={styles.infoBox}>
            Tu cuenta se creará con el rol <strong>USER</strong> por defecto.
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.button,
              background: loading ? "#E5E7EB" : "#1E3A8A",
              color: loading ? "#9CA3AF" : "#FFFFFF",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Registrando..." : "Crear cuenta"}
          </button>
        </form>

        <p style={styles.footerText}>
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" style={styles.link}>
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#F6F7FB",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px 16px",
    boxSizing: "border-box",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: "#FFFFFF",
    border: "1px solid #E3E6EE",
    borderRadius: 16,
    padding: 28,
    boxShadow: "0 8px 24px rgba(16, 24, 40, 0.08)",
    boxSizing: "border-box",
  },
  brand: {
    fontSize: 13,
    fontWeight: 700,
    color: "#1E3A8A",
    backgroundColor: "#EEF2FF",
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: 999,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 700,
    color: "#111827",
    margin: "0 0 4px 0",
    textAlign: "left",
  },
  subtitle: {
    fontSize: 14,
    color: "#4B5563",
    margin: "0 0 18px 0",
    textAlign: "left",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    width: "100%",
    boxSizing: "border-box",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 5,
    width: "100%",
    boxSizing: "border-box",
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: "#111827",
    textAlign: "left",
    width: "100%",
    boxSizing: "border-box",
    margin: 0,
  },
  input: {
    height: 42,
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #E3E6EE",
    borderRadius: 8,
    padding: "0 12px",
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    outline: "none",
    margin: 0,
  },
  passWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    width: "100%",
    boxSizing: "border-box",
  },
  passInput: {
    height: 42,
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid #E3E6EE",
    borderRadius: 8,
    padding: "0 44px 0 12px",
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    outline: "none",
    margin: 0,
  },
  eyeBtn: {
    position: "absolute",
    right: 6,
    top: "50%",
    transform: "translateY(-50%)",
    width: 32,
    height: 32,
    border: 0,
    borderRadius: 6,
    backgroundColor: "transparent",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    padding: 0,
    margin: 0,
  },
  eyeImg: {
    width: 20,
    height: 20,
    objectFit: "contain",
    display: "block",
  },
  infoBox: {
    backgroundColor: "#EEF2FF",
    border: "1px solid #C7D2FE",
    color: "#1E3A8A",
    fontSize: 12.5,
    padding: "10px 12px",
    borderRadius: 8,
    marginTop: 2,
    textAlign: "left",
    boxSizing: "border-box",
  },
  errorBox: {
    backgroundColor: "#FDE8E8",
    border: "1px solid #F3A5A5",
    color: "#B91C1C",
    fontSize: 13,
    padding: "10px 12px",
    borderRadius: 8,
    marginBottom: 14,
    textAlign: "left",
    boxSizing: "border-box",
  },
  button: {
    height: 44,
    width: "100%",
    border: 0,
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    marginTop: 4,
    boxSizing: "border-box",
  },
  footerText: {
    textAlign: "center",
    marginTop: 18,
    fontSize: 13.5,
    color: "#4B5563",
  },
  link: {
    color: "#1E3A8A",
    fontWeight: 600,
    textDecoration: "none",
  },
};