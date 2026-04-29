export type UserRole = 'Admin' | 'Editor' | 'Viewer';

export interface User {
  name: string;
  email: string;
  role: UserRole;
}

export const USER_ROLES: UserRole[] = ['Admin', 'Editor', 'Viewer'];
