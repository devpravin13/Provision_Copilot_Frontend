/**
 * context/AuthContext.tsx
 *
 * Single source of truth for auth state.
 * Mock credentials are built-in here — no backend needed.
 *
 * Credentials:
 *   admin@obi.com  /  Admin@123  → role: Admin
 *   user@obi.com   /  User@123   → role: User
 */

import {
  createContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";

/* ── Types ─────────────────────────────────── */
export interface AuthUser {
  id:    number;
  name:  string;
  email: string;
  role:  "Admin" | "User";
  token: string;
}

export interface AuthCtxValue {
  user:      AuthUser | null;
  token:     string | null;
  name:      string | null;
  role:      "Admin" | "User" | null;
  isLoading: boolean;
  login:     (user: AuthUser) => void;
  logout:    () => void;
}

/* ── Mock user table ────────────────────────── */
const MOCK_USERS: Array<Omit<AuthUser, "token"> & { password: string }> = [
  { id: 1, name: "Alice",  email: "admin@obi.com", password: "Admin@123", role: "Admin" },
  { id: 2, name: "Reza",   email: "user@obi.com",  password: "User@123",  role: "User"  },
];

/**
 * Validate credentials and return an AuthUser on success, null on failure.
 * Replace this function body with a real API call when your DB is ready.
 */
export function mockLogin(email: string, password: string): AuthUser | null {
  const found = MOCK_USERS.find(
    (u) =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.password === password
  );
  if (!found) return null;
  const { password: _pw, ...rest } = found;
  return { ...rest, token: `mock-token-${rest.id}-${Date.now()}` };
}

/* ── localStorage helpers ───────────────────── */
const STORAGE_KEY = "pc_auth_user";

function readStorage(): AuthUser | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

/* ── Context ────────────────────────────────── */
export const AuthContext = createContext<AuthCtxValue>({
  user:      null,
  token:     null,
  name:      null,
  role:      null,
  isLoading: false,
  login:     () => {},
  logout:    () => {},
});

/* ── Provider ───────────────────────────────── */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readStorage());

  const login = useCallback((u: AuthUser) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  const value: AuthCtxValue = {
    user,
    token:     user?.token ?? null,
    name:      user?.name  ?? null,
    role:      user?.role  ?? null,
    isLoading: false,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
