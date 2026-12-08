export type EmailCodePurpose = 'login' | 'register';

export class RequestGoogleCodeDto {
  email!: string;
  full_name?: string;
  purpose?: EmailCodePurpose;
}
