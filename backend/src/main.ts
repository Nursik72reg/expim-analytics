import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = setupApp(app);
  await app.listen(config.port);
  new Logger('Bootstrap').log(`API: http://localhost:${config.port}`);
}

void bootstrap();
