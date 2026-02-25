import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EmployeesModule } from './employees/employees.module';
import { OperadoresModule } from './operadores/operadores.module';

@Module({
  imports: [EmployeesModule, OperadoresModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
