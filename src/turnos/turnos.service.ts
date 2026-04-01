import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MetodoPago } from './dto/filtrar-transacciones.dto';
import {
  FiltrarTransaccionesPaginadasDto,
  EstadoTransaccion,
} from './dto/filtrar-transacciones-paginadas.dto';

// ---------------------------------------------------------------------------
// Tipos de retorno existentes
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

/** Estructura esperada del campo JSONB detalle en la tabla transacciones. */
interface DetalleTransaccion {
  identificador?: string;
  tipo?: string;
}

/** Fila del historial expandido con las 4 columnas que pide la ATY. */
export interface FilaHistorialATY {
  id: number;
  folio: string;
  fechaHora: Date;
  tipoOperacion: string;
  numeroTarjeta: string;
  total: number;
  metodoPago: string;
  estado: string;
}

/** Respuesta paginada del historial expandido. */
export interface HistorialPaginadoResponse {
  registros: FilaHistorialATY[];
  totalRegistros: number;
  totalMonto: number;
  totalEfectivo: number;
  totalTarjeta: number;
  pagina: number;
  totalPaginas: number;
  registrosPorPagina: number;
}

// ---------------------------------------------------------------------------
// Tipo auxiliar groupBy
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

  // -------------------------------------------------------------------------
  // Metodos existentes
  // -------------------------------------------------------------------------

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

  /*----------------------------------------------------------------------------------*/
  /**
   * Verifica si el operador tiene un turno abierto.
   * Si no lo tiene, crea uno nuevo automáticamente.
   */
  async iniciarTurno(operadorId: number): Promise<TurnoActivoResponse> {
    let turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
    });

    if (!turno) {
      turno = await this.prisma.turno.create({
        data: { operadorId, estado: 'ABIERTO' },
      });
    }

    return {
      turnoId: turno.id,
      estado: turno.estado,
      fechaInicio: turno.fechaInicio,
    };
  }

  async obtenerHistorialCortes(operadorId: number) {
    return this.prisma.turno.findMany({
      where: { operadorId, estado: 'CERRADO' },
      orderBy: { fechaFin: 'desc' },
      select: {
        id: true,
        fechaInicio: true,
        fechaFin: true,
        totalRecaudado: true,
      },
      take: 10, // Limitamos a los ultimos 10 para la vista rapida
    });
  }
  /*----------------------------------------------------------------------------------*/

  async obtenerResumenDashboard(
    operadorId: number,
  ): Promise<ResumenDashboardResponse> {
    const turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
      orderBy: { fechaInicio: 'desc' },
    });

    if (!turno) {
      return { turnoId: 0, totalRecaudado: 0, actividadReciente: [] };
    }

    const agregado = await this.prisma.transaccion.aggregate({
      where: { turnoId: turno.id, estado: 'COMPLETADA' },
      _sum: { total: true },
    });

    const transacciones = await this.prisma.transaccion.findMany({
      where: { turnoId: turno.id },
      orderBy: { fecha: 'desc' },
      take: 5,
      select: { id: true, total: true, metodoPago: true, fecha: true },
    });

    return {
      turnoId: turno.id,
      totalRecaudado: Number(agregado._sum.total ?? 0),
      actividadReciente: transacciones.map((tx) => ({
        ...tx,
        total: Number(tx.total),
      })),
    };
  }

  async obtenerHistorialPorTurno(
    turnoId: number,
    operadorId: number,
    metodoPago?: MetodoPago,
  ): Promise<HistorialTurnoResponse> {
    const turno = await this.prisma.turno.findUnique({
      where: { id: turnoId },
    });

    if (!turno) {
      throw new NotFoundException(`Turno con id ${turnoId} no encontrado.`);
    }

    if (turno.operadorId !== operadorId) {
      throw new ForbiddenException('No tienes permiso para ver este turno.');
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

  async cerrarTurno(
    turnoId: number,
    operadorId: number,
  ): Promise<CierreTurnoResponse> {
    const turno = await this.prisma.turno.findUnique({
      where: { id: turnoId, operadorId },
    });

    if (!turno) {
      throw new NotFoundException(`Turno con id ${turnoId} no encontrado.`);
    }

    if (turno.operadorId !== operadorId) {
      throw new ForbiddenException(
        'No puedes cerrar un turno que no te pertenece.',
      );
    }

    if (turno.estado === 'CERRADO') {
      throw new ConflictException(
        `El turno ${turnoId} ya se encuentra cerrado.`,
      );
    }

    const ahora = new Date();
    const { totalGeneral } = await this.calcularTotalesPorTurno(turnoId);

    const turnoCerrado = await this.prisma.turno.update({
      where: { id: turnoId },
      data: {
        estado: 'CERRADO',
        fechaFin: ahora,
        totalRecaudado: totalGeneral,
      },
    });

    return {
      turnoId: turnoCerrado.id,
      estado: 'CERRADO',
      fechaFin: turnoCerrado.fechaFin ?? ahora,
      totalGeneral,
    };
  }

  // -------------------------------------------------------------------------
  // Metodo nuevo: historial expandido con paginacion y filtros ATY
  // -------------------------------------------------------------------------

  /**
   * NOTA sobre el campo detalle: se asume estructura
   * { identificador: string, tipo: "tarjeta"|"telefono" }.
   * Si la estructura es diferente, ajustar el cast DetalleTransaccion.
   *
   * @param operadorId  ID del operador autenticado.
   * @param filtros     Parametros de paginacion y filtrado.
   */
  async obtenerHistorialPaginado(
    operadorId: number,
    filtros: FiltrarTransaccionesPaginadasDto,
  ): Promise<HistorialPaginadoResponse> {
    const pagina = filtros.pagina ?? 1;
    const registrosPorPagina = filtros.registrosPorPagina ?? 10;

    const where: Record<string, unknown> = {
      turno: { operadorId },
    };

    const filtrFecha: Record<string, Date> = {};

    // Lógica para forzar "lo recaudado en el día" si no hay filtros explícitos
    if (filtros.fechaInicio || filtros.fechaFin) {
      if (filtros.fechaInicio) {
        filtrFecha.gte = new Date(filtros.fechaInicio);
      }
      if (filtros.fechaFin) {
        const fin = new Date(filtros.fechaFin);
        fin.setHours(23, 59, 59, 999);
        filtrFecha.lte = fin;
      }
    } else {
      const hoyInicio = new Date();
      hoyInicio.setHours(0, 0, 0, 0);
      const hoyFin = new Date();
      hoyFin.setHours(23, 59, 59, 999);

      filtrFecha.gte = hoyInicio;
      filtrFecha.lte = hoyFin;
    }
    where.fecha = filtrFecha;

    if (filtros.folio) {
      const idParsed = parseInt(filtros.folio, 10);
      if (!isNaN(idParsed)) {
        where.id = idParsed;
      }
    }

    if (filtros.estado && filtros.estado !== EstadoTransaccion.TODOS) {
      where.estado = filtros.estado;
    }

    // Usamos groupBy en lugar de aggregate para desglosar por metodo de pago
    const [transacciones, totalRegistros, agregadosPorMetodo] =
      await this.prisma.$transaction([
        this.prisma.transaccion.findMany({
          where,
          orderBy: { fecha: 'desc' },
          skip: (pagina - 1) * registrosPorPagina,
          take: registrosPorPagina,
          select: {
            id: true,
            total: true,
            metodoPago: true,
            estado: true,
            fecha: true,
            detalle: true,
          },
        }),
        this.prisma.transaccion.count({ where }),
        this.prisma.transaccion.groupBy({
          by: ['metodoPago'],
          where,
          _sum: { total: true },
          orderBy: { metodoPago: 'asc' },
        }),
      ]);

    const registros = transacciones.map((tx) => this.mapearFilaATY(tx));

    const grupos = agregadosPorMetodo as GrupoAgregado[];
    // extraerSuma ya existe en tus helpers privados del service
    const totalEfectivo = this.extraerSuma(grupos, MetodoPago.EFECTIVO);
    const totalTarjeta = this.extraerSuma(grupos, MetodoPago.TARJETA);

    return {
      registros,
      totalRegistros,
      totalMonto: totalEfectivo + totalTarjeta,
      totalEfectivo,
      totalTarjeta,
      pagina,
      registrosPorPagina,
      totalPaginas: Math.ceil(totalRegistros / registrosPorPagina),
    };
  }

  // -------------------------------------------------------------------------
  // Helpers privados
  // -------------------------------------------------------------------------

  /**
   * Mapea una fila de Prisma al formato ATY de 4 columnas.
   * Extrae el numero de tarjeta del campo JSONB detalle.
   */
  private mapearFilaATY(transaccion: {
    id: number;
    total: number;
    metodoPago: string;
    estado: string;
    fecha: Date;
    detalle: unknown;
  }): FilaHistorialATY {
    const detalle = (transaccion.detalle as DetalleTransaccion) ?? {};
    const identificador = detalle.identificador ?? 'N/D';
    const tipoDetalle = detalle.tipo ?? 'tarjeta';

    return {
      id: transaccion.id,
      folio: transaccion.id.toString().padStart(6, '0'),
      fechaHora: transaccion.fecha,
      tipoOperacion:
        tipoDetalle === 'telefono' ? 'Recarga Telefono' : 'Recarga Tarjeta',
      numeroTarjeta: identificador,
      total: Number(transaccion.total),
      metodoPago: transaccion.metodoPago,
      estado: transaccion.estado,
    };
  }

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
