import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { hasCapability } from '@/lib/me-mapper';
import { useAuthStore } from '@/stores/auth-store';
import type { ActiveContext, Role } from '@/types/user';

type Props = {
  roles: Role[];
  context?: ActiveContext;
  children: ReactNode;
};

export function RequireCapability({ roles, context, children }: Props) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const okRole = roles.some((r) => hasCapability(user, r));
  const okContext = !context || user.activeContext === context;

  if (!okRole || !okContext) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
