export type Role = 'ORGANIZER' | 'VENDOR' | 'GUEST' | 'ADMIN';

export type ActiveContext = 'personal' | 'business';

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  roles: Role[];
  activeContext: ActiveContext;
  firstName: string;
  lastName: string;
  isEmailVerified: boolean;
  createdAt: string;
};
