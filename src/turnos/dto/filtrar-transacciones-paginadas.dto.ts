import {
  IsEnum,
  IsOptional,
  IsString,
  IsInt,
  Min,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';

/** Estados posibles de una transaccion en la base de datos. */
export enum EstadoTransaccion {
  TODOS = 'TODOS',
  COMPLETADA = 'COMPLETADA',
  CANCELADA = 'CANCELADA',
  AJUSTADA = 'AJUSTADA',
  ERROR = 'ERROR',
}

/** Opciones de registros por pagina permitidas. */
export const OPCIONES_PAGINA = [10, 20, 30, 50, 100, 300, 500] as const;

/**
 * DTO para los filtros y paginacion del historial expandido.
 * Todos los campos son opcionales; sin filtros devuelve el primer bloque
 * de registros ordenados por fecha descendente.
 */
export class FiltrarTransaccionesPaginadasDto {
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  /** Folio de recarga = id de la transaccion formateado a 6 digitos. */
  @IsOptional()
  @IsString()
  folio?: string;

  @IsOptional()
  @IsEnum(EstadoTransaccion)
  estado?: EstadoTransaccion;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  registrosPorPagina?: number = 10;
}
