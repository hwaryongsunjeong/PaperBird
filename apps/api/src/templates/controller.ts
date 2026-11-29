import {
  Body,
  Controller,
  Get,
  Inject,
  Module,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { type User } from '@paperbird/schemas';
import { CurrentUser, AuthGuard, AuthStubModule } from '../auth-stub/auth.js';
import { WorkspaceService } from '../documents/service.js';
import { RepositoryModule } from '../documents/repository.js';
@UseGuards(AuthGuard)
@Controller('templates')
export class TemplatesController {
  constructor(@Inject(WorkspaceService) private service: WorkspaceService) {}
  @Get('') catalog(@CurrentUser() u: User, @Query() query: unknown) {
    return this.service.catalog(u, query);
  }
  @Get(':id') template(@CurrentUser() u: User, @Param('id') id: string) {
    return this.service.template(u, id);
  }
  @Post('') saveTemplate(@CurrentUser() u: User, @Body() body: unknown) {
    return this.service.saveTemplate(u, body);
  }
}
@Module({
  imports: [RepositoryModule, AuthStubModule],
  controllers: [TemplatesController],
  providers: [WorkspaceService],
})
export class TemplatesModule {}
