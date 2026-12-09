import { Module } from '@nestjs/common';
import { WebAuthnService } from './webauthn.service';

@Module({
  providers: [WebAuthnService],
  exports: [WebAuthnService],
})
export class WebAuthnModule {}
