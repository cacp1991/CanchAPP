import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppController } from '../../app.controller';
import { AppService } from '../../app.service';
import { buildCorsOptions } from './cors.config';
import {
  applySecurityHeaders,
  COOP_OAUTH_POPUP_POLICY,
} from './security-headers.config';

describe('Backend Security Headers & OAuth COOP verification', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: new AppService(),
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.enableCors(buildCorsOptions());
    app.use(applySecurityHeaders);
    app.setGlobalPrefix('api');
    await app.init();
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('emits Cross-Origin-Opener-Policy: same-origin-allow-popups without restrictive COEP', async () => {
    const response = await fetch(`${baseUrl}/api`, {
      method: 'GET',
      headers: {
        Origin: 'http://localhost:4200',
      },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('cross-origin-opener-policy')).toBe(
      COOP_OAUTH_POPUP_POLICY,
    );
    expect(response.headers.get('cross-origin-embedder-policy')).toBeNull();
  });

  it('preserves strict CORS origin filtering alongside COOP header', async () => {
    const trusted = await fetch(`${baseUrl}/api`, {
      method: 'GET',
      headers: {
        Origin: 'http://localhost:4200',
      },
    });
    expect(trusted.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:4200',
    );
    expect(trusted.headers.get('access-control-allow-credentials')).toBe(
      'true',
    );

    const untrusted = await fetch(`${baseUrl}/api`, {
      method: 'GET',
      headers: {
        Origin: 'http://evil.example.com',
      },
    });
    expect(untrusted.headers.get('access-control-allow-origin')).toBeNull();
    expect(untrusted.headers.get('cross-origin-opener-policy')).toBe(
      COOP_OAUTH_POPUP_POLICY,
    );
  });
});
