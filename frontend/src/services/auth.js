
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const TOKEN_KEY = "sankat_mitra_access_token";

export const AUTH_CHANGE_EVENT = "sankat-mitra-auth-change";

const authApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// ============================================
// AUTHENTICATION EVENTS
// ============================================

function notifyAuthChange() {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

// ============================================
// TOKEN MANAGEMENT
// ============================================

function saveToken(token, rememberMe) {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);

  if (rememberMe) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }

  notifyAuthChange();
}

export function getAccessToken() {
  return (
    localStorage.getItem(TOKEN_KEY) ||
    sessionStorage.getItem(TOKEN_KEY)
  );
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);

  notifyAuthChange();
}

// ============================================
// AUTHORIZATION HEADER
// ============================================

authApi.interceptors.request.use((config) => {
  const token = getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ============================================
// ERROR HANDLING
// ============================================

function getErrorMessage(error) {
  return (
    error.response?.data?.detail ||
    error.response?.data?.message ||
    error.message ||
    "Unable to connect to the authentication service."
  );
}

// ============================================
// USER REGISTRATION
// ============================================

export async function registerUser({
  fullName,
  email,
  phone,
  password,
}) {
  try {
    const response = await authApi.post(
      "/api/auth/register",
      {
        full_name: fullName,
        email: email.trim().toLowerCase(),
        phone: phone || null,
        password,
      }
    );

    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

// ============================================
// USER LOGIN
// ============================================

export async function loginUser({
  email,
  password,
  rememberMe = false,
}) {
  try {
    const response = await authApi.post(
      "/api/auth/login",
      {
        email: email.trim().toLowerCase(),
        password,
        remember_me: rememberMe,
      }
    );

    const { access_token, user } = response.data;

    if (!access_token) {
      throw new Error(
        "The server did not return an authentication token."
      );
    }

    saveToken(access_token, rememberMe);

    return user;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

let currentUserRequest = null;
let currentUserRequestToken = null;

// ============================================
// CURRENT USER
// ============================================

export function getCurrentUser() {
  const token = getAccessToken();

  // Reuse an active request for the same authentication token.
  if (
    currentUserRequest &&
    currentUserRequestToken === token
  ) {
    return currentUserRequest;
  }

  const request = authApi
    .get("/api/auth/me")
    .then((response) => response.data)
    .catch((error) => {
      if (
        error.response?.status === 401 &&
        getAccessToken() === token
      ) {
        clearAuthToken();
      }

      throw new Error(getErrorMessage(error));
    })
    .finally(() => {
      // Only clear the request if it is still the active one.
      if (currentUserRequest === request) {
        currentUserRequest = null;
        currentUserRequestToken = null;
      }
    });

  currentUserRequest = request;
  currentUserRequestToken = token;

  return request;
}

// ============================================
// ADMIN DASHBOARD API
// ============================================

export async function getAdminDashboard() {
  try {
    const response = await authApi.get(
      "/api/admin/dashboard"
    );

    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

// ============================================
// ADMIN USER MANAGEMENT API
// READ-ONLY
// ============================================

export async function getAdminUsers() {
  try {
    const response = await authApi.get(
      "/api/admin/users"
    );

    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

// ============================================
// FORGOT PASSWORD
// ============================================

export async function requestPasswordReset(email) {
  try {
    const response = await authApi.post(
      "/api/auth/forgot-password",
      {
        email: email.trim().toLowerCase(),
      }
    );

    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

// ============================================
// RESET PASSWORD
// ============================================

export async function resetPassword(token, newPassword) {
  try {
    const response = await authApi.post(
      "/api/auth/reset-password",
      {
        token,
        new_password: newPassword,
      }
    );

    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

// ============================================
// LOGOUT
// ============================================

export function logoutUser() {
  clearAuthToken();
}
