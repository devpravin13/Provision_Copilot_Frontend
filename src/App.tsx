import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ErrorBoundary from "./components/common/ErrorBoundary";
import ProtectedRoute from "./components/common/ProtectedRoute";
import AdminRoute from "./components/common/AdminRoute";

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import NotFoundPage from "./pages/NotFoundPage";

import UserDashboard from "./pages/user/UserDashboard";
import NewRequestPage from "./pages/user/NewRequestPage";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminRequestsPage from "./pages/admin/AdminRequestsPage";
import AdminResourcesPage from "./pages/admin/AdminResourcesPage";
import AuditLogsPage from "./pages/admin/AuditLogsPage";

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background:  "#111",
                color:       "#fff",
                border:      "1px solid #333",
                fontFamily:  "'DM Mono', monospace",
                fontSize:    "13px",
                maxWidth:    "420px",
              },
              success: {
                iconTheme: { primary: "#ff7900", secondary: "#111" },
                duration:  3000,
              },
              error: {
                iconTheme: { primary: "#ef4444", secondary: "#111" },
                duration:  4000,
              },
            }}
          />
          <Routes>
            {/* Public */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* User */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/dashboard/new-request" element={<NewRequestPage />} />
            </Route>

            {/* Admin */}
            <Route element={<AdminRoute />}>
              <Route path="/admin/dashboard"  element={<AdminDashboard />} />
              <Route path="/admin/requests"   element={<AdminRequestsPage />} />
              <Route path="/admin/resources"  element={<AdminResourcesPage />} />
              <Route path="/admin/audit"      element={<AuditLogsPage />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}