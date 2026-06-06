import type { MeProfile } from '@/types/me';
import type { AuthUser, Role } from '@/types/user';

/** Roles list safe for legacy persisted sessions (only `role` field). */
function userRoles(user: Pick<AuthUser, 'role' | 'roles'> | MeProfile | null | undefined): Role[] {
  if (!user) return [];
  if (user.roles?.length) return user.roles;
  if (user.role) return [user.role];
  return [];
}

export function normalizeAuthUser(user: AuthUser): AuthUser {
  const roles = userRoles(user);
  return {
    ...user,
    roles,
    activeContext: user.activeContext ?? 'personal',
  };
}

export function meToAuthUser(me: MeProfile): AuthUser {
  return normalizeAuthUser({
    id: me.id,
    email: me.email,
    role: me.role,
    roles: me.roles,
    activeContext: me.activeContext,
    firstName: me.firstName,
    lastName: me.lastName,
    isEmailVerified: me.isEmailVerified,
    createdAt: me.createdAt,
  });
}

export function hasCapability(
  user: AuthUser | MeProfile | null | undefined,
  role: Role,
): boolean {
  return userRoles(user).includes(role);
}
