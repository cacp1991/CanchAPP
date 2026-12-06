export class RegisterBiometricPatternDto {
  user_id?: string;
  email?: string;
  pattern!: string;
  device_name?: string;
}
