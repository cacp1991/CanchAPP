import { Injectable } from '@nestjs/common';

export interface AppHealth {
  status: 'ok';
  service: 'canchapp-back';
  uptimeSeconds: number;
  timestamp: string;
}

@Injectable()
export class AppService {
  getData(): { message: string } {
    return { message: 'Hello API cristian' };
  }

  getHealth(): AppHealth {
    return {
      status: 'ok',
      service: 'canchapp-back',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
