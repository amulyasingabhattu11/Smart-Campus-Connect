// src/services/api.js
// Replace all localStorage calls in the React app with these

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ─── Token helpers ────────────────────────────────────────────────────────────
export const getToken  = ()          => localStorage.getItem("sc_token");
export const setToken  = (token)     => localStorage.setItem("sc_token", token);
export const clearToken = ()         => localStorage.removeItem("sc_token");

// ─── Base fetch wrapper ───────────────────────────────────────────────────────
async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (email, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (formData) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(formData),
    }),

  me: () => request("/auth/me"),
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const usersAPI = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/users${qs ? "?" + qs : ""}`);
  },

  getById: (id) => request(`/users/${id}`),

  updateProfile: (profileData) =>
    request("/users/profile", {
      method: "PUT",
      body: JSON.stringify(profileData),
    }),

  getDomainCounts: () => request("/users/domain-counts"),
};

// ─── Connections ──────────────────────────────────────────────────────────────
export const connectionsAPI = {
  getAll: () => request("/connections"),

  connect: (targetId) =>
    request(`/connections/${targetId}`, { method: "POST" }),

  disconnect: (targetId) =>
    request(`/connections/${targetId}`, { method: "DELETE" }),
};

// ─── Interests ────────────────────────────────────────────────────────────────
export const interestsAPI = {
  getAll: () => request("/interests"),
};