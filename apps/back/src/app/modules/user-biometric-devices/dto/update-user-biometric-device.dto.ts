export class UpdateUserBiometricDeviceDto {
  public_key?: string;
  enabled?: boolean;
  failed_attempts?: number;
  last_verified_at?: Date | null;
}
