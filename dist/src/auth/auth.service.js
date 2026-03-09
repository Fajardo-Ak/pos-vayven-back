"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../prisma/prisma.service");
const bcrypt = __importStar(require("bcrypt"));
let AuthService = class AuthService {
    prisma;
    jwtService;
    configService;
    constructor(prisma, jwtService, configService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.configService = configService;
    }
    async login(loginDto) {
        const operador = await this.prisma.operador.findUnique({
            where: { numeroOperador: loginDto.numeroOperador },
        });
        if (!operador || !operador.activo) {
            throw new common_1.UnauthorizedException('Credenciales inválidas o acceso suspendido');
        }
        const passwordValida = await bcrypt.compare(loginDto.password, operador.passwordHash);
        if (!passwordValida) {
            throw new common_1.UnauthorizedException('Credenciales inválidas');
        }
        const payload = {
            sub: operador.id,
            numeroOperador: operador.numeroOperador,
        };
        const accessToken = this.jwtService.sign(payload);
        const refreshToken = this.jwtService.sign(payload, {
            secret: this.configService.get('JWT_REFRESH_SECRET'),
            expiresIn: '7d',
        });
        const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
        await this.prisma.operador.update({
            where: { id: operador.id },
            data: { hashedRefreshToken },
        });
        return {
            access_token: accessToken,
            refresh_token: refreshToken,
        };
    }
    async logout(operadorId) {
        await this.prisma.operador.updateMany({
            where: {
                id: operadorId,
                hashedRefreshToken: { not: null },
            },
            data: { hashedRefreshToken: null },
        });
        return { mensaje: 'Sesión finalizada de manera segura en el servidor' };
    }
    async refreshTokens(refreshToken) {
        try {
            const payload = this.jwtService.verify(refreshToken, {
                secret: this.configService.get('JWT_REFRESH_SECRET'),
            });
            const operador = await this.prisma.operador.findUnique({
                where: { id: payload.sub },
            });
            if (!operador || !operador.hashedRefreshToken) {
                throw new common_1.ForbiddenException('Acceso denegado');
            }
            const isRefreshTokenValid = await bcrypt.compare(refreshToken, operador.hashedRefreshToken);
            if (!isRefreshTokenValid) {
                throw new common_1.ForbiddenException('Acceso denegado');
            }
            const newPayload = {
                sub: operador.id,
                numeroOperador: operador.numeroOperador,
            };
            const newAccessToken = this.jwtService.sign(newPayload);
            const newRefreshToken = this.jwtService.sign(newPayload, {
                secret: this.configService.get('JWT_REFRESH_SECRET'),
                expiresIn: '7d',
            });
            const hashedRefreshToken = await bcrypt.hash(newRefreshToken, 10);
            await this.prisma.operador.update({
                where: { id: operador.id },
                data: { hashedRefreshToken },
            });
            return {
                access_token: newAccessToken,
                refresh_token: newRefreshToken,
            };
        }
        catch (e) {
            throw new common_1.ForbiddenException('Refresh token inválido o expirado');
        }
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map