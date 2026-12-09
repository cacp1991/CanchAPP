import { AuthProvider, UserRole } from '../entities/user.entity';

export class UpdateUserDto {
  full_name?: string;
  email?: string;
  password?: string;
  password_hash?: string | null;
  role?: UserRole;
  auth_provider?: AuthProvider;
  google_sub?: string | null;
  failed_login_attempts?: number;
  locked_until?: Date | null;
}
