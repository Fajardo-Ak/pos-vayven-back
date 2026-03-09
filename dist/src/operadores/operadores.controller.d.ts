import { OperadoresService } from './operadores.service';
export declare class OperadoresController {
    private readonly operadoresService;
    constructor(operadoresService: OperadoresService);
    crearPrueba(): Promise<{
        mensaje: string;
        operador: {
            id: number;
            numeroOperador: string;
        };
    }>;
    obtenerPerfil(req: any): {
        mensaje: string;
        operador: any;
    };
}
