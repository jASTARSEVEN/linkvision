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
      
      if (user?.role === 'super_admin') {
        console.log('✅ Already authenticated as super_admin, redirecting to admin panel');
        setLocation('/admin/tenants');
      } else if (user?.role === 'tenant_admin') {
        console.log('✅ Already authenticated as tenant_admin (tenant manager), redirecting to manager panel');
        setLocation('/manager/users');
      } else if (user?.role === 'video_contributor') {
        console.log('✅ Already authenticated as video_contributor, redirecting to video streams');
        setLocation('/video/streams');
      } else {
        console.log('✅ Already authenticated as user, redirecting to dashboard');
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

