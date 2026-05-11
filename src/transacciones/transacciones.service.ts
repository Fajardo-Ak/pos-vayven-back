// src/transacciones/transacciones.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

/** Precio fijo de venta de la Tarjeta Verde Va y Ven en sucursales. */
const PRECIO_TARJETA_VERDE = 25;

@Injectable()
export class TransaccionesService {
  constructor(private prisma: PrismaService) {}

  // -------------------------------------------------------------------------
  // Recarga de saldo
  // -------------------------------------------------------------------------

  async procesarRecarga(datos: any, operadorId: number) {
    const { identificador, tipo, monto, metodoPago } = datos;

    const turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
    });

    if (!turno) {
      throw new BadRequestException(
        'No se puede procesar la recarga. No hay un turno abierto para este operador.',
      );
    }

    const tarjeta = await this.prisma.tarjetaVaYVen.findUnique({
      where:
        tipo === 'tarjeta'
          ? { numeroSerie: identificador }
          : { telefono: identificador },
    });

    if (!tarjeta) {
      throw new NotFoundException(`Ninguna tarjeta asociada para el ${tipo}.`);
    }

    if (!tarjeta.activa) {
      throw new BadRequestException('Esta tarjeta se encuentra bloqueada.');
    }

    try {
      const [tarjetaActualizada, ticket] = await this.prisma.$transaction([
        this.prisma.tarjetaVaYVen.update({
          where: { id: tarjeta.id },
          data: { saldo: { increment: monto } },
        }),
        this.prisma.transaccion.create({
          data: {
            turnoId: turno.id,
            total: monto,
            metodoPago: metodoPago,
            detalle: {
              identificador: identificador,
              tipo: tipo,
              producto: 'Recarga de Saldo',
              monto: monto,
            },
            estado: 'COMPLETADA',
          },
        }),
      ]);

      return {
        mensaje: 'Recarga exitosa',
        nuevoSaldo: tarjetaActualizada.saldo,
        ticketId: ticket.id,
      };
    } catch {
      throw new BadRequestException(
        'Error interno al procesar el pago. Intente de nuevo.',
      );
    }
  }

  // -------------------------------------------------------------------------
  // Venta de tarjeta fisica
  // -------------------------------------------------------------------------

  /**
   * Registra la venta de una Tarjeta Verde Va y Ven fisica.
   *
   * No crea ni modifica registros en tarjetas_vayven porque la tarjeta
   * no existe en el sistema hasta que el usuario la active. El detalle
   * JSONB identifica la transaccion como venta para reportes futuros.
   *
   * El precio es fijo ($25) y se ignora cualquier monto enviado desde
   * el cliente para evitar manipulacion.
   *
   * @param metodoPago  Metodo de pago seleccionado por el operador.
   * @param operadorId  ID del operador autenticado via JWT.
   */
  async procesarVentaTarjeta(
    metodoPago: string,
    operadorId: number,
  ): Promise<{ mensaje: string; ticketId: number; total: number }> {
    const turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
    });

    if (!turno) {
      throw new BadRequestException(
        'No se puede procesar la venta. No hay un turno abierto para este operador.',
      );
    }

    const ticket = await this.prisma.transaccion.create({
      data: {
        turnoId: turno.id,
        total: PRECIO_TARJETA_VERDE,
        metodoPago: metodoPago,
        detalle: {
          producto: 'TARJETA_VERDE',
          tipo: 'venta',
          precio: PRECIO_TARJETA_VERDE,
        },
        estado: 'COMPLETADA',
      },
    });

    return {
      mensaje: 'Venta de tarjeta exitosa',
      ticketId: ticket.id,
      total: PRECIO_TARJETA_VERDE,
    };
  }

  // -------------------------------------------------------------------------
  // Utilidades de prueba
  // -------------------------------------------------------------------------

  async crearTarjetaPrueba() {
    const nuevaTarjeta = await this.prisma.tarjetaVaYVen.create({
      data: {
        numeroSerie: '5000000000793555',
        telefono: '9999999988',
        saldo: 0,
        activa: true,
      },
    });
    return { mensaje: 'Tarjeta de prueba creada', tarjeta: nuevaTarjeta };
  }
}
