import { SpacesModule } from '../spaces/service.js';
import {
  Query,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Module,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SpacesController } from '../spaces/controller.js';
import { type User } from '@paperbird/schemas';
import { CurrentUser, AuthGuard, AuthStubModule } from '../auth-stub/auth.js';
import { WorkspaceService } from '../documents/service.js';
import { RepositoryModule } from '../documents/repository.js';
@UseGuards(AuthGuard)
@Controller('documents')
export class DocumentsController {
  constructor(@Inject(WorkspaceService) private service: WorkspaceService) {}
  @Get('tree') tree(@CurrentUser() u: User, @Query('space_id') space?: string) {
    return this.service.list(u, false, space);
  }
  @Get('mine') mine(@CurrentUser() u: User, @Query('space_id') space?: string) {
    return this.service.list(u, true, space);
  }
  @Get(':id') read(@CurrentUser() u: User, @Param('id') id: string) {
    return this.service.read(u, id);
  }
  @Post('') create(@CurrentUser() u: User, @Body() body: unknown) {
    return this.service.create(u, body);
  }
  @Patch(':id') patch(
    @CurrentUser() u: User,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.patch(u, id, body);
  }
  @Post(':id/templates/:templateId') applyTemplate(
    @CurrentUser() u: User,
    @Param('id') id: string,
    @Param('templateId') templateId: string,
  ) {
    return this.service.applyTemplate(u, id, templateId);
  }
  @Post(':id/submit') submit(@CurrentUser() u: User, @Param('id') id: string) {
    return this.service.submit(u, id);
  }
  @Patch(':id/move') move(
    @CurrentUser() u: User,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.move(u, id, body);
  }
  @Delete(':id') remove(@CurrentUser() u: User, @Param('id') id: string) {
    return this.service.remove(u, id);
  }
}
@Module({
  imports: [RepositoryModule, SpacesModule, AuthStubModule],
  controllers: [DocumentsController, SpacesController],
  providers: [WorkspaceService],
  exports: [WorkspaceService],
})
export class DocumentsModule {}
