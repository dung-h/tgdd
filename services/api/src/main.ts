import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { Express } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');

  // Required when running behind a reverse proxy (Caddy/Nginx) so req.ip and secure cookies work.
  (app.getHttpAdapter().getInstance() as Express).set('trust proxy', 1);

  app.use(
    helmet({
      // Swagger UI injects inline scripts; keep CSP off for this project scaffold.
      contentSecurityPolicy: false,
    }),
  );

  const corsOriginRaw = process.env.CORS_ORIGIN;
  const isProd = (process.env.NODE_ENV ?? '').toLowerCase() === 'production';
  const corsOrigin: boolean | string | string[] = corsOriginRaw
    ? corsOriginRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : isProd
      ? false // Same-origin in prod (reverse proxy) typically doesn't need CORS.
      : true; // Dev convenience: reflect request origin.
  app.enableCors({ origin: corsOrigin, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('TGDD-like API')
    .setDescription('NestJS API for the graduation project')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
}
void bootstrap();
