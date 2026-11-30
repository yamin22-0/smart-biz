// Smart Biz — API client. Talks to the backend and manages the JWT.

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

function getToken() {
  return localStorage.getItem("smartbiz_token");
}

function setToken(token) {
  if (token) localStorage.setItem("smartbiz_token", token);
  else localStorage.removeItem("smartbiz_token");
}

function getStoredUser() {
  const raw = localStorage.getItem("smartbiz_user");
  return raw ? JSON.parse(raw) : null;
}

function setStoredUser(user) {
  if (user) localStorage.setItem("smartbiz_user", JSON.stringify(user));
  else localStorage.removeItem("smartbiz_user");
}

class ApiError extends Error {}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth && getToken()) headers["Authorization"] = `Bearer ${getToken()}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new ApiError("Could not reach the server. Is the backend running?");
  }

  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    /* no body */
  }

  if (res.status === 401 && auth) {
    setToken(null);
    setStoredUser(null);
  }

  if (!res.ok) {
    throw new ApiError((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body, opts) => request(path, { method: "POST", body, ...opts }),
  put: (path, body) => request(path, { method: "PUT", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  del: (path) => request(path, { method: "DELETE" }),
};

export const authStorage = { getToken, setToken, getStoredUser, setStoredUser };
export { ApiError };
