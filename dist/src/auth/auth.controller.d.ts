import { AuthService } from './auth.service';
import { LoginOperadorDto } from './dto/login-operador.dto';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(loginDto: LoginOperadorDto): Promise<{
        access_token: string;
        refresh_token: string;
    }>;
}
