import { TransaccionesService } from './transacciones.service';
export declare class TransaccionesController {
    private readonly transaccionesService;
    constructor(transaccionesService: TransaccionesService);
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
    recargar(body: any, req: {
        user: {
            id: number;
            sub: number;
        };
    }): Promise<{
        mensaje: string;
        nuevoSaldo: number;
        ticketId: number;
    }>;
    venderTarjeta(body: {
        metodoPago: string;
    }, req: {
        user: {
            id: number;
            sub: number;
        };
    }): Promise<{
        mensaje: string;
        ticketId: number;
        total: number;
    }>;
}
