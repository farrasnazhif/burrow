import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

/** Everything main.ts sets up on the app. The e2e tests call it too, so they test the same pipeline. */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  // Avatars load as <img> on the web app, which runs on another port of the same site.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  // Lets auth routes read the httpOnly refresh cookie.
  app.use(cookieParser());
  // credentials: true lets the browser send that cookie from the web app's origin.
  app.enableCors({
    origin: config.get<string>('WEB_ORIGIN', 'http://localhost:3000'),
    credentials: true,
  });
  // whitelist strips unknown fields, forbidNonWhitelisted rejects them with 400, transform turns query strings into numbers etc.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
