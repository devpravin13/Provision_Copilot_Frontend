import { jwtDecode } from "jwt-decode";

interface JwtPayload {
  exp:    number;
  userId: string;
  role:   string;
  name:   string;
}

export const decodeToken = (token: string): JwtPayload | null => {
  try {
    return jwtDecode<JwtPayload>(token);
  } catch {
    return null;
  }
};

export const isTokenExpired = (token: string): boolean => {
  const decoded = decodeToken(token);
  if (!decoded) return true;
  return decoded.exp * 1000 < Date.now();
};

export const getTokenTimeLeft = (token: string): number => {
  const decoded = decodeToken(token);
  if (!decoded) return 0;
  return Math.max(0, decoded.exp * 1000 - Date.now());
};