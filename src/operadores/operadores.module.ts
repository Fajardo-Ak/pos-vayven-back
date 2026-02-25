import { Module } from '@nestjs/common';
import { OperadoresService } from './operadores.service';

@Module({
  providers: [OperadoresService]
})
export class OperadoresModule {}
