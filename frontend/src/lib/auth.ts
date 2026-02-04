/**
 * Authentication utilities
 */

import type { UserResponse, TokenResponse } from './api';

const TOKEN_KEY = 'ligstream_access_token'; 
const REFRESH_TOKEN_KEY = 'ligstream_refresh_token';
const USER_KEY = 'ligstream_user';
const IMPERSONATION_TOKEN_KEY = 'ligstream_impersonation_token';
const ORIGINAL_USER_KEY = 'ligstream_original_user';

export class AuthManager {
  /**
   * Store tokens and user data
   */
  static setAuth(tokens: TokenResponse, user: UserResponse) {
    localStorage.setItem(TOKEN_KEY, tokens.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    // Notify same-tab listeners of auth change
    window.dispatchEvent(new Event('auth:updated'));
  }

  /**
   * Get access token
   */
  static getAccessToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

   /**
   * Get impersonation token
   */
   static getImpersonationAccessToken(): string | null {
    return localStorage.getItem(IMPERSONATION_TOKEN_KEY);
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
   * Check if user is video contributor
   */
  static isVideoContributor(): boolean {
    const user = this.getUser();
    return user?.role === 'video_contributor';
  }

  /**
   * Clear all auth data (logout)
   */
  static clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    // Notify same-tab listeners of auth change
    window.dispatchEvent(new Event('auth:updated'));
  }

  /**
   * Update user data
   */
  static updateUser(user: UserResponse) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    // Notify same-tab listeners of auth change
    window.dispatchEvent(new Event('auth:updated'));
  }

  /**
   * Start impersonation session
   */
  static startImpersonation(impersonationToken: string, originalUser: UserResponse, impersonatedUser: UserResponse) {
    // Store impersonation token
    localStorage.setItem(IMPERSONATION_TOKEN_KEY, impersonationToken);
    // Store original user (admin) data
    localStorage.setItem(ORIGINAL_USER_KEY, JSON.stringify(originalUser));
    // Update current user context to impersonated user
    localStorage.setItem(USER_KEY, JSON.stringify(impersonatedUser));
  }

  /**
   * Stop impersonation session
   */
  static stopImpersonation() {
    // Get original user data
    const originalUser = this.getOriginalUser();
    if (originalUser) {
      // Restore original user context
      localStorage.setItem(USER_KEY, JSON.stringify(originalUser));
    }
    
    // Clear impersonation data
    localStorage.removeItem(IMPERSONATION_TOKEN_KEY);
    localStorage.removeItem(ORIGINAL_USER_KEY);
  }

  /**
   * Check if currently impersonating
   */
  static isImpersonating(): boolean {
    return !!localStorage.getItem(IMPERSONATION_TOKEN_KEY);
  }

  /**
   * Get impersonation token
   */
  static getImpersonationToken(): string | null {
    return localStorage.getItem(IMPERSONATION_TOKEN_KEY);
  }

  /**
   * Get original user data
   */
  static getOriginalUser(): UserResponse | null {
    const userData = localStorage.getItem(ORIGINAL_USER_KEY);
    if (!userData) return null;
    
    try {
      return JSON.parse(userData);
    } catch {
      return null;
    }
  }

  /**
   * Get real user (admin) when impersonating, otherwise current user
   */
  static getRealUser(): UserResponse | null {
    if (this.isImpersonating()) {
      return this.getOriginalUser();
    }
    return this.getUser();
  }

  /**
   * Set auth with separate tokens and user
   */
  static setAuthTokens(accessToken: string, refreshToken: string, user: UserResponse) {
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

