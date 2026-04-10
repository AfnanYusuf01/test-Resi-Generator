import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';

export interface JWTPayload {
  user_id: number;
  username: string;
  role: 'Admin' | 'Kerani';
  exp: number;
  iat: number;
}

export function setToken(token: string): void {
  Cookies.set('token', token, {
    expires: 1, // 1 day
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

export function getToken(): string | undefined {
  return Cookies.get('token');
}

export function removeToken(): void {
  Cookies.remove('token');
}

export function decodeToken(): JWTPayload | null {
  const token = getToken();
  if (!token) return null;

  try {
    const decoded = jwtDecode<JWTPayload>(token);
    // Check expiry
    if (decoded.exp * 1000 < Date.now()) {
      removeToken();
      return null;
    }
    return decoded;
  } catch {
    removeToken();
    return null;
  }
}

export function isAuthenticated(): boolean {
  return decodeToken() !== null;
}

export function getUserRole(): 'Admin' | 'Kerani' | null {
  const payload = decodeToken();
  return payload?.role || null;
}
