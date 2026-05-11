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
const filtrar_transacciones_paginadas_dto_1 = require("./dto/filtrar-transacciones-paginadas.dto");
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
    async iniciarTurno(operadorId) {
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
    async obtenerHistorialCortes(operadorId) {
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
    async obtenerResumenDashboard(operadorId) {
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
        const [agregadosPorMetodo, totalTransacciones, transacciones] = await this.prisma.$transaction([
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
        const grupos = agregadosPorMetodo;
        const totalEfectivo = this.extraerSuma(grupos, filtrar_transacciones_dto_1.MetodoPago.EFECTIVO);
        const totalTarjeta = this.extraerSuma(grupos, filtrar_transacciones_dto_1.MetodoPago.TARJETA);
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
    async obtenerHistorialPorTurno(turnoId, operadorId, metodoPago) {
        const turno = await this.prisma.turno.findUnique({
            where: { id: turnoId },
        });
        if (!turno) {
            throw new common_1.NotFoundException(`Turno con id ${turnoId} no encontrado.`);
        }
        if (turno.operadorId !== operadorId) {
            throw new common_1.ForbiddenException('No tienes permiso para ver este turno.');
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
    async cerrarTurno(turnoId, operadorId) {
        const turno = await this.prisma.turno.findUnique({
            where: { id: turnoId, operadorId },
        });
        if (!turno) {
            throw new common_1.NotFoundException(`Turno con id ${turnoId} no encontrado.`);
        }
        if (turno.operadorId !== operadorId) {
            throw new common_1.ForbiddenException('No puedes cerrar un turno que no te pertenece.');
        }
        if (turno.estado === 'CERRADO') {
            throw new common_1.ConflictException(`El turno ${turnoId} ya se encuentra cerrado.`);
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
    async obtenerHistorialPaginado(operadorId, filtros) {
        const pagina = filtros.pagina ?? 1;
        const registrosPorPagina = filtros.registrosPorPagina ?? 10;
        const where = {
            turno: { operadorId },
        };
        const filtrFecha = {};
        if (filtros.fechaInicio || filtros.fechaFin) {
            if (filtros.fechaInicio) {
                filtrFecha.gte = new Date(filtros.fechaInicio);
            }
            if (filtros.fechaFin) {
                const fin = new Date(filtros.fechaFin);
                fin.setHours(23, 59, 59, 999);
                filtrFecha.lte = fin;
            }
        }
        else {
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
        if (filtros.estado && filtros.estado !== filtrar_transacciones_paginadas_dto_1.EstadoTransaccion.TODOS) {
            where.estado = filtros.estado;
        }
        const [transacciones, totalRegistros, agregadosPorMetodo] = await this.prisma.$transaction([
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
        const grupos = agregadosPorMetodo;
        const totalEfectivo = this.extraerSuma(grupos, filtrar_transacciones_dto_1.MetodoPago.EFECTIVO);
        const totalTarjeta = this.extraerSuma(grupos, filtrar_transacciones_dto_1.MetodoPago.TARJETA);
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
    mapearFilaATY(transaccion) {
        const detalle = transaccion.detalle ?? {};
        const tipoDetalle = detalle.tipo ?? 'tarjeta';
        const identificador = detalle.identificador ?? 'N/D';
        const tipoOperacion = tipoDetalle === 'venta'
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
    async calcularTotalesPorTurno(turnoId) {
        const agregados = await this.prisma.transaccion.groupBy({
            by: ['metodoPago'],
            where: { turnoId },
            _sum: { total: true },
            orderBy: { metodoPago: 'asc' },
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