// src/transacciones/transacciones.controller.ts
import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TransaccionesService } from './transacciones.service';

@Controller('transacciones')
export class TransaccionesController {
  constructor(private readonly transaccionesService: TransaccionesService) {}

  /** POST /transacciones/crear-tarjeta-prueba — ruta publica de utilidad. */
  @Post('crear-tarjeta-prueba')
  crearTarjetaPrueba() {
    return this.transaccionesService.crearTarjetaPrueba();
  }

  /** POST /transacciones/recarga — procesa una recarga de saldo. */
  @UseGuards(AuthGuard('jwt'))
  @Post('recarga')
  async recargar(
    @Body() body: any,
    @Request() req: { user: { id: number; sub: number } },
  ) {
    const operadorId = req.user.id || req.user.sub;
    return this.transaccionesService.procesarRecarga(body, operadorId);
  }

  /**
   * POST /transacciones/venta-tarjeta — registra la venta de una Tarjeta Verde.
   *
   * El precio ($25) lo fija el backend — el cliente solo envia el metodo de pago.
   * Requiere JWT: el turno activo se resuelve internamente por operadorId.
   *
   * Body: { metodoPago: "EFECTIVO" | "TARJETA" }
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('venta-tarjeta')
  @HttpCode(HttpStatus.OK)
  async venderTarjeta(
    @Body() body: { metodoPago: string },
    @Request() req: { user: { id: number; sub: number } },
  ) {
    const operadorId = req.user.id || req.user.sub;
    return this.transaccionesService.procesarVentaTarjeta(
      body.metodoPago,
      operadorId,
    );
  }
}
