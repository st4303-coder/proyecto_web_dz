import { apiFetch } from "./apiFetch";

export function loginRequest(credentials) {
  return apiFetch("/auth/login", {
    method: "POST",
    body: credentials,
  });
}

export function registerRequest(userData) {
  return apiFetch("/auth/register", {
    method: "POST",
    body: { ...userData, rol: "USER" },
  });
}