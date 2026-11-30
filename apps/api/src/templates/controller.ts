import {
  Put,
  Delete,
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
import { TemplateFavorites } from './favorites.js';
import { type User } from '@paperbird/schemas';
import { CurrentUser, AuthGuard, AuthStubModule } from '../auth-stub/auth.js';
import { WorkspaceService } from '../documents/service.js';
import { DocumentsModule } from '../documents/controller.js';
@UseGuards(AuthGuard)
@Controller('templates')
export class TemplatesController {
  constructor(
    @Inject(WorkspaceService) private service: WorkspaceService,
    @Inject(TemplateFavorites) private stars: TemplateFavorites,
  ) {}
  @Get('') catalog(@CurrentUser() u: User, @Query() query: unknown) {
    return this.service.catalog(u, query);
  }
  @Get('favorites') favorites(@CurrentUser() u: User) {
    return this.stars.list(u);
  }
  @Put(':id/favorite') star(@CurrentUser() u: User, @Param('id') id: string) {
    this.service.template(u, id);
    return this.stars.set(u, id, true);
  }
  @Delete(':id/favorite') unstar(
    @CurrentUser() u: User,
    @Param('id') id: string,
  ) {
    return this.stars.set(u, id, false);
  }
  @Get(':id') template(@CurrentUser() u: User, @Param('id') id: string) {
    return this.service.template(u, id);
  }
  @Post('') saveTemplate(@CurrentUser() u: User, @Body() body: unknown) {
    return this.service.saveTemplate(u, body);
  }
}
@Module({
  imports: [DocumentsModule, AuthStubModule],
  controllers: [TemplatesController],
  providers: [TemplateFavorites],
})
export class TemplatesModule {}
