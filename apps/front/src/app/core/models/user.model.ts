export type UserRole = 'deportista' | 'admin' | 'guest';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  provider: 'email' | 'google' | 'biometric' | 'guest';
}

export interface RegisteredAccount {
  id: string;
  fullName: string;
  email: string;
  password: string;
  role: 'deportista' | 'admin';
  provider: 'email' | 'google';
}

export interface AuthResult {
  ok: boolean;
  message: string;
  locked?: boolean;
  remainingMinutes?: number;
}
