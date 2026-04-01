import { TurnosService, HistorialTurnoResponse, CierreTurnoResponse, TurnoActivoResponse, ResumenDashboardResponse, HistorialPaginadoResponse } from './turnos.service';
import { FiltrarTransaccionesDto } from './dto/filtrar-transacciones.dto';
import { FiltrarTransaccionesPaginadasDto } from './dto/filtrar-transacciones-paginadas.dto';
export declare class TurnosController {
    private readonly turnosService;
    constructor(turnosService: TurnosService);
    iniciarTurno(req: {
        user: {
            id: number;
        };
    }): Promise<TurnoActivoResponse>;
    obtenerHistorialCortes(req: {
        user: {
            id: number;
        };
    }): Promise<{
        id: number;
        fechaInicio: Date;
        fechaFin: Date | null;
        totalRecaudado: number;
    }[]>;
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
    obtenerHistorialPaginado(req: {
        user: {
            id: number;
            numeroOperador: string;
        };
    }, filtros: FiltrarTransaccionesPaginadasDto): Promise<HistorialPaginadoResponse>;
    obtenerHistorial(req: {
        user: {
            id: number;
        };
    }, turnoId: number, filtros: FiltrarTransaccionesDto): Promise<HistorialTurnoResponse>;
    cerrarTurno(req: {
        user: {
            id: number;
        };
    }, turnoId: number): Promise<CierreTurnoResponse>;
}
