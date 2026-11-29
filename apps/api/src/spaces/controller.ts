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
  ConflictException,
} from '@nestjs/common';
import type { User, Document } from '@paperbird/schemas';
import { CurrentUser, AuthGuard } from '../auth-stub/auth.js';
import { DOCS, type Repository } from '../documents/repository.js';
import { SpaceStore } from './store.js';
@Controller('spaces')
@UseGuards(AuthGuard)
export class SpacesController {
  constructor(
    @Inject(SpaceStore) private spaces: SpaceStore,
    @Inject(DOCS) private docs: Repository<Document>,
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
    if (
      this.docs
        .list()
        .some(
          (d) =>
            d.workspace_id === u.workspace_id &&
            (d.space_id ?? 'default') === id,
        )
    )
      throw new ConflictException('문서가 있는 스페이스입니다.');
    this.spaces.remove(u, id);
  }
}
