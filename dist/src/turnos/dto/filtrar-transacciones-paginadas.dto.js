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
exports.FiltrarTransaccionesPaginadasDto = exports.OPCIONES_PAGINA = exports.EstadoTransaccion = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
var EstadoTransaccion;
(function (EstadoTransaccion) {
    EstadoTransaccion["TODOS"] = "TODOS";
    EstadoTransaccion["COMPLETADA"] = "COMPLETADA";
    EstadoTransaccion["CANCELADA"] = "CANCELADA";
    EstadoTransaccion["AJUSTADA"] = "AJUSTADA";
    EstadoTransaccion["ERROR"] = "ERROR";
})(EstadoTransaccion || (exports.EstadoTransaccion = EstadoTransaccion = {}));
exports.OPCIONES_PAGINA = [10, 20, 30, 50, 100, 300, 500];
class FiltrarTransaccionesPaginadasDto {
    fechaInicio;
    fechaFin;
    folio;
    estado;
    pagina = 1;
    registrosPorPagina = 10;
}
exports.FiltrarTransaccionesPaginadasDto = FiltrarTransaccionesPaginadasDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], FiltrarTransaccionesPaginadasDto.prototype, "fechaInicio", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], FiltrarTransaccionesPaginadasDto.prototype, "fechaFin", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], FiltrarTransaccionesPaginadasDto.prototype, "folio", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(EstadoTransaccion),
    __metadata("design:type", String)
], FiltrarTransaccionesPaginadasDto.prototype, "estado", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], FiltrarTransaccionesPaginadasDto.prototype, "pagina", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], FiltrarTransaccionesPaginadasDto.prototype, "registrosPorPagina", void 0);
//# sourceMappingURL=filtrar-transacciones-paginadas.dto.js.map