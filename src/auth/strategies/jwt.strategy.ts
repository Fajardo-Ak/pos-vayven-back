import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly configService: ConfigService) {
    super({
      // Le decimos que busque el token en el formato "Bearer <token>" que envía el frontend
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false, // Si el token ya caducó, rechaza la petición automáticamente
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET')!, // Comprueba la firma
    });
  }

  async validate(payload: any) {
    return { id: payload.sub, numeroOperador: payload.numeroOperador };
  }
}
