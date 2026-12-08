import { UserRole } from '../entities/user.entity';
import { EmailCodePurpose } from './request-google-code.dto';

export class VerifyGoogleCodeDto {
  email!: string;
  code!: string;
  full_name?: string;
  purpose?: EmailCodePurpose;
  password?: string;
  role?: UserRole;
  google_sub?: string;
}
