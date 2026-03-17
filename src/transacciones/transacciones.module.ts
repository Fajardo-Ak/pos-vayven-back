import { Module } from '@nestjs/common';
import { TransaccionesService } from './transacciones.service';
import { TransaccionesController } from './transacciones.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { OperadoresModule } from 'src/operadores/operadores.module';

@Module({
  imports: [OperadoresModule], // Importamos el módulo de Operadores para usar su servicio
  controllers: [TransaccionesController],
  providers: [TransaccionesService, PrismaService],
})
export class TransaccionesModule {}
