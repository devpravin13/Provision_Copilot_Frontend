import {
  createContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { jwtDecode } from "jwt-decode";
import axiosInstance from "../api/axios";

export interface AuthUser {
  token:  string;
  userId: number;
  name:   string;
  role:   string;
}

interface JwtPayload { exp: number; }

interface AuthContextType {
  token:     string | null;
  userId:    number | null;
  name:      string | null;
  role:      string | null;
  isLoading: boolean;
  login:     (user: AuthUser) => void;
  logout:    () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token,     setToken]     = useState<string | null>(null);
  const [userId,    setUserId]    = useState<number | null>(null);
  const [name,      setName]      = useState<string | null>(null);
  const [role,      setRole]      = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const expiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAuth = () => {
    localStorage.clear();
    delete axiosInstance.defaults.headers.common["Authorization"];
    setToken(null);
    setUserId(null);
    setName(null);
    setRole(null);
  };

  const scheduleAutoLogout = (token: string) => {
    if (expiryTimer.current) clearTimeout(expiryTimer.current);
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      const msLeft  = decoded.exp * 1000 - Date.now();
      if (msLeft <= 0) {
        clearAuth();
        return;
      }
      expiryTimer.current = setTimeout(() => {
        clearAuth();
        window.location.href = "/login";
      }, msLeft);
    } catch {
      clearAuth();
    }
  };

  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    if (storedToken) {
      try {
        const decoded = jwtDecode<JwtPayload>(storedToken);
        if (decoded.exp * 1000 > Date.now()) {
          setToken(storedToken);
          setUserId(Number(localStorage.getItem("userId")));
          setName(localStorage.getItem("name"));
          setRole(localStorage.getItem("role"));
          axiosInstance.defaults.headers.common["Authorization"] =
            `Bearer ${storedToken}`;
          scheduleAutoLogout(storedToken);
        } else {
          localStorage.clear();
        }
      } catch {
        localStorage.clear();
      }
    }
    setIsLoading(false);
    return () => {
      if (expiryTimer.current) clearTimeout(expiryTimer.current);
    };
  }, []);

  const login = (user: AuthUser) => {
    localStorage.setItem("token",  user.token);
    localStorage.setItem("userId", String(user.userId));
    localStorage.setItem("name",   user.name);
    localStorage.setItem("role",   user.role);
    setToken(user.token);
    setUserId(user.userId);
    setName(user.name);
    setRole(user.role);
    axiosInstance.defaults.headers.common["Authorization"] =
      `Bearer ${user.token}`;
    scheduleAutoLogout(user.token);
  };

  const logout = () => {
    if (expiryTimer.current) clearTimeout(expiryTimer.current);
    clearAuth();
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider
      value={{ token, userId, name, role, isLoading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}