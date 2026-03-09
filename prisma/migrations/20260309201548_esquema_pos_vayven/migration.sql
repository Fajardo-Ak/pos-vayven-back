/*
  Warnings:

  - You are about to drop the `Operador` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Producto` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TarjetaVaYVen` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Transaccion` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Turno` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Transaccion" DROP CONSTRAINT "Transaccion_turnoId_fkey";

-- DropForeignKey
ALTER TABLE "Turno" DROP CONSTRAINT "Turno_operadorId_fkey";

-- DropTable
DROP TABLE "Operador";

-- DropTable
DROP TABLE "Producto";

-- DropTable
DROP TABLE "TarjetaVaYVen";

-- DropTable
DROP TABLE "Transaccion";

-- DropTable
DROP TABLE "Turno";

-- CreateTable
CREATE TABLE "operadores" (
    "id" SERIAL NOT NULL,
    "numero_empleado" VARCHAR(20) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "hashed_refresh_token" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "operadores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "turnos" (
    "id" SERIAL NOT NULL,
    "operadorId" INTEGER NOT NULL,
    "fechaInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaFin" TIMESTAMP(3),
    "totalRecaudado" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "estado" TEXT NOT NULL DEFAULT 'ABIERTO',

    CONSTRAINT "turnos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "precioBase" DOUBLE PRECISION NOT NULL,
    "tipo" TEXT NOT NULL,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tarjetas_vayven" (
    "id" SERIAL NOT NULL,
    "numeroSerie" TEXT NOT NULL,
    "telefono" TEXT,
    "saldo" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tarjetas_vayven_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transacciones" (
    "id" SERIAL NOT NULL,
    "turnoId" INTEGER NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "metodoPago" TEXT NOT NULL DEFAULT 'EFECTIVO',
    "detalle" JSONB NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'COMPLETADA',
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transacciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "operadores_numero_empleado_key" ON "operadores"("numero_empleado");

-- CreateIndex
CREATE UNIQUE INDEX "tarjetas_vayven_numeroSerie_key" ON "tarjetas_vayven"("numeroSerie");

-- CreateIndex
CREATE UNIQUE INDEX "tarjetas_vayven_telefono_key" ON "tarjetas_vayven"("telefono");

-- AddForeignKey
ALTER TABLE "turnos" ADD CONSTRAINT "turnos_operadorId_fkey" FOREIGN KEY ("operadorId") REFERENCES "operadores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_turnoId_fkey" FOREIGN KEY ("turnoId") REFERENCES "turnos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
