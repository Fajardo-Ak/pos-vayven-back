// src/transacciones/transacciones.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class TransaccionesService {
  constructor(private prisma: PrismaService) {}

  async procesarRecarga(datos: any, operadorId: number) {
    const { identificador, tipo, monto, metodoPago } = datos;

    // 1. Verificar que el operador tenga un Turno ABIERTO
    let turno = await this.prisma.turno.findFirst({
      where: { operadorId, estado: 'ABIERTO' },
    });

    // (TRUCO DE DESARROLLO: Si no has programado el botón de "Abrir Caja",
    // te creamos un turno automáticamente aquí para que puedas hacer pruebas hoy)
    if (!turno) {
      turno = await this.prisma.turno.create({
        data: { operadorId, estado: 'ABIERTO' },
      });
    }

    // 2. Buscar la tarjeta (por número de serie o por teléfono)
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

    // 3. Ejecutar la Transacción Segura (ACID)
    try {
      const [tarjetaActualizada, ticket] = await this.prisma.$transaction([
        // Acción A: Sumar el saldo a la tarjeta
        this.prisma.tarjetaVaYVen.update({
          where: { id: tarjeta.id },
          data: { saldo: { increment: monto } },
        }),

        // Acción B: Guardar el registro de la venta
        this.prisma.transaccion.create({
          data: {
            turnoId: turno.id,
            total: monto,
            metodoPago: metodoPago,
            // Cambiamos el arreglo por un objeto que incluye identificador y tipo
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
    } catch (error) {
      throw new BadRequestException(
        'Error interno al procesar el pago. Intente de nuevo.',
      );
    }
  }

  // --- RUTA TEMPORAL PARA CREAR UNA TARJETA DE PRUEBA ---
  async crearTarjetaPrueba() {
    const nuevaTarjeta = await this.prisma.tarjetaVaYVen.create({
      data: {
        numeroSerie: '5000000000111111',
        telefono: '9999999999',
        saldo: 0,
        activa: true,
      },
    });
    return { mensaje: 'Tarjeta de prueba creada', tarjeta: nuevaTarjeta };
  }
}
