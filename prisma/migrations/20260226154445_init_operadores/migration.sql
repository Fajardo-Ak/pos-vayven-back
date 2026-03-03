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

-- CreateIndex
CREATE UNIQUE INDEX "operadores_numero_empleado_key" ON "operadores"("numero_empleado");
