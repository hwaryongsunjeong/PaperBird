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
import { SpaceStore } from '../spaces/store.js';
import { type User } from '@paperbird/schemas';
import { CurrentUser, AuthGuard, AuthStubModule } from '../auth-stub/auth.js';
import { WorkspaceService } from '../documents/service.js';
import { RepositoryModule } from '../documents/repository.js';
@UseGuards(AuthGuard)
@Controller('templates')
export class TemplatesController {
  constructor(
    @Inject(WorkspaceService) private service: WorkspaceService,
    @Inject(SpaceStore) private spaces: SpaceStore,
  ) {}
  @Get('') catalog(@CurrentUser() u: User, @Query() query: unknown) {
    return this.service.catalog(u, query);
  }
  @Get('favorites') favorites(@CurrentUser() u: User) {
    return [...this.spaces.favorites(u)];
  }
  @Put(':id/favorite') star(@CurrentUser() u: User, @Param('id') id: string) {
    this.service.template(u, id);
    this.spaces.favorites(u).add(id);
    return this.favorites(u);
  }
  @Delete(':id/favorite') unstar(
    @CurrentUser() u: User,
    @Param('id') id: string,
  ) {
    this.spaces.favorites(u).delete(id);
    return this.favorites(u);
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
