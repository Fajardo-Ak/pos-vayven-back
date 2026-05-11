import { PrismaService } from '../prisma/prisma.service';
import { MetodoPago } from './dto/filtrar-transacciones.dto';
import { FiltrarTransaccionesPaginadasDto } from './dto/filtrar-transacciones-paginadas.dto';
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
    estado: string;
    fecha: Date;
    detalle: unknown;
}
export interface ResumenDashboardResponse {
    turnoId: number;
    fechaInicio: Date | null;
    totalRecaudado: number;
    totalEfectivo: number;
    totalTarjeta: number;
    totalTransacciones: number;
    actividadReciente: EntradaActividadReciente[];
}
export interface FilaHistorialATY {
    id: number;
    folio: string;
    fechaHora: Date;
    tipoOperacion: string;
    numeroTarjeta: string;
    total: number;
    metodoPago: string;
    estado: string;
}
export interface HistorialPaginadoResponse {
    registros: FilaHistorialATY[];
    totalRegistros: number;
    totalMonto: number;
    totalEfectivo: number;
    totalTarjeta: number;
    pagina: number;
    totalPaginas: number;
    registrosPorPagina: number;
}
export declare class TurnosService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    obtenerTurnoActivo(operadorId: number): Promise<TurnoActivoResponse>;
    iniciarTurno(operadorId: number): Promise<TurnoActivoResponse>;
    obtenerHistorialCortes(operadorId: number): Promise<{
        id: number;
        fechaInicio: Date;
        fechaFin: Date | null;
        totalRecaudado: number;
    }[]>;
    obtenerResumenDashboard(operadorId: number): Promise<ResumenDashboardResponse>;
    obtenerHistorialPorTurno(turnoId: number, operadorId: number, metodoPago?: MetodoPago): Promise<HistorialTurnoResponse>;
    cerrarTurno(turnoId: number, operadorId: number): Promise<CierreTurnoResponse>;
    obtenerHistorialPaginado(operadorId: number, filtros: FiltrarTransaccionesPaginadasDto): Promise<HistorialPaginadoResponse>;
    private mapearFilaATY;
    private calcularTotalesPorTurno;
    private extraerSuma;
    private mapearTransaccion;
}
