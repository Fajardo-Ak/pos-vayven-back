"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransaccionesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const PRECIO_TARJETA_VERDE = 25;
let TransaccionesService = class TransaccionesService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async procesarRecarga(datos, operadorId) {
        const { identificador, tipo, monto, metodoPago } = datos;
        const turno = await this.prisma.turno.findFirst({
            where: { operadorId, estado: 'ABIERTO' },
        });
        if (!turno) {
            throw new common_1.BadRequestException('No se puede procesar la recarga. No hay un turno abierto para este operador.');
        }
        const tarjeta = await this.prisma.tarjetaVaYVen.findUnique({
            where: tipo === 'tarjeta'
                ? { numeroSerie: identificador }
                : { telefono: identificador },
        });
        if (!tarjeta) {
            throw new common_1.NotFoundException(`Ninguna tarjeta asociada para el ${tipo}.`);
        }
        if (!tarjeta.activa) {
            throw new common_1.BadRequestException('Esta tarjeta se encuentra bloqueada.');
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
        }
        catch {
            throw new common_1.BadRequestException('Error interno al procesar el pago. Intente de nuevo.');
        }
    }
    async procesarVentaTarjeta(metodoPago, operadorId) {
        const turno = await this.prisma.turno.findFirst({
            where: { operadorId, estado: 'ABIERTO' },
        });
        if (!turno) {
            throw new common_1.BadRequestException('No se puede procesar la venta. No hay un turno abierto para este operador.');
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
};
exports.TransaccionesService = TransaccionesService;
exports.TransaccionesService = TransaccionesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TransaccionesService);
//# sourceMappingURL=transacciones.service.js.map