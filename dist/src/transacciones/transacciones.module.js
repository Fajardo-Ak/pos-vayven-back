"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransaccionesModule = void 0;
const common_1 = require("@nestjs/common");
const transacciones_service_1 = require("./transacciones.service");
const transacciones_controller_1 = require("./transacciones.controller");
const prisma_service_1 = require("../prisma/prisma.service");
const operadores_module_1 = require("../operadores/operadores.module");
let TransaccionesModule = class TransaccionesModule {
};
exports.TransaccionesModule = TransaccionesModule;
exports.TransaccionesModule = TransaccionesModule = __decorate([
    (0, common_1.Module)({
        imports: [operadores_module_1.OperadoresModule],
        controllers: [transacciones_controller_1.TransaccionesController],
        providers: [transacciones_service_1.TransaccionesService, prisma_service_1.PrismaService],
    })
], TransaccionesModule);
//# sourceMappingURL=transacciones.module.js.map