export class CreateUserBiometricDeviceDto {
  user_id!: string;
  device_fingerprint!: string;
  public_key!: string;
  enabled?: boolean;
}
