/**
 * Authentication utilities
 */

import type { UserResponse, TokenResponse } from './api';

const TOKEN_KEY = 'ligstream_access_token';
const REFRESH_TOKEN_KEY = 'ligstream_refresh_token';
const USER_KEY = 'ligstream_user';

export class AuthManager {
  /**
   * Store tokens and user data
   */
  static setAuth(tokens: TokenResponse, user: UserResponse) {
    localStorage.setItem(TOKEN_KEY, tokens.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  /**
   * Get access token
   */
  static getAccessToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  /**
   * Get refresh token
   */
  static getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  /**
   * Get stored user data
   */
  static getUser(): UserResponse | null {
    const userData = localStorage.getItem(USER_KEY);
    if (!userData) return null;
    
    try {
      return JSON.parse(userData);
    } catch {
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  static isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * Check if user is admin
   */
  static isAdmin(): boolean {
    const user = this.getUser();
    return user?.role === 'tenant_admin' || user?.role === 'super_admin';
  }

  /**
   * Check if user is super admin
   */
  static isSuperAdmin(): boolean {
    const user = this.getUser();
    return user?.role === 'super_admin';
  }

  /**
   * Clear all auth data (logout)
   */
  static clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  /**
   * Update user data
   */
  static updateUser(user: UserResponse) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

