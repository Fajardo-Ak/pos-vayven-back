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
  estado: string;
  fecha: Date;
  detalle: unknown;
}

export interface ResumenDashboardResponse {
  turnoId: number;
  fechaInicio: Date | null;
  totalRecaudado: number;
  totalEfectivo: number;
  totalTarjeta: number;
  totalTransacciones: number;
  actividadReciente: EntradaActividadReciente[];
}

/** Estructura esperada del campo JSONB detalle en la tabla transacciones. */
interface DetalleTransaccion {
  identificador?: string;
  tipo?: string;
  producto?: string;
  precio?: number;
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
  // Metodos de turno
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

  /**
   * Verifica si el operador tiene un turno abierto.
   * Si no lo tiene, crea uno nuevo automaticamente.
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
      take: 10,
    });
  }

  // -------------------------------------------------------------------------
  // Dashboard
  // -------------------------------------------------------------------------

  /**
   * Resumen del turno activo para el panel de dashboard.
   *
   * Incluye el campo detalle de cada transaccion para que el frontend
   * pueda diferenciar visualmente recargas de ventas de tarjeta.
   *
   * @param operadorId  ID del operador autenticado via JWT.
   */
  async obtenerResumenDashboard(
    operadorId: number,
  ): Promise<ResumenDashboardResponse> {
    const turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
      orderBy: { fechaInicio: 'desc' },
    });

    if (!turno) {
      return {
        turnoId: 0,
        fechaInicio: null,
        totalRecaudado: 0,
        totalEfectivo: 0,
        totalTarjeta: 0,
        totalTransacciones: 0,
        actividadReciente: [],
      };
    }

    const [agregadosPorMetodo, totalTransacciones, transacciones] =
      await this.prisma.$transaction([
        this.prisma.transaccion.groupBy({
          by: ['metodoPago'],
          where: { turnoId: turno.id, estado: 'COMPLETADA' },
          _sum: { total: true },
          orderBy: { metodoPago: 'asc' },
        }),
        this.prisma.transaccion.count({
          where: { turnoId: turno.id },
        }),
        this.prisma.transaccion.findMany({
          where: { turnoId: turno.id },
          orderBy: { fecha: 'desc' },
          select: {
            id: true,
            total: true,
            metodoPago: true,
            estado: true,
            fecha: true,
            detalle: true,
          },
        }),
      ]);

    const grupos = agregadosPorMetodo as GrupoAgregado[];
    const totalEfectivo = this.extraerSuma(grupos, MetodoPago.EFECTIVO);
    const totalTarjeta = this.extraerSuma(grupos, MetodoPago.TARJETA);

    return {
      turnoId: turno.id,
      fechaInicio: turno.fechaInicio,
      totalRecaudado: totalEfectivo + totalTarjeta,
      totalEfectivo,
      totalTarjeta,
      totalTransacciones,
      actividadReciente: transacciones.map((tx) => ({
        ...tx,
        total: Number(tx.total),
      })),
    };
  }

  // -------------------------------------------------------------------------
  // Historial por turno
  // -------------------------------------------------------------------------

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
  // Historial paginado ATY
  // -------------------------------------------------------------------------

  /**
   * Historial expandido con paginacion y filtros ATY.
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
   * Mapea una fila de Prisma al formato ATY.
   *
   * Detecta el tipo de operacion en este orden de prioridad:
   *   1. detalle.tipo === "venta"    → "Venta de Tarjeta"
   *   2. detalle.tipo === "telefono" → "Recarga Telefono"
   *   3. cualquier otro             → "Recarga Tarjeta"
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
    const tipoDetalle = detalle.tipo ?? 'tarjeta';
    const identificador = detalle.identificador ?? 'N/D';

    const tipoOperacion =
      tipoDetalle === 'venta'
        ? 'Venta de Tarjeta'
        : tipoDetalle === 'telefono'
          ? 'Recarga Telefono'
          : 'Recarga Tarjeta';

    return {
      id: transaccion.id,
      folio: transaccion.id.toString().padStart(6, '0'),
      fechaHora: transaccion.fecha,
      tipoOperacion,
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
      orderBy: { metodoPago: 'asc' },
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
