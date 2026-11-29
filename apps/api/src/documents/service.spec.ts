import { Test } from '@nestjs/testing';
import type { ExecutionContext } from '@nestjs/common';
import type { User } from '@paperbird/schemas';
import { WorkspaceService } from './service.js';
import { DocumentsModule, DocumentsController } from './controller.js';
import { AuthGuard } from '../auth-stub/auth.js';
const author: User = { id: 'a', workspace_id: 'w', role: 'member' };
describe('문서 권한과 트리', () => {
  let service: WorkspaceService, controller: DocumentsController;
  beforeEach(async () => {
    const module = await Test.createTestingModule({
      imports: [DocumentsModule],
    }).compile();
    service = module.get(WorkspaceService);
    controller = module.get(DocumentsController);
  });
  it('헤더가 없으면 인증을 거부한다', () => {
    const ctx = {
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    } as ExecutionContext;
    expect(() => new AuthGuard().canActivate(ctx)).toThrowError(
      expect.objectContaining({ status: 401 }),
    );
  });
  it('관리자에게 메타만 반환하고 작성은 거부한다', () => {
    const admin: User = { ...author, role: 'admin' };
    const d = controller.create(author, {});
    expect(Object.keys(controller.read(admin, d.document_id)).sort()).toEqual([
      'authors',
      'created_at',
      'title',
      'updated_at',
    ]);
    expect(() => controller.create(admin, {})).toThrowError(
      expect.objectContaining({ status: 403 }),
    );
  });
  it('참조자는 읽고 공동 작성자는 편집하지만 초안 삭제는 생성자만 가능하다', () => {
    const d = service.create(author, {}),
      id = d.document_id;
    service.patch(author, id, { authors: ['a', 'b'], reader_ids: ['c'] });
    expect(service.read({ ...author, id: 'c' }, id)).toHaveProperty('sections');
    expect(() => service.patch({ ...author, id: 'c' }, id, {})).toThrow();
    expect(() => service.read({ ...author, id: 'other' }, id)).toThrow();
    service.patch({ ...author, id: 'b' }, id, { title: '문서' });
    expect(() => service.remove({ ...author, id: 'b' }, id)).toThrow();
    service.remove(author, id);
    expect(() => service.read(author, id)).toThrow();
  });
  it('필수 규칙과 기간 역전을 검사하고 제출한 문서 삭제를 거부한다', () => {
    const d = service.create(author, {});
    expect(() => controller.submit(author, d.document_id)).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
    service.patch(author, d.document_id, {
      title: '문서',
      period_start: '2026-12-02',
      period_end: '2026-12-01',
    });
    expect(() => service.submit(author, d.document_id)).toThrow();
    service.patch(author, d.document_id, { period_end: '2026-12-02' });
    expect(service.submit(author, d.document_id).is_submitted).toBe(true);
    expect(() => service.remove(author, d.document_id)).toThrow();
  });
  it('자손과 다른 공간으로 이동할 수 없다', () => {
    const root = service.create(author, {}),
      child = service.create(author, { parent_id: root.document_id }),
      other = service.create({ ...author, workspace_id: 'z' }, {});
    for (const parent_id of [
      root.document_id,
      child.document_id,
      other.document_id,
    ])
      expect(() =>
        service.move(author, root.document_id, { parent_id }),
      ).toThrow();
    expect(
      service.move(author, child.document_id, { parent_id: null }).parent_id,
    ).toBeNull();
  });
  it('템플릿 스냅샷, 독립 섹션 저장, 워크스페이스 템플릿 경계를 유지한다', () => {
    const d = service.create(author, { template_id: 'weekly-work' });
    expect(d.required_section_ids).toEqual(['progress', 'plan']);
    expect(d.required_fields).toEqual(['title', 'period_start', 'period_end']);
    const edited = {
      ...d.sections[0],
      content: [{ type: 'paragraph', content: '이번 주 작업' }],
    };
    const after = service.patch(author, d.document_id, {
      sections: [edited],
      reader_ids: ['c'],
    });
    expect(after.sections).toEqual([edited, ...d.sections.slice(1)]);
    const t = service.saveTemplate(author, {
      document_id: d.document_id,
      name: '팀 보고',
      description: '',
      category: '보고',
      report_type: 'weeklyProgress',
    });
    expect(t).not.toHaveProperty('authors');
    expect(t).not.toHaveProperty('reader_ids');
    expect(service.create(author, { template_id: t.id }).sections).toEqual(
      after.sections,
    );
    expect(() =>
      service.template({ ...author, workspace_id: 'other' }, t.id),
    ).toThrow();
    const blank = service.create(author, {});
    expect(blank.template_id).toBeNull();
    expect(blank.status).toBe('writing');
    expect(blank).not.toHaveProperty('saveMode');
  });
  it('초안 ID와 작성한 내용을 보존하고 템플릿을 한 번 적용한다', () => {
    const draft = service.create(author, {});
    const content = [{ type: 'paragraph', content: '기존 메모' }];
    service.patch(author, draft.document_id, {
      title: '제목',
      sections: [{ ...draft.sections[0], content }],
    });
    const applied = controller.applyTemplate(
      author,
      draft.document_id,
      'weekly-work',
    );
    expect(applied.document_id).toBe(draft.document_id);
    expect(applied.sections[0].content).toEqual(content);
    expect(applied.required_section_ids).toEqual(['progress', 'plan']);
    expect(() =>
      controller.applyTemplate(author, draft.document_id, 'weekly-work'),
    ).toThrow();
  });
});
