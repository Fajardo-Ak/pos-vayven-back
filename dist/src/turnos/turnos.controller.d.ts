import { TurnosService, HistorialTurnoResponse, CierreTurnoResponse, TurnoActivoResponse, ResumenDashboardResponse } from './turnos.service';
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
    obtenerResumenDashboard(req: {
        user: {
            id: number;
            numeroOperador: string;
        };
    }): Promise<ResumenDashboardResponse>;
    obtenerHistorial(turnoId: number, filtros: FiltrarTransaccionesDto): Promise<HistorialTurnoResponse>;
    cerrarTurno(turnoId: number): Promise<CierreTurnoResponse>;
}
