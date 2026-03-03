import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class OperadoresService {
  constructor(private readonly prisma: PrismaService) {}

  async crearOperadorPrueba() {
    const numeroOperador = '1001';
    const passwordPlana = 'admin123'; // Contraseña que ingresarás en tu frontend

    // Verificamos si ya existe
    const existe = await this.prisma.operador.findUnique({
      where: { numeroOperador },
    });

    if (existe) {
      throw new ConflictException('El operador de prueba ya existe');
    }

    // Encriptamos la contraseña con bcrypt
    const passwordHash = await bcrypt.hash(passwordPlana, 10);

    // Guardamos
    const nuevoOperador = await this.prisma.operador.create({
      data: {
        numeroOperador,
        passwordHash,
        // activo es true por defecto, id es autoincremental
      },
    });

    return {
      mensaje: 'Operador creado exitosamente en PostgreSQL',
      operador: {
        id: nuevoOperador.id,
        numeroOperador: nuevoOperador.numeroOperador,
      },
    };
  }
}
