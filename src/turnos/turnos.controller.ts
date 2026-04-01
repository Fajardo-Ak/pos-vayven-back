import {
  Controller,
  Get,
  Post,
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

  /*----------------------------------------------------------------------*/
  /** POST /turnos/iniciar — Crea o recupera el turno del día tras el login. */
  @UseGuards(AuthGuard('jwt'))
  @Post('iniciar')
  @HttpCode(HttpStatus.OK)
  async iniciarTurno(
    @Request() req: { user: { id: number } },
  ): Promise<TurnoActivoResponse> {
    return this.turnosService.iniciarTurno(req.user.id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('historial-cortes')
  async obtenerHistorialCortes(@Request() req: { user: { id: number } }) {
    return this.turnosService.obtenerHistorialCortes(req.user.id);
  }
  /*----------------------------------------------------------------------*/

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
  @UseGuards(AuthGuard('jwt'))
  @Get(':id/transacciones')
  async obtenerHistorial(
    @Request() req: { user: { id: number } },
    @Param('id', ParseIntPipe) turnoId: number,
    @Query() filtros: FiltrarTransaccionesDto,
  ): Promise<HistorialTurnoResponse> {
    return this.turnosService.obtenerHistorialPorTurno(
      turnoId,
      req.user.id,
      filtros.metodoPago,
    );
  }

  /** PATCH /turnos/:id/cerrar — cierra el turno activo. */
  @UseGuards(AuthGuard('jwt'))
  @Patch(':id/cerrar')
  @HttpCode(HttpStatus.OK)
  async cerrarTurno(
    @Request() req: { user: { id: number } },
    @Param('id', ParseIntPipe) turnoId: number,
  ): Promise<CierreTurnoResponse> {
    return this.turnosService.cerrarTurno(turnoId, req.user.id);
  }
}
