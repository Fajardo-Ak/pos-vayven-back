import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MetodoPago } from './dto/filtrar-transacciones.dto';

// ---------------------------------------------------------------------------
// Tipos de retorno
// ---------------------------------------------------------------------------

export interface TransaccionResumen {
  id: number;
  total: number;
  metodoPago: MetodoPago;
  fecha: Date;
}

export interface HistorialTurnoResponse {
  turnoId: number;
  estado: string;
  transacciones: TransaccionResumen[];
  totalEfectivo: number;
  totalTarjeta: number;
  totalGeneral: number;
}

export interface CierreTurnoResponse {
  turnoId: number;
  estado: 'CERRADO';
  fechaFin: Date;
  totalGeneral: number;
}

export interface TurnoActivoResponse {
  turnoId: number;
  estado: string;
  fechaInicio: Date;
}

export interface EntradaActividadReciente {
  id: number;
  total: number;
  metodoPago: string;
  fecha: Date;
}

export interface ResumenDashboardResponse {
  turnoId: number;
  totalRecaudado: number;
  actividadReciente: EntradaActividadReciente[];
}

// ---------------------------------------------------------------------------
// Tipo auxiliar para el resultado de groupBy de Prisma.
// _sum puede llegar como undefined cuando el grupo no tiene filas.
// ---------------------------------------------------------------------------

type GrupoAgregado = {
  metodoPago: string;
  _sum: { total?: number | null } | undefined;
};

// ---------------------------------------------------------------------------
// Servicio
// ---------------------------------------------------------------------------

@Injectable()
export class TurnosService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Busca el turno con estado ABIERTO mas reciente del operador indicado.
   */
  async obtenerTurnoActivo(operadorId: number): Promise<TurnoActivoResponse> {
    const turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
      orderBy: { fechaInicio: 'desc' },
    });

    if (!turno) {
      throw new NotFoundException(
        `No se encontro un turno activo para el operador ${operadorId}.`,
      );
    }

    return {
      turnoId: turno.id,
      estado: turno.estado,
      fechaInicio: turno.fechaInicio,
    };
  }

  /**
   * Devuelve el total recaudado real del turno activo y las ultimas 5
   * transacciones para el panel de dashboard.
   * El total se calcula sumando las transacciones COMPLETADAS del turno,
   * garantizando que refleje el estado real sin depender del campo
   * totalRecaudado que puede estar desactualizado.
   * @param operadorId  ID del operador autenticado extraido del JWT.
   */
  async obtenerResumenDashboard(
    operadorId: number,
  ): Promise<ResumenDashboardResponse> {
    const turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
      orderBy: { fechaInicio: 'desc' },
    });

    if (!turno) {
      // Si no hay turno activo devolvemos ceros en lugar de lanzar error,
      // para que el dashboard muestre el estado vacio sin romper la UI.
      return { turnoId: 0, totalRecaudado: 0, actividadReciente: [] };
    }

    // Calcular total real sumando transacciones completadas del turno
    const agregado = await this.prisma.transaccion.aggregate({
      where: { turnoId: turno.id, estado: 'COMPLETADA' },
      _sum: { total: true },
    });

    const totalRecaudado = Number(agregado._sum.total ?? 0);

    // Ultimas 5 transacciones del turno para actividad reciente
    const transacciones = await this.prisma.transaccion.findMany({
      where: { turnoId: turno.id },
      orderBy: { fecha: 'desc' },
      take: 5,
      select: { id: true, total: true, metodoPago: true, fecha: true },
    });

    return {
      turnoId: turno.id,
      totalRecaudado,
      actividadReciente: transacciones.map((tx) => ({
        ...tx,
        total: Number(tx.total),
      })),
    };
  }

  /**
   * Obtiene el historial de transacciones de un turno con totales calculados.
   */
  async obtenerHistorialPorTurno(
    turnoId: number,
    metodoPago?: MetodoPago,
  ): Promise<HistorialTurnoResponse> {
    const turno = await this.prisma.turno.findUnique({
      where: { id: turnoId },
    });

    if (!turno) {
      throw new NotFoundException(`Turno con id ${turnoId} no encontrado.`);
    }

    const transacciones = await this.prisma.transaccion.findMany({
      where: { turnoId, ...(metodoPago ? { metodoPago } : {}) },
      orderBy: { fecha: 'desc' },
      select: { id: true, total: true, metodoPago: true, fecha: true },
    });

    const totales = await this.calcularTotalesPorTurno(turnoId);

    return {
      turnoId,
      estado: turno.estado,
      transacciones: transacciones.map(this.mapearTransaccion),
      ...totales,
    };
  }

  /**
   * Cierra un turno activo registrando estado CERRADO y fecha de fin.
   */
  async cerrarTurno(turnoId: number): Promise<CierreTurnoResponse> {
    const turno = await this.prisma.turno.findUnique({
      where: { id: turnoId },
    });

    if (!turno) {
      throw new NotFoundException(`Turno con id ${turnoId} no encontrado.`);
    }

    if (turno.estado === 'CERRADO') {
      throw new ConflictException(
        `El turno ${turnoId} ya se encuentra cerrado.`,
      );
    }

    const ahora = new Date();

    const turnoCerrado = await this.prisma.turno.update({
      where: { id: turnoId },
      data: { estado: 'CERRADO', fechaFin: ahora },
    });

    const { totalGeneral } = await this.calcularTotalesPorTurno(turnoId);

    return {
      turnoId: turnoCerrado.id,
      estado: 'CERRADO',
      fechaFin: turnoCerrado.fechaFin ?? ahora,
      totalGeneral,
    };
  }

  // ---------------------------------------------------------------------------
  // Helpers privados
  // ---------------------------------------------------------------------------

  private async calcularTotalesPorTurno(turnoId: number): Promise<{
    totalEfectivo: number;
    totalTarjeta: number;
    totalGeneral: number;
  }> {
    const agregados = await this.prisma.transaccion.groupBy({
      by: ['metodoPago'],
      where: { turnoId },
      _sum: { total: true },
    });

    const grupos = agregados as GrupoAgregado[];
    const totalEfectivo = this.extraerSuma(grupos, MetodoPago.EFECTIVO);
    const totalTarjeta = this.extraerSuma(grupos, MetodoPago.TARJETA);

    return {
      totalEfectivo,
      totalTarjeta,
      totalGeneral: totalEfectivo + totalTarjeta,
    };
  }

  private extraerSuma(grupos: GrupoAgregado[], metodo: MetodoPago): number {
    const grupo = grupos.find((g) => g.metodoPago === metodo);
    return Number(grupo?._sum?.total ?? 0);
  }

  private mapearTransaccion(transaccion: {
    id: number;
    total: number;
    metodoPago: string;
    fecha: Date;
  }): TransaccionResumen {
    return {
      id: transaccion.id,
      total: Number(transaccion.total),
      metodoPago: transaccion.metodoPago as MetodoPago,
      fecha: transaccion.fecha,
    };
  }
}
