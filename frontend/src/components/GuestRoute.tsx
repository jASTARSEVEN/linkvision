/**
 * Guest Route Component
 * Redirects authenticated users away from login/signup pages to their dashboard
 */

import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { AuthManager } from '@/lib/auth';

interface GuestRouteProps {
  children: React.ReactNode;
}

export default function GuestRoute({ children }: GuestRouteProps) {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // If user is already authenticated, redirect them to appropriate page
    if (AuthManager.isAuthenticated()) {
      const user = AuthManager.getUser();
      
      if (user?.role === 'super_admin' || user?.role === 'tenant_admin') {
        console.log('✅ Already authenticated as admin, redirecting to admin panel');
        setLocation('/admin/tenants');
      } else {
        console.log('✅ Already authenticated, redirecting to dashboard');
        setLocation('/dashboard');
      }
    }
  }, [setLocation]);

  // If authenticated, don't render the guest page (will redirect)
  if (AuthManager.isAuthenticated()) {
    return null;
  }

  return <>{children}</>;
}

