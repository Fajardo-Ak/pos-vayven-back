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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TurnosController = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const turnos_service_1 = require("./turnos.service");
const filtrar_transacciones_dto_1 = require("./dto/filtrar-transacciones.dto");
const filtrar_transacciones_paginadas_dto_1 = require("./dto/filtrar-transacciones-paginadas.dto");
let TurnosController = class TurnosController {
    turnosService;
    constructor(turnosService) {
        this.turnosService = turnosService;
    }
    async iniciarTurno(req) {
        return this.turnosService.iniciarTurno(req.user.id);
    }
    async obtenerHistorialCortes(req) {
        return this.turnosService.obtenerHistorialCortes(req.user.id);
    }
    async obtenerTurnoActivo(req) {
        return this.turnosService.obtenerTurnoActivo(req.user.id);
    }
    async obtenerResumenDashboard(req) {
        return this.turnosService.obtenerResumenDashboard(req.user.id);
    }
    async obtenerHistorialPaginado(req, filtros) {
        return this.turnosService.obtenerHistorialPaginado(req.user.id, filtros);
    }
    async obtenerHistorial(req, turnoId, filtros) {
        return this.turnosService.obtenerHistorialPorTurno(turnoId, req.user.id, filtros.metodoPago);
    }
    async cerrarTurno(req, turnoId) {
        return this.turnosService.cerrarTurno(turnoId, req.user.id);
    }
};
exports.TurnosController = TurnosController;
__decorate([
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.Post)('iniciar'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TurnosController.prototype, "iniciarTurno", null);
__decorate([
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.Get)('historial-cortes'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TurnosController.prototype, "obtenerHistorialCortes", null);
__decorate([
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.Get)('activo'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TurnosController.prototype, "obtenerTurnoActivo", null);
__decorate([
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.Get)('dashboard-resumen'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TurnosController.prototype, "obtenerResumenDashboard", null);
__decorate([
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.Get)('historial-paginado'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, filtrar_transacciones_paginadas_dto_1.FiltrarTransaccionesPaginadasDto]),
    __metadata("design:returntype", Promise)
], TurnosController.prototype, "obtenerHistorialPaginado", null);
__decorate([
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.Get)(':id/transacciones'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, filtrar_transacciones_dto_1.FiltrarTransaccionesDto]),
    __metadata("design:returntype", Promise)
], TurnosController.prototype, "obtenerHistorial", null);
__decorate([
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt')),
    (0, common_1.Patch)(':id/cerrar'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", Promise)
], TurnosController.prototype, "cerrarTurno", null);
exports.TurnosController = TurnosController = __decorate([
    (0, common_1.Controller)('turnos'),
    __metadata("design:paramtypes", [turnos_service_1.TurnosService])
], TurnosController);
//# sourceMappingURL=turnos.controller.js.map