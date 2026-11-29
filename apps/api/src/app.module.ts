import { DocumentsModule } from './documents/controller.js';
import { TemplatesModule } from './templates/controller.js';
import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [HealthModule, DocumentsModule, TemplatesModule],
})
export class AppModule {}
