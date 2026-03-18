import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  TurnosService,
  HistorialTurnoResponse,
  CierreTurnoResponse,
  TurnoActivoResponse,
} from './turnos.service';
import { FiltrarTransaccionesDto } from './dto/filtrar-transacciones.dto';

/**
 * Controlador para operaciones de consulta y cierre de turnos.
 * Ruta base: /turnos
 */
@Controller('turnos')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  /**
   * GET /turnos/activo
   * Devuelve el turno con estado ABIERTO del operador autenticado.
   * El frontend lo llama al montar la vista para obtener el turnoId
   * sin depender de localStorage ni de un flujo de inicio explicito.
   *
   * Requiere que el JWT guard este activo y que req.user.sub contenga
   * el operadorId. Ajusta req.user.<campo> segun tu implementacion de JWT.
   */
  @UseGuards(AuthGuard('jwt'))
  @Get('activo')
  async obtenerTurnoActivo(
    @Request() req: { user: { id: number; numeroOperador: string } },
  ): Promise<TurnoActivoResponse> {
    return this.turnosService.obtenerTurnoActivo(req.user.id);
  }

  /**
   * GET /turnos/:id/transacciones?metodoPago=EFECTIVO|TARJETA
   * Devuelve las transacciones del turno con totales calculados.
   */
  @Get(':id/transacciones')
  async obtenerHistorial(
    @Param('id', ParseIntPipe) turnoId: number,
    @Query() filtros: FiltrarTransaccionesDto,
  ): Promise<HistorialTurnoResponse> {
    return this.turnosService.obtenerHistorialPorTurno(
      turnoId,
      filtros.metodoPago,
    );
  }

  /**
   * PATCH /turnos/:id/cerrar
   * Cierra el turno activo. Devuelve 409 si ya estaba cerrado.
   */
  @Patch(':id/cerrar')
  @HttpCode(HttpStatus.OK)
  async cerrarTurno(
    @Param('id', ParseIntPipe) turnoId: number,
  ): Promise<CierreTurnoResponse> {
    return this.turnosService.cerrarTurno(turnoId);
  }
}
