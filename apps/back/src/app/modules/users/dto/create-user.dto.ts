import { AuthProvider, UserRole } from '../entities/user.entity';

export class CreateUserDto {
  full_name!: string;
  email!: string;
  password?: string;
  password_hash?: string | null;
  role?: UserRole;
  auth_provider?: AuthProvider;
  google_sub?: string | null;
}
