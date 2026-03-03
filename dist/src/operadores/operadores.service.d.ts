import { PrismaService } from '../prisma/prisma.service';
export declare class OperadoresService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    crearOperadorPrueba(): Promise<{
        mensaje: string;
        operador: {
            id: number;
            numeroOperador: string;
        };
    }>;
}
