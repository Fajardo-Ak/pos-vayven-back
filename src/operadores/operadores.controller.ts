import { Controller, Post, Get, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OperadoresService } from './operadores.service';

@Controller('operadores')
export class OperadoresController {
  constructor(private readonly operadoresService: OperadoresService) {}

  @Post('crear-prueba')
  crearPrueba() {
    return this.operadoresService.crearOperadorPrueba();
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('perfil')
  obtenerPerfil(@Request() req) {
    return {
      mensaje: 'Acceso autorizado al sistema',
      operador: req.user,
    };
  }
}
