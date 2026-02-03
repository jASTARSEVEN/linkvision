/**
 * Protected Route Component
 * Redirects to login if user is not authenticated
 * Prevents access to protected pages without authentication
 */

import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { AuthManager } from '@/lib/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requireSuperAdmin?: boolean;
  excludeVideoContributor?: boolean;
}

export default function ProtectedRoute({ 
  children, 
  requireAdmin = false,
  requireSuperAdmin = false,
  excludeVideoContributor = false
}: ProtectedRouteProps) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Check if user is authenticated
    if (!AuthManager.isAuthenticated()) {
      console.log('❌ Not authenticated, redirecting to login');
      setLocation('/');
      return;
    }

    // Check if video contributor is excluded
    if (excludeVideoContributor && AuthManager.isVideoContributor()) {
      console.log('❌ Video contributors not allowed, redirecting to video streams');
      setLocation('/video/streams');
      return;
    }

    // Check admin permission if required
    if (requireAdmin && !AuthManager.isAdmin()) {
      console.log('❌ Admin required, redirecting to dashboard');
      setLocation('/dashboard');
      return;
    }

    // Check super admin permission if required
    if (requireSuperAdmin && !AuthManager.isSuperAdmin()) {
      console.log('❌ Super admin required, redirecting to dashboard');
      setLocation('/dashboard');
      return;
    }

    console.log('✅ Access granted to protected route');
  }, [setLocation, requireAdmin, requireSuperAdmin, excludeVideoContributor]);

  // If not authenticated, don't render anything (will redirect)
  if (!AuthManager.isAuthenticated()) {
    return null;
  }

  // If video contributor is excluded and user is video contributor, don't render
  if (excludeVideoContributor && AuthManager.isVideoContributor()) {
    return null;
  }

  // If admin required but user is not admin, don't render
  if (requireAdmin && !AuthManager.isAdmin()) {
    return null;
  }

  // If super admin required but user is not super admin, don't render
  if (requireSuperAdmin && !AuthManager.isSuperAdmin()) {
    return null;
  }

  return <>{children}</>;
}

