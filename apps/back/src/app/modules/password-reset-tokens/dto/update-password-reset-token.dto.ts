export class UpdatePasswordResetTokenDto {
  expires_at?: Date | string;
  used_at?: Date | string | null;
}
