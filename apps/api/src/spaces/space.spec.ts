import { Test } from '@nestjs/testing';
import { DocumentsModule } from '../documents/controller.js';
import { WorkspaceService } from '../documents/service.js';
import { SpacesController } from './controller.js';
import {
  TemplatesModule,
  TemplatesController,
} from '../templates/controller.js';
import type { User } from '@paperbird/schemas';
const u: User = { id: 'author', role: 'member', workspace_id: 'w' };
it('스페이스 트리·이동·삭제를 격리하고 즐겨찾기를 사용자별로 저장한다', async () => {
  const m = await Test.createTestingModule({
    imports: [DocumentsModule, TemplatesModule],
  }).compile();
  const spaces = m.get(SpacesController),
    docs = m.get(WorkspaceService),
    templates = m.get(TemplatesController);
  const s = spaces.create(u, {
    key: 'qa',
    name: '검증',
    description: '테스트',
    icon: 'code',
  });
  expect(s.key).toBe('QA');
  expect(spaces.list(u)).toHaveLength(2);
  expect(() =>
    spaces.get({ ...u, workspace_id: 'other' }, s.space_id),
  ).toThrow();
  expect(spaces.update(u, s.space_id, { name: '검수' }).name).toBe('검수');
  const d = docs.create(u, { space_id: s.space_id }),
    root = docs.create(u, {});
  expect(docs.list(u, false, s.space_id)).toHaveLength(1);
  expect(() =>
    docs.move(u, d.document_id, { parent_id: root.document_id }),
  ).toThrow();
  expect(() => spaces.remove(u, s.space_id)).toThrow();
  docs.remove(u, d.document_id);
  spaces.remove(u, s.space_id);
  expect(spaces.list(u)).toHaveLength(1);
  templates.star(u, 'weekly-work');
  templates.star(u, 'weekly-work');
  expect(templates.favorites(u)).toEqual(['weekly-work']);
  expect(templates.favorites({ ...u, id: 'reader' })).toEqual([]);
  expect(templates.unstar(u, 'weekly-work')).toEqual([]);
  await m.close();
});
