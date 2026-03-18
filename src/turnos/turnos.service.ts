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
   * Se usa al montar la vista de historial cuando aun no hay flujo de
   * inicio de turno explicito en el frontend.
   * @param operadorId  ID del operador autenticado.
   * @returns Datos basicos del turno activo.
   */
  async obtenerTurnoActivo(operadorId: number): Promise<TurnoActivoResponse> {
    const turno = await this.prisma.turno.findFirst({
      where: {
        operadorId,
        estado: 'ABIERTO',
      },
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
   * Obtiene el historial de transacciones de un turno con totales calculados.
   * @param turnoId  ID entero del turno a consultar.
   * @param metodoPago  Filtro opcional: 'EFECTIVO' | 'TARJETA'.
   * @returns Resumen del turno con sus transacciones y subtotales por metodo.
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
      where: {
        turnoId,
        ...(metodoPago ? { metodoPago } : {}),
      },
      orderBy: { fecha: 'desc' },
      select: {
        id: true,
        total: true,
        metodoPago: true,
        fecha: true,
      },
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
   * Lanza ConflictException si el turno ya esta cerrado.
   * @param turnoId  ID entero del turno a cerrar.
   * @returns Confirmacion del cierre con fechaFin y total acumulado.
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
      data: {
        estado: 'CERRADO',
        fechaFin: ahora,
      },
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
