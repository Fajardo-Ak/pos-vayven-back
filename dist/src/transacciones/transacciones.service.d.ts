import { PrismaService } from 'src/prisma/prisma.service';
export declare class TransaccionesService {
    private prisma;
    constructor(prisma: PrismaService);
    procesarRecarga(datos: any, operadorId: number): Promise<{
        mensaje: string;
        nuevoSaldo: number;
        ticketId: number;
    }>;
    procesarVentaTarjeta(metodoPago: string, operadorId: number): Promise<{
        mensaje: string;
        ticketId: number;
        total: number;
    }>;
    crearTarjetaPrueba(): Promise<{
        mensaje: string;
        tarjeta: {
            id: number;
            numeroSerie: string;
            telefono: string | null;
            saldo: number;
            activa: boolean;
        };
    }>;
}
