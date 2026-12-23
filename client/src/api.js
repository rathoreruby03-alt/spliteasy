
const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "spliteasy_token";

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),

  setToken: (token) => localStorage.setItem(TOKEN_KEY, token),

  clearToken: () => localStorage.removeItem(TOKEN_KEY),
};

async function request(path, options = {}) {
  let response;

  const token = authStorage.getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      headers,
      body: options.body
        ? JSON.stringify(options.body)
        : undefined,
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Check that it is running and try again."
    );
  }

  let data = null;

  try {
    data = await response.json();
  } catch {
    // Response has no JSON body.
  }

  if (response.status === 401) {
    authStorage.clearToken();
    window.dispatchEvent(new Event("auth:unauthorized"));

    throw new Error(data?.error || "Session expired. Please log in again.");
  }

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status}).`);
  }

  return data;
}

export const api = {
  // Authentication
  register: (userData) =>
    request("/auth/register", {
      method: "POST",
      body: userData,
    }),

  login: (credentials) =>
    request("/auth/login", {
      method: "POST",
      body: credentials,
    }),

  getMe: () => request("/auth/me"),

  // Groups
  getGroups: () => request("/groups"),

  createGroup: (data) =>
    request("/groups", {
      method: "POST",
      body: data,
    }),

  deleteGroup: (id) =>
    request(`/groups/${id}`, {
      method: "DELETE",
    }),

  // Group expenses
  getExpenses: (groupId) =>
    request(`/groups/${groupId}/expenses`),

  addExpense: (groupId, data) =>
    request(`/groups/${groupId}/expenses`, {
      method: "POST",
      body: data,
    }),

  updateExpense: (groupId, expenseId, data) =>
    request(`/groups/${groupId}/expenses/${expenseId}`, {
      method: "PUT",
      body: data,
    }),

  deleteExpense: (groupId, expenseId) =>
    request(`/groups/${groupId}/expenses/${expenseId}`, {
      method: "DELETE",
    }),

      // Group settlements
  getSettlements: (groupId) =>
    request(`/groups/${groupId}/settlements`),
};
