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
exports.TurnosService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const filtrar_transacciones_dto_1 = require("./dto/filtrar-transacciones.dto");
let TurnosService = class TurnosService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async obtenerTurnoActivo(operadorId) {
        const turno = await this.prisma.turno.findFirst({
            where: { operadorId, estado: 'ABIERTO' },
            orderBy: { fechaInicio: 'desc' },
        });
        if (!turno) {
            throw new common_1.NotFoundException(`No se encontro un turno activo para el operador ${operadorId}.`);
        }
        return {
            turnoId: turno.id,
            estado: turno.estado,
            fechaInicio: turno.fechaInicio,
        };
    }
    async obtenerResumenDashboard(operadorId) {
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
        const totalRecaudado = Number(agregado._sum.total ?? 0);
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
    async obtenerHistorialPorTurno(turnoId, metodoPago) {
        const turno = await this.prisma.turno.findUnique({
            where: { id: turnoId },
        });
        if (!turno) {
            throw new common_1.NotFoundException(`Turno con id ${turnoId} no encontrado.`);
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
    async cerrarTurno(turnoId) {
        const turno = await this.prisma.turno.findUnique({
            where: { id: turnoId },
        });
        if (!turno) {
            throw new common_1.NotFoundException(`Turno con id ${turnoId} no encontrado.`);
        }
        if (turno.estado === 'CERRADO') {
            throw new common_1.ConflictException(`El turno ${turnoId} ya se encuentra cerrado.`);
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
    async calcularTotalesPorTurno(turnoId) {
        const agregados = await this.prisma.transaccion.groupBy({
            by: ['metodoPago'],
            where: { turnoId },
            _sum: { total: true },
        });
        const grupos = agregados;
        const totalEfectivo = this.extraerSuma(grupos, filtrar_transacciones_dto_1.MetodoPago.EFECTIVO);
        const totalTarjeta = this.extraerSuma(grupos, filtrar_transacciones_dto_1.MetodoPago.TARJETA);
        return {
            totalEfectivo,
            totalTarjeta,
            totalGeneral: totalEfectivo + totalTarjeta,
        };
    }
    extraerSuma(grupos, metodo) {
        const grupo = grupos.find((g) => g.metodoPago === metodo);
        return Number(grupo?._sum?.total ?? 0);
    }
    mapearTransaccion(transaccion) {
        return {
            id: transaccion.id,
            total: Number(transaccion.total),
            metodoPago: transaccion.metodoPago,
            fecha: transaccion.fecha,
        };
    }
};
exports.TurnosService = TurnosService;
exports.TurnosService = TurnosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TurnosService);
//# sourceMappingURL=turnos.service.js.map