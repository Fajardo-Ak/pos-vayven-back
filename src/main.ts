import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS súper abierto para evitar bloqueos locales
  app.enableCors();

  // Encendemos las validaciones de los DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Limpia datos basura que intente mandar el frontend
    }),
  );

  await app.listen(4000);
}
bootstrap();
