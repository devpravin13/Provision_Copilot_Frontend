import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ErrorBoundary from "./components/common/ErrorBoundary";
import ProtectedRoute from "./components/common/ProtectedRoute";
import AdminRoute from "./components/common/AdminRoute";

import LoginPage    from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import NotFoundPage from "./pages/NotFoundPage";

import UserDashboard  from "./pages/user/UserDashboard";
import NewRequestPage from "./pages/user/NewRequestPage";

import AdminDashboard     from "./pages/admin/AdminDashboard";
import AdminRequestsPage  from "./pages/admin/AdminRequestsPage";
import AdminResourcesPage from "./pages/admin/AdminResourcesPage";
import AuditLogsPage      from "./pages/admin/AuditLogsPage";

/* ── React Query client ──────────────────────────────────────────── */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

/* ── All CSS variables in one place ─────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --orange:        #ff7900;
    --orange-dark:   #d46300;
    --orange-light:  #fff4ea;
    --orange-mid:    #ffdcb8;
    --black:         #0f0f0f;
    --white:         #ffffff;
    --bg:            #f5f4f1;
    --surface:       #fafaf8;
    --text:          #1c1c1c;
    --muted:         #6a6a6a;
    --hint:          #b0aeaa;
    --line:          #e9e6e0;
    --line2:         #f0ede8;
    --green:         #1a7a40;
    --green-bg:      #f0faf4;
    --green-border:  #a8d9bc;
    --red:           #c0302a;
    --red-bg:        #fff2f1;
    --red-border:    #f5bfbc;
    --blue:          #1a5ea8;
    --blue-bg:       #eff6ff;
    --blue-border:   #b3d4f5;
    --amber:         #8c5e08;
    --amber-bg:      #fffbeb;
    --amber-border:  #f0d080;
    --purple:        #5840c0;
    --purple-bg:     #f5f3ff;
    --purple-border: #c4b8f8;
    --sans: 'DM Sans', system-ui, sans-serif;
    --mono: 'DM Mono', 'Courier New', monospace;
    --r: 8px; --r2: 12px; --r3: 16px; --r4: 20px;
    --shadow:    0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
    --shadow-md: 0 4px 12px rgba(0,0,0,0.08), 0 2px 4px rgba(0,0,0,0.04);
    --shadow-lg: 0 8px 24px rgba(0,0,0,0.10), 0 4px 8px rgba(0,0,0,0.06);
  }

  html, body, #root { min-height: 100vh; background: #f5f4f1; }

  body {
    font-family: var(--sans);
    background: var(--bg);
    color: var(--text);
    font-size: 14px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }

  input, select, textarea, button { font-family: var(--sans); }
  ::placeholder { color: var(--hint); }

  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--line); border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--hint); }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse { 0%,100%{ opacity:1; } 50%{ opacity:0.25; } }

  .page-enter { animation: fadeIn 0.25s ease both; }
`;

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <style dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />

        {/* QueryClientProvider must wrap everything that uses useQuery */}
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: "#ffffff",
                  color:      "#1c1c1c",
                  border:     "1px solid #e9e6e0",
                  fontFamily: "var(--sans)",
                  fontSize:   "13px",
                  boxShadow:  "0 4px 12px rgba(0,0,0,0.08)",
                },
                success: { iconTheme: { primary: "#ff7900", secondary: "#fff" }, duration: 3000 },
                error:   { iconTheme: { primary: "#c0302a", secondary: "#fff" }, duration: 4000 },
              }}
            />

            <Routes>
              {/* Public */}
              <Route path="/"         element={<Navigate to="/login" replace />} />
              <Route path="/login"    element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* User */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard"             element={<UserDashboard />} />
                <Route path="/dashboard/new-request" element={<NewRequestPage />} />
              </Route>

              {/* Admin */}
              <Route element={<AdminRoute />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/requests"  element={<AdminRequestsPage />} />
                <Route path="/admin/resources" element={<AdminResourcesPage />} />
                <Route path="/admin/audit"     element={<AuditLogsPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AuthProvider>
        </QueryClientProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
