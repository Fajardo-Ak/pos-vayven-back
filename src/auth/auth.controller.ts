import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { LoginOperadorDto } from './dto/login-operador.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  //ruta para logearse
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginOperadorDto) {
    return this.authService.login(loginDto);
  }

  //ruta para cerrar sesion
  @UseGuards(AuthGuard('jwt'))
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Request() req) {
    // req.user.id viene del JwtStrategy que configuramos ayer
    return this.authService.logout(req.user.id);
  }

  //ruta para renovar la sesion
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refreshTokens(@Body('refreshToken') refreshToken: string) {
    return this.authService.refreshTokens(refreshToken);
  }
}
