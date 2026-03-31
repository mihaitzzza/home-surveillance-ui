import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import {
  clearStoredToken,
  getStoredToken,
  setStoredSession,
  subscribeToAuthSessionChange,
} from "./auth";
import { ItemsPage } from "./pages/ItemsPage";
import { CameraPage } from "./pages/items/CameraPage";
import { DashboardPage } from "./pages/items/DashboardPage";
import { DayPage } from "./pages/items/DayPage";
import { LoginPage } from "./pages/LoginPage";

function ProtectedRoute({ children, token }) {
  if (!token) {
    return <Navigate replace to="/login" />;
  }

  return children;
}

export default function App() {
  const [token, setToken] = useState(() => getStoredToken());

  useEffect(() => {
    return subscribeToAuthSessionChange(() => {
      setToken(getStoredToken());
    });
  }, []);

  function handleLogin(nextToken, nextRefreshToken) {
    setStoredSession(nextToken, nextRefreshToken);
    setToken(nextToken);
  }

  function handleLogout() {
    clearStoredToken();
    setToken("");
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-background bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.08),transparent_28%),radial-gradient(circle_at_top_right,rgba(245,158,11,0.1),transparent_22%),linear-gradient(180deg,#f8fafc_0%,#f5f7fb_100%)] font-sans text-foreground antialiased">
        <Routes>
          <Route
            element={
              token ? (
                <Navigate replace to="/cameras" />
              ) : (
                <LoginPage onLogin={handleLogin} />
              )
            }
            path="/"
          />
          <Route
            element={
              token ? (
                <Navigate replace to="/cameras" />
              ) : (
                <LoginPage onLogin={handleLogin} />
              )
            }
            path="/login"
          />
          <Route
            element={
              <ProtectedRoute token={token}>
                <ItemsPage onLogout={handleLogout} />
              </ProtectedRoute>
            }
          >
            <Route element={<DashboardPage token={token} />} path="cameras" />
            <Route element={<CameraPage token={token} />} path="cameras/:cameraName" />
            <Route
              element={<DayPage token={token} />}
              path="cameras/:cameraName/days/:day"
            />
          </Route>
          <Route element={<Navigate replace to="/cameras" />} path="/items" />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
