process.env.SKIP_DB_CONNECT = '1';

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  it('/api/healthz (GET)', () => {
    return request(app.getHttpServer())
      .get('/api/healthz')
      .expect(200)
      .expect((res) => {
        const body = res.body as { ok?: boolean };
        if (!body.ok) throw new Error('Expected ok=true');
      });
  });
});
