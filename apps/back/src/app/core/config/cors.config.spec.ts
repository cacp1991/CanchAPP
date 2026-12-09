import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppController } from '../../app.controller';
import { AppService } from '../../app.service';
import { buildCorsOptions, isOriginAllowed } from './cors.config';

describe('isOriginAllowed', () => {
  it('matches exact origins and strips trailing slashes from the configuration', () => {
    const allowed = ['https://canchapp.vercel.app/'];

    expect(isOriginAllowed('https://canchapp.vercel.app', allowed)).toBe(true);
    expect(isOriginAllowed('https://otra.vercel.app', allowed)).toBe(false);
  });

  it('matches wildcard patterns for preview deployments', () => {
    const allowed = ['https://canchapp-*.vercel.app'];

    expect(
      isOriginAllowed('https://canchapp-git-stg-equipo.vercel.app', allowed),
    ).toBe(true);
    expect(isOriginAllowed('https://otra-app.vercel.app', allowed)).toBe(false);
  });
});

describe('Backend CORS verification', () => {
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

  it('responds 204 with CORS headers on preflight OPTIONS from http://localhost:4200', async () => {
    const response = await fetch(`${baseUrl}/api`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:4200',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type,Authorization',
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:4200',
    );
    expect(response.headers.get('access-control-allow-credentials')).toBe(
      'true',
    );
    expect(response.headers.get('access-control-allow-methods')).toContain(
      'POST',
    );
  });

  it('allows GET requests from http://localhost:4200 with CORS origin header', async () => {
    const response = await fetch(`${baseUrl}/api`, {
      method: 'GET',
      headers: {
        Origin: 'http://localhost:4200',
      },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:4200',
    );
  });

  it('does not emit Access-Control-Allow-Origin for untrusted origins', async () => {
    const response = await fetch(`${baseUrl}/api`, {
      method: 'GET',
      headers: {
        Origin: 'http://evil.example.com',
      },
    });

    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });
});
