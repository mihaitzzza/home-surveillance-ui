const ACCESS_TOKEN_KEY = "home-surveillance-access-token";
const REFRESH_TOKEN_KEY = "home-surveillance-refresh-token";
const AUTH_SESSION_CHANGED_EVENT = "home-surveillance-auth-session-changed";

function notifyAuthSessionChanged() {
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGED_EVENT));
}

export function getStoredToken() {
  return window.localStorage.getItem(ACCESS_TOKEN_KEY) ?? "";
}

export function getStoredRefreshToken() {
  return window.localStorage.getItem(REFRESH_TOKEN_KEY) ?? "";
}

export function setStoredSession(accessToken, refreshToken) {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  notifyAuthSessionChanged();
}

export function clearStoredToken() {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  notifyAuthSessionChanged();
}

export function subscribeToAuthSessionChange(listener) {
  window.addEventListener(AUTH_SESSION_CHANGED_EVENT, listener);
  return () => {
    window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, listener);
  };
}
