import { NestFactory } from '@nestjs/core';
import { webOrigin } from './auth/service.js';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    credentials: true,
    origin: webOrigin(),
  });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
