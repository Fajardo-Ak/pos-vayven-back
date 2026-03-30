export declare enum EstadoTransaccion {
    TODOS = "TODOS",
    COMPLETADA = "COMPLETADA",
    CANCELADA = "CANCELADA",
    AJUSTADA = "AJUSTADA",
    ERROR = "ERROR"
}
export declare const OPCIONES_PAGINA: readonly [10, 20, 30, 50, 100, 300, 500];
export declare class FiltrarTransaccionesPaginadasDto {
    fechaInicio?: string;
    fechaFin?: string;
    folio?: string;
    estado?: EstadoTransaccion;
    pagina?: number;
    registrosPorPagina?: number;
}
