import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ImportService } from './import.service';

@Controller('import')
export class ImportController {
  constructor(private readonly imports: ImportService) {}

  /** Журнал запусков: сколько получено, создано, обновлено, с какими ошибками. */
  @Get('runs')
  runs() {
    return this.imports.listRuns();
  }

  /** Запуск импорта площадки. */
  @Post(':marketplace')
  @HttpCode(200)
  run(@Param('marketplace') marketplace: string) {
    return this.imports.run(marketplace);
  }
}
