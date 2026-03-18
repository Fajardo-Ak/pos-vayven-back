import { IsEnum, IsOptional } from 'class-validator';

/** Valores permitidos para el campo metodoPago en la tabla transacciones. */
export enum MetodoPago {
  EFECTIVO = 'EFECTIVO',
  TARJETA = 'TARJETA',
}

/**
 * DTO para el query param opcional ?metodoPago= en GET /turnos/:id/transacciones.
 * Si se omite, el backend devuelve todas las transacciones del turno.
 */
export class FiltrarTransaccionesDto {
  @IsOptional()
  @IsEnum(MetodoPago, {
    message: `metodoPago debe ser ${MetodoPago.EFECTIVO} o ${MetodoPago.TARJETA}`,
  })
  metodoPago?: MetodoPago;
}
