import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { LoginOperadorDto } from './dto/login-operador.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(loginDto: LoginOperadorDto) {
    const operador = await this.prisma.operador.findUnique({
      where: { numeroOperador: loginDto.numeroOperador },
    });

    if (!operador || !operador.activo) {
      throw new UnauthorizedException(
        'Credenciales inválidas o acceso suspendido',
      );
    }

    const passwordValida = await bcrypt.compare(
      loginDto.password,
      operador.passwordHash,
    );

    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const payload = {
      sub: operador.id,
      numeroOperador: operador.numeroOperador,
    };

    const accessToken = this.jwtService.sign(payload);

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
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

  // --- MÉTODO PARA CERRAR SESIÓN
  async logout(operadorId: number) {
    await this.prisma.operador.updateMany({
      where: {
        id: operadorId,
        hashedRefreshToken: { not: null }, // Solo actualiza si hay una sesión activa
      },
      data: { hashedRefreshToken: null },
    });

    return { mensaje: 'Sesión finalizada de manera segura en el servidor' };
  }

  // --- MÉTODO PARA RENOVAR SESIÓN
  async refreshTokens(refreshToken: string) {
    try {
      // 1. Verificamos que el Refresh Token no esté caducado (dura 7 días)
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      // 2. Buscamos al operador en la base de datos
      const operador = await this.prisma.operador.findUnique({
        where: { id: payload.sub },
      });

      if (!operador || !operador.hashedRefreshToken) {
        throw new ForbiddenException('Acceso denegado');
      }

      // 3. Comparamos el token recibido con el que está encriptado en PostgreSQL
      const isRefreshTokenValid = await bcrypt.compare(
        refreshToken,
        operador.hashedRefreshToken,
      );

      if (!isRefreshTokenValid) {
        throw new ForbiddenException('Acceso denegado');
      }

      // 4. Si todo es válido, generamos uno NUEVO
      const newPayload = {
        sub: operador.id,
        numeroOperador: operador.numeroOperador,
      };

      const newAccessToken = this.jwtService.sign(newPayload);
      const newRefreshToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: '7d',
      });

      // 5. Guardamos el nuevo Refresh Token encriptado
      const hashedRefreshToken = await bcrypt.hash(newRefreshToken, 10);
      await this.prisma.operador.update({
        where: { id: operador.id },
        data: { hashedRefreshToken },
      });

      return {
        access_token: newAccessToken,
        refresh_token: newRefreshToken,
      };
    } catch (e) {
      throw new ForbiddenException('Refresh token inválido o expirado');
    }
  }
}
