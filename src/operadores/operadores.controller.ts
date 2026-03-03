import { Controller, Post } from '@nestjs/common';
import { OperadoresService } from './operadores.service';

@Controller('operadores')
export class OperadoresController {
  constructor(private readonly operadoresService: OperadoresService) {}

  @Post('crear-prueba')
  crearPrueba() {
    return this.operadoresService.crearOperadorPrueba();
  }
}
