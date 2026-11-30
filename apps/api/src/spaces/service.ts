import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Module,
  NotFoundException,
} from '@nestjs/common';
import { spaceInputSchema, type Space, type User } from '@paperbird/schemas';
@Injectable()
export class SpacesService {
  private workspaces = new Map<string, Map<string, Space>>();
  private rows(u: User) {
    let rows = this.workspaces.get(u.workspace_id);
    if (!rows) {
      const initial: Space = {
        space_id: 'default',
        workspace_id: u.workspace_id,
        name: '개발 스튜디오',
        key: 'DEV',
        description: '게임 제작 문서와 보고서를 관리합니다.',
        icon: 'layers',
      };
      rows = new Map([[initial.space_id, initial]]);
      this.workspaces.set(u.workspace_id, rows);
    }
    return rows;
  }
  list(u: User) {
    return [...this.rows(u).values()];
  }
  get(u: User, id: string) {
    const s = this.rows(u).get(id);
    if (!s) throw new NotFoundException();
    return s;
  }
  private requireWriteAccess(u: User) {
    if (u.role === 'admin') throw new ForbiddenException();
  }
  save(u: User, body: unknown, id?: string) {
    this.requireWriteAccess(u);
    const old = id ? this.get(u, id) : null;
    const result = old
      ? spaceInputSchema.partial().safeParse(body)
      : spaceInputSchema.safeParse(body);
    if (!result.success)
      throw new BadRequestException('스페이스 정보를 확인해 주세요.');
    const input = spaceInputSchema.parse({
      ...(old && {
        name: old.name,
        key: old.key,
        description: old.description,
        icon: old.icon,
      }),
      ...result.data,
    });
    if (this.list(u).some((s) => s.key === input.key && s.space_id !== id))
      throw new ConflictException('이미 사용 중인 키입니다.');
    const row = {
      ...input,
      space_id: id ?? crypto.randomUUID(),
      workspace_id: u.workspace_id,
    };
    this.rows(u).set(row.space_id, row);
    return row;
  }
  remove(u: User, id: string, hasDocuments: () => boolean) {
    this.requireWriteAccess(u);
    this.get(u, id);
    if (hasDocuments())
      throw new ConflictException('문서가 있는 스페이스입니다.');
    if (id === 'default') throw new ConflictException('기본 스페이스입니다.');
    this.rows(u).delete(id);
  }
}

@Module({ providers: [SpacesService], exports: [SpacesService] })
export class SpacesModule {}
