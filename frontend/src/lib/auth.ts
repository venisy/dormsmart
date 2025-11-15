/**
 * Authentication utility functions
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'student';
  status: string;
  whatsapp_number?: string;
  filiere?: string;
  [key: string]: any;
}

import { warn } from './logger';

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    
    const user = JSON.parse(userStr);
    if (!user || !user.id || !user.role) return null;
    
    return user;
  } catch (err) {
    warn('Failed to parse stored user:', err);
    localStorage.removeItem('user');
    return null;
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token') || null;
}

export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  return !!getToken() && !!getStoredUser();
}

export function getUserRole(): 'admin' | 'student' | null {
  const user = getStoredUser();
  return user?.role || null;
}

export function logout(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function setAuth(user: AuthUser, token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', token);
}
