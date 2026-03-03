import { IsString, IsNotEmpty } from 'class-validator';

export class LoginOperadorDto {
  @IsString()
  @IsNotEmpty({ message: 'El N° de Operador es obligatorio' })
  numeroOperador: string;

  @IsString()
  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  password: string;
}
