// src/services/authUsersService.js
const BASE_URL = (
  import.meta.env?.VITE_API_URL || "https://proyecto-idgs9-v1.onrender.com"
).replace(/\/+$/, "");

const APP_TOKEN = "utr-idgs9-equipo-a2-e5c8c68e1ca5dad6c7185308";

function getSessionToken() {
  const direct =
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("jwt") ||
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("accessToken") ||
    "";
  if (direct) return direct;

  // Buscar JWT o token guardado dentro de algún objeto JSON en localStorage
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const val = localStorage.getItem(key) || "";
    if (val.startsWith("eyJ")) return val;
    if (val.startsWith("{")) {
      try {
        const parsed = JSON.parse(val);
        const found =
          parsed?.token ||
          parsed?.accessToken ||
          parsed?.authToken ||
          parsed?.jwt ||
          parsed?.data?.token;
        if (typeof found === "string" && found.length > 10) return found;
      } catch {
        // Ignorar si no es JSON válido
      }
    }
  }

  return "";
}

async function request(path, { method = "GET", body, requireAuth = true } = {}) {
  const headers = {
    "x-api-token": APP_TOKEN,
    "Content-Type": "application/json",
  };

  if (requireAuth) {
    const jwt = getSessionToken();
    if (jwt) {
      headers.Authorization = `Bearer ${jwt}`;
    }
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data?.message || `Error HTTP ${res.status}`);
    err.status = res.status;
    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export async function registerUser({
  nombre,
  matricula,
  email,
  password,
  rol = "USER",
}) {
  return request("/api/auth/register", {
    method: "POST",
    requireAuth: false,
    body: { nombre, matricula, email, password, rol },
  });
}

export async function loginUser({ email, password }) {
  const data = await request("/api/auth/login", {
    method: "POST",
    requireAuth: false,
    body: { email, password },
  });

  const token = data?.token || data?.accessToken || data?.data?.token;
  if (token) {
    localStorage.setItem("token", token);
  }
  return data;
}

export async function fetchUsers() {
  const data = await request("/api/users", {
    method: "GET",
    requireAuth: true,
  });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function updateUserRole(userId, rol) {
  return request(`/api/users/${userId}/role`, {
    method: "PATCH",
    requireAuth: true,
    body: { rol },
  });
}