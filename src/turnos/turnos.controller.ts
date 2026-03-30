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
  HistorialPaginadoResponse,
} from './turnos.service';
import { FiltrarTransaccionesDto } from './dto/filtrar-transacciones.dto';
import { FiltrarTransaccionesPaginadasDto } from './dto/filtrar-transacciones-paginadas.dto';

@Controller('turnos')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  /** GET /turnos/activo — turno ABIERTO del operador autenticado. */
  @UseGuards(AuthGuard('jwt'))
  @Get('activo')
  async obtenerTurnoActivo(
    @Request() req: { user: { id: number; numeroOperador: string } },
  ): Promise<TurnoActivoResponse> {
    return this.turnosService.obtenerTurnoActivo(req.user.id);
  }

  /** GET /turnos/dashboard-resumen — KPI y actividad reciente del dashboard. */
  @UseGuards(AuthGuard('jwt'))
  @Get('dashboard-resumen')
  async obtenerResumenDashboard(
    @Request() req: { user: { id: number; numeroOperador: string } },
  ): Promise<ResumenDashboardResponse> {
    return this.turnosService.obtenerResumenDashboard(req.user.id);
  }

  /**
   * GET /turnos/historial-paginado
   * Historial expandido con paginacion y filtros ATY.
   * Requiere JWT: filtra automaticamente por el operador autenticado.
   */
  @UseGuards(AuthGuard('jwt'))
  @Get('historial-paginado')
  async obtenerHistorialPaginado(
    @Request() req: { user: { id: number; numeroOperador: string } },
    @Query() filtros: FiltrarTransaccionesPaginadasDto,
  ): Promise<HistorialPaginadoResponse> {
    return this.turnosService.obtenerHistorialPaginado(req.user.id, filtros);
  }

  /** GET /turnos/:id/transacciones — historial simple del turno (version original). */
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

  /** PATCH /turnos/:id/cerrar — cierra el turno activo. */
  @Patch(':id/cerrar')
  @HttpCode(HttpStatus.OK)
  async cerrarTurno(
    @Param('id', ParseIntPipe) turnoId: number,
  ): Promise<CierreTurnoResponse> {
    return this.turnosService.cerrarTurno(turnoId);
  }
}
