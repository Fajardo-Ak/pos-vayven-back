import { Injectable, UnauthorizedException } from '@nestjs/common';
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
}
