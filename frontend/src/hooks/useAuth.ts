/**
 * Authentication hook for easy access to auth state and methods
 */

import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { AuthManager } from '@/lib/auth';
import { api } from '@/lib/api';
import type { UserResponse } from '@/lib/api';

export function useAuth() {
  const [user, setUser] = useState<UserResponse | null>(AuthManager.getUser());
  const [isAuthenticated, setIsAuthenticated] = useState(AuthManager.isAuthenticated());
  const [isImpersonating, setIsImpersonating] = useState(AuthManager.isImpersonating());
  const [originalUser, setOriginalUser] = useState<UserResponse | null>(AuthManager.getOriginalUser());
  const [realUser, setRealUser] = useState<UserResponse | null>(AuthManager.getRealUser());
  const [, setLocation] = useLocation();

  // Sync with localStorage changes
  useEffect(() => {
    const checkAuth = () => {
      setIsAuthenticated(AuthManager.isAuthenticated());
      setUser(AuthManager.getUser());
      setIsImpersonating(AuthManager.isImpersonating());
      setOriginalUser(AuthManager.getOriginalUser());
      setRealUser(AuthManager.getRealUser());
    };

    // Check auth on mount
    checkAuth();

    // Listen for storage events (cross-tab sync)
    window.addEventListener('storage', checkAuth);

    // Listen for same-tab auth updates
    window.addEventListener('auth:updated', checkAuth);

    // Listen for auth error events from API service
    const handleAuthError = (event: CustomEvent) => {
      console.warn('🔒 Auth error detected:', event.detail);
      forceLogout();
    };

    window.addEventListener('auth:error', handleAuthError as EventListener);

    return () => {
      window.removeEventListener('storage', checkAuth);
      window.removeEventListener('auth:updated', checkAuth);
      window.removeEventListener('auth:error', handleAuthError as EventListener);
    };
  }, []);

  /**
   * Force logout - clears auth state and redirects to login
   */
  const forceLogout = () => {
    AuthManager.clearAuth();
    setUser(null);
    setIsAuthenticated(false);
    setLocation('/login');
  };

  /**
   * Logout user
   */
  const logout = () => {
    AuthManager.clearAuth();
    setUser(null);
    setIsAuthenticated(false);
    setLocation('/login');
  };

  /**
   * Refresh current user data
   */
  const refreshUser = async () => {
    try {
      const userData = await api.getCurrentUser();
      AuthManager.updateUser(userData);
      setUser(userData);
      return userData;
    } catch (error) {
      console.error('Failed to refresh user:', error);
      // If token is invalid, logout
      logout();
      throw error;
    }
  };

  /**
   * Check if user has a specific role
   */
  const hasRole = (role: string): boolean => {
    return user?.role === role;
  };

  /**
   * Check if user is admin (tenant_admin or super_admin)
   */
  const isAdmin = (): boolean => {
    return AuthManager.isAdmin();
  };

  /**
   * Check if user is super admin
   */
  const isSuperAdmin = (): boolean => {
    return AuthManager.isSuperAdmin();
  };

  /**
   * Get access token
   */
  const getAccessToken = (): string | null => {
    return AuthManager.getAccessToken();
  };

  /**
   * Stop impersonation
   */
  const stopImpersonation = () => {
    AuthManager.stopImpersonation();
    setIsImpersonating(false);
    setOriginalUser(null);
    setRealUser(AuthManager.getRealUser());
    setUser(AuthManager.getUser());
    setLocation('/admin/users');
  };

  return {
    user,
    isAuthenticated,
    isImpersonating,
    originalUser,
    realUser,
    isAdmin,
    isSuperAdmin,
    hasRole,
    logout,
    forceLogout,
    refreshUser,
    getAccessToken,
    stopImpersonation,
  };
}

