import {
  Inject,
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import {
  type User,
  type Document,
  type Template,
  documentSchema,
  metadataSchema,
  treeItemSchema,
  createDocumentSchema,
  editDocumentSchema,
  moveSchema,
  saveTemplateSchema,
  templateQuerySchema,
  templatesSchema,
  templateSchema,
  getSubmissionReadiness,
  submissionMessage,
} from '@paperbird/schemas';
import { DOCS, TEMPLATES, type Repository } from './repository.js';
import { canCreateDocument, documentAccess } from './access.js';
function input<T>(
  schema: {
    safeParse: (v: unknown) => { success: true; data: T } | { success: false };
  },
  v: unknown,
): T {
  const result = schema.safeParse(v);
  if (!result.success)
    throw new BadRequestException('입력 형식을 확인해 주세요.');
  return result.data;
}
import { SpacesService } from '../spaces/service.js';
@Injectable()
export class WorkspaceService {
  constructor(
    @Inject(SpacesService) private spaces: SpacesService,
    @Inject(DOCS) private docs: Repository<Document>,
    @Inject(TEMPLATES) private templates: Repository<Template>,
  ) {}
  template(u: User, id: string) {
    const t = this.templates.get(id);
    if (!t || (t.scope === 'workspace' && t.workspace_id !== u.workspace_id))
      throw new NotFoundException();
    return templateSchema.parse(t);
  }
  catalog(u: User, query: unknown) {
    const q = input(templateQuerySchema, query);
    return templatesSchema.parse(
      this.templates
        .list()
        .filter(
          (t) =>
            (t.scope === 'default' || t.workspace_id === u.workspace_id) &&
            (!q.category || q.category === t.category) &&
            (!q.search ||
              (t.name + ' ' + t.description)
                .toLowerCase()
                .includes(q.search.toLowerCase())),
        ),
    );
  }
  private row(u: User, id: string) {
    const d = this.docs.get(id);
    if (!d || d.workspace_id !== u.workspace_id) throw new NotFoundException();
    return d;
  }
  hasDocumentsInSpace(u: User, id: string) {
    return this.docs
      .list()
      .some(
        (d) =>
          d.workspace_id === u.workspace_id && (d.space_id ?? 'default') === id,
      );
  }
  private editable(u: User, id: string) {
    const d = this.row(u, id);
    if (!documentAccess(u, d).edit) throw new ForbiddenException();
    return d;
  }
  read(u: User, id: string) {
    const d = this.row(u, id);
    const access = documentAccess(u, d);
    if (!access.metadata) throw new ForbiddenException();
    return !access.body ? metadataSchema.parse(d) : documentSchema.parse(d);
  }
  list(u: User, mine = false, space?: string) {
    if (space) this.spaces.get(u, space);
    const docs = this.docs
      .list()
      .filter(
        (d) =>
          d.workspace_id === u.workspace_id &&
          (!space || (d.space_id ?? 'default') === space) &&
          documentAccess(u, d).metadata &&
          (!mine || d.authors.includes(u.id)),
      );
    const ids = new Set(docs.map((d) => d.document_id));
    return docs.map((d) =>
      !documentAccess(u, d).body
        ? metadataSchema.parse(d)
        : treeItemSchema.parse({
            ...d,
            parent_id: d.parent_id && ids.has(d.parent_id) ? d.parent_id : null,
          }),
    );
  }
  private persist(d: Document) {
    const v = input(documentSchema, {
      ...d,
      updated_at: new Date().toISOString(),
    });
    this.docs.set(v.document_id, v);
    return v;
  }
  create(u: User, body: unknown) {
    if (!canCreateDocument(u)) throw new ForbiddenException();
    const v = input(createDocumentSchema, body);
    const parent = v.parent_id ? this.editable(u, v.parent_id) : null;
    const space = this.spaces.get(
      u,
      v.space_id ?? parent?.space_id ?? 'default',
    );
    if (parent && (parent.space_id ?? 'default') !== space.space_id)
      throw new BadRequestException('다른 스페이스의 문서입니다.');
    const t = v.template_id ? this.template(u, v.template_id) : null;
    return this.persist({
      document_id: crypto.randomUUID(),
      space_id: space.space_id,
      workspace_id: u.workspace_id,
      parent_id: v.parent_id ?? null,
      template_id: t?.id ?? null,
      title: '',
      type: t?.report_type ?? null,
      created_by: u.id,
      authors: [u.id],
      reader_ids: [],
      team_ids: [],
      lead_author_team_ids: [],
      status: 'writing',
      is_submitted: false,
      required_fields: [
        ...(t?.required_fields ?? ['title', 'period_start', 'period_end']),
      ],
      required_section_ids:
        t?.sections.filter((s) => s.required).map((s) => s.id) ?? [],
      period_start: null,
      period_end: null,
      approved_by: null,
      approved_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      summary: '',
      keywords: [],
      sections: t
        ? this.initialSections(t)
        : [
            {
              section_id: crypto.randomUUID(),
              heading: '본문',
              summary: '',
              key_facts: [],
              content: [],
            },
          ],
    });
  }
  private initialSections(t: Template) {
    return t.sections.map((s) => ({
      section_id: s.id,
      heading: s.heading,
      summary: '',
      key_facts: [],
      content: structuredClone(s.initial_blocks),
    }));
  }
  applyTemplate(u: User, id: string, templateId: string) {
    const d = this.editable(u, id);
    if (d.is_submitted || d.template_id)
      throw new BadRequestException(
        '빈 문서 초안에만 템플릿을 적용할 수 있습니다.',
      );
    const t = this.template(u, templateId);
    const empty = (section: Document['sections'][number]) =>
      section.heading === '본문' &&
      section.content.every(
        (block) =>
          block.type === 'paragraph' &&
          !block.children?.length &&
          (!block.content ||
            (Array.isArray(block.content) && !block.content.length)),
      );
    return this.persist({
      ...d,
      template_id: t.id,
      type: t.report_type,
      required_fields: [...t.required_fields],
      required_section_ids: t.sections
        .filter((s) => s.required)
        .map((s) => s.id),
      sections: [
        ...d.sections.filter((s) => !empty(s)),
        ...this.initialSections(t),
      ],
    });
  }
  private validateSubmission(d: Document) {
    const result = getSubmissionReadiness(d);
    if (!result.canSubmit)
      throw new BadRequestException({ message: submissionMessage, ...result });
  }
  patch(u: User, id: string, body: unknown) {
    const current = this.editable(u, id);
    const patch = input(editDocumentSchema, body);
    const d = { ...current, ...patch };
    if (patch.sections) {
      const updates = new Map(patch.sections.map((s) => [s.section_id, s]));
      if (updates.size !== patch.sections.length)
        throw new BadRequestException('중복된 섹션입니다.');
      d.sections = current.sections.map((s) => {
        const update = updates.get(s.section_id);
        updates.delete(s.section_id);
        return update ?? s;
      });
      d.sections.push(...updates.values());
    }
    if (!d.authors.includes(d.created_by))
      throw new BadRequestException('생성자를 작성자에 포함해야 합니다.');
    if (d.is_submitted) this.validateSubmission(d);
    return this.persist(d);
  }
  submit(u: User, id: string) {
    const d = this.editable(u, id);
    this.validateSubmission(d);
    return this.persist({
      ...d,
      is_submitted: true,
      status: d.is_submitted ? d.status : 'written',
    });
  }
  move(u: User, id: string, body: unknown) {
    const d = this.editable(u, id),
      v = input(moveSchema, body);
    let cursor = v.parent_id;
    if (
      cursor &&
      (this.editable(u, cursor).space_id ?? 'default') !==
        (d.space_id ?? 'default')
    )
      throw new BadRequestException('같은 스페이스 안에서 이동할 수 있습니다.');
    while (cursor) {
      if (cursor === id)
        throw new BadRequestException('하위 문서로 이동할 수 없습니다.');
      cursor = this.row(u, cursor).parent_id;
    }
    return this.persist({ ...d, parent_id: v.parent_id });
  }
  remove(u: User, id: string) {
    const d = this.row(u, id);
    if (!documentAccess(u, d).remove) throw new ForbiddenException();
    if (this.docs.list().some((x) => x.parent_id === id))
      throw new ConflictException('하위 문서를 먼저 이동해 주세요.');
    this.docs.delete(id);
  }
  saveTemplate(u: User, body: unknown) {
    const v = input(saveTemplateSchema, body);
    const d = this.editable(u, v.document_id);
    const t = input(templateSchema, {
      id: crypto.randomUUID(),
      name: v.name,
      category: v.category,
      report_type: v.report_type,
      description: v.description,
      scope: 'workspace',
      workspace_id: u.workspace_id,
      created_by: u.id,
      created_at: new Date().toISOString(),
      required_fields: [...d.required_fields],
      sections: d.sections.map((s) => ({
        id: s.section_id,
        heading: s.heading,
        required: d.required_section_ids.includes(s.section_id),
        description: '',
        initial_blocks: structuredClone(s.content),
      })),
    });
    this.templates.set(t.id, t);
    return t;
  }
}
