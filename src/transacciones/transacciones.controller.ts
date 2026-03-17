// src/transacciones/transacciones.controller.ts
import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
} from '@nestjs/common';
import { TransaccionesService } from './transacciones.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('transacciones')
export class TransaccionesController {
  constructor(private readonly transaccionesService: TransaccionesService) {}

  // === 1. NUESTRA RUTA PÚBLICA PARA PROCESAR RECARGAS ===
  @Post('crear-tarjeta-prueba')
  crearTarjetaPrueba() {
    return this.transaccionesService.crearTarjetaPrueba();
  }

  // === 2. LA RUTA PROTEGIDA DE RECARGAS ===
  @UseGuards(AuthGuard('jwt'))
  @Post('recarga')
  async recargar(@Body() body: any, @Request() req) {
    const operadorId = req.user.id || req.user.sub;
    return await this.transaccionesService.procesarRecarga(body, operadorId);
  }
}
