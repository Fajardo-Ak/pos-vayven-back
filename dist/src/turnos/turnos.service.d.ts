import { PrismaService } from '../prisma/prisma.service';
import { MetodoPago } from './dto/filtrar-transacciones.dto';
export interface TransaccionResumen {
    id: number;
    total: number;
    metodoPago: MetodoPago;
    fecha: Date;
}
export interface HistorialTurnoResponse {
    turnoId: number;
    estado: string;
    transacciones: TransaccionResumen[];
    totalEfectivo: number;
    totalTarjeta: number;
    totalGeneral: number;
}
export interface CierreTurnoResponse {
    turnoId: number;
    estado: 'CERRADO';
    fechaFin: Date;
    totalGeneral: number;
}
export interface TurnoActivoResponse {
    turnoId: number;
    estado: string;
    fechaInicio: Date;
}
export interface EntradaActividadReciente {
    id: number;
    total: number;
    metodoPago: string;
    fecha: Date;
}
export interface ResumenDashboardResponse {
    turnoId: number;
    totalRecaudado: number;
    actividadReciente: EntradaActividadReciente[];
}
export declare class TurnosService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    obtenerTurnoActivo(operadorId: number): Promise<TurnoActivoResponse>;
    obtenerResumenDashboard(operadorId: number): Promise<ResumenDashboardResponse>;
    obtenerHistorialPorTurno(turnoId: number, metodoPago?: MetodoPago): Promise<HistorialTurnoResponse>;
    cerrarTurno(turnoId: number): Promise<CierreTurnoResponse>;
    private calcularTotalesPorTurno;
    private extraerSuma;
    private mapearTransaccion;
}
