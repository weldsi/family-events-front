import type { ActiveContext, Role } from '@/types/user';

export type OrganizerProfileRow = {
  id: string;
  userId: string;
  preferences: Record<string, unknown>;
  timezone: string;
  createdAt: string;
  updatedAt: string;
};

export type VendorProfileRow = {
  id: string;
  userId: string;
  companyName: string;
  description: string | null;
  categories: string[];
  createdAt: string;
  updatedAt: string;
};

export type GuestProfileRow = {
  id: string;
  userId: string;
  displayName: string | null;
  dietaryNotes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MeProfile = {
  id: string;
  email: string;
  role: Role;
  roles: Role[];
  activeContext: ActiveContext;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  isEmailVerified: boolean;
  isBlocked: boolean;
  createdAt: string;
  updatedAt: string;
  organizerProfile: OrganizerProfileRow | null;
  vendorProfile: VendorProfileRow | null;
  guestProfile: GuestProfileRow | null;
};
