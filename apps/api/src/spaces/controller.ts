import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Inject,
  UseGuards,
} from '@nestjs/common';
import type { User } from '@paperbird/schemas';
import { CurrentUser, AuthGuard } from '../auth/auth.js';
import { WorkspaceService } from '../documents/service.js';
import { SpacesService } from './service.js';
@Controller('spaces')
@UseGuards(AuthGuard)
export class SpacesController {
  constructor(
    @Inject(SpacesService) private spaces: SpacesService,
    @Inject(WorkspaceService) private docs: WorkspaceService,
  ) {}
  @Get() list(@CurrentUser() u: User) {
    return this.spaces.list(u);
  }
  @Get(':id') get(@CurrentUser() u: User, @Param('id') id: string) {
    return this.spaces.get(u, id);
  }
  @Post() create(@CurrentUser() u: User, @Body() body: unknown) {
    return this.spaces.save(u, body);
  }
  @Patch(':id') update(
    @CurrentUser() u: User,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.spaces.save(u, body, id);
  }
  @Delete(':id') remove(@CurrentUser() u: User, @Param('id') id: string) {
    this.spaces.remove(u, id, () => this.docs.hasDocumentsInSpace(u, id));
  }
}
