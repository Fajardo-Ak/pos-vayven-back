import { TurnosService, HistorialTurnoResponse, CierreTurnoResponse, TurnoActivoResponse } from './turnos.service';
import { FiltrarTransaccionesDto } from './dto/filtrar-transacciones.dto';
export declare class TurnosController {
    private readonly turnosService;
    constructor(turnosService: TurnosService);
    obtenerTurnoActivo(req: {
        user: {
            id: number;
            numeroOperador: string;
        };
    }): Promise<TurnoActivoResponse>;
    obtenerHistorial(turnoId: number, filtros: FiltrarTransaccionesDto): Promise<HistorialTurnoResponse>;
    cerrarTurno(turnoId: number): Promise<CierreTurnoResponse>;
}
