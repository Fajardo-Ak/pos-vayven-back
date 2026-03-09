/*
  Warnings:

  - You are about to drop the `operadores` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "operadores";

-- CreateTable
CREATE TABLE "Operador" (
    "id" SERIAL NOT NULL,
    "numeroOperador" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "hashedRefreshToken" TEXT,

    CONSTRAINT "Operador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Turno" (
    "id" SERIAL NOT NULL,
    "operadorId" INTEGER NOT NULL,
    "fechaInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaFin" TIMESTAMP(3),
    "totalRecaudado" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "estado" TEXT NOT NULL DEFAULT 'ABIERTO',

    CONSTRAINT "Turno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Producto" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "precioBase" DOUBLE PRECISION NOT NULL,
    "tipo" TEXT NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TarjetaVaYVen" (
    "id" SERIAL NOT NULL,
    "numeroSerie" TEXT NOT NULL,
    "telefono" TEXT,
    "saldo" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "TarjetaVaYVen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transaccion" (
    "id" SERIAL NOT NULL,
    "turnoId" INTEGER NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "metodoPago" TEXT NOT NULL DEFAULT 'EFECTIVO',
    "detalle" JSONB NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'COMPLETADA',
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Transaccion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Operador_numeroOperador_key" ON "Operador"("numeroOperador");

-- CreateIndex
CREATE UNIQUE INDEX "TarjetaVaYVen_numeroSerie_key" ON "TarjetaVaYVen"("numeroSerie");

-- CreateIndex
CREATE UNIQUE INDEX "TarjetaVaYVen_telefono_key" ON "TarjetaVaYVen"("telefono");

-- AddForeignKey
ALTER TABLE "Turno" ADD CONSTRAINT "Turno_operadorId_fkey" FOREIGN KEY ("operadorId") REFERENCES "Operador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaccion" ADD CONSTRAINT "Transaccion_turnoId_fkey" FOREIGN KEY ("turnoId") REFERENCES "Turno"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
