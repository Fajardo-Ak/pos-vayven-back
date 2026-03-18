import { Module } from '@nestjs/common';
import { TurnosController } from './turnos.controller';
import { TurnosService } from './turnos.service';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * Modulo de turnos: expone los endpoints de historial y cierre de caja.
 * Importa PrismaModule para que TurnosService pueda inyectar PrismaService.
 */
@Module({
  imports: [PrismaModule],
  controllers: [TurnosController],
  providers: [TurnosService],
})
export class TurnosModule {}
