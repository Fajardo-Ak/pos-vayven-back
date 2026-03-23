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
  ResumenDashboardResponse,
} from './turnos.service';
import { FiltrarTransaccionesDto } from './dto/filtrar-transacciones.dto';

@Controller('turnos')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}
  /**
   * GET /turnos/activo
   * Turno ABIERTO del operador autenticado.
   */
  @UseGuards(AuthGuard('jwt'))
  @Get('activo')
  async obtenerTurnoActivo(
    @Request() req: { user: { id: number; numeroOperador: string } },
  ): Promise<TurnoActivoResponse> {
    return this.turnosService.obtenerTurnoActivo(req.user.id);
  }

  /**
   * GET /turnos/dashboard-resumen
   * Total recaudado real del turno activo y ultimas 5 transacciones.
   * Usado exclusivamente por el panel de dashboard del operador.
   */
  @UseGuards(AuthGuard('jwt'))
  @Get('dashboard-resumen')
  async obtenerResumenDashboard(
    @Request() req: { user: { id: number; numeroOperador: string } },
  ): Promise<ResumenDashboardResponse> {
    return this.turnosService.obtenerResumenDashboard(req.user.id);
  }

  /**
   * GET /turnos/:id/transacciones?metodoPago=EFECTIVO|TARJETA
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
   */
  @Patch(':id/cerrar')
  @HttpCode(HttpStatus.OK)
  async cerrarTurno(
    @Param('id', ParseIntPipe) turnoId: number,
  ): Promise<CierreTurnoResponse> {
    return this.turnosService.cerrarTurno(turnoId);
  }
}
