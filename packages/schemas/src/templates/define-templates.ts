import type { Template } from '../template';

type SectionDefinition = {
  heading: string;
  columns?: string[];
  block?: 'paragraph' | 'checkListItem' | 'callout';
};
type CatalogEntry = { id: string; name: string; sections: SectionDefinition[] };

export function emptyTable(columns: string[]) {
  return {
    type: 'table',
    content: {
      type: 'tableContent',
      headerRows: 1,
      rows: [
        { cells: columns.map((text) => [{ type: 'text', text, styles: {} }]) },
        { cells: columns.map(() => []) },
      ],
    },
  };
}

export function defineTemplates(
  category: string,
  entries: CatalogEntry[],
): Template[] {
  return entries.map(({ id, name, sections }) => ({
    id,
    name,
    category,
    description: sections.map((section) => section.heading).join(' · '),
    report_type: null,
    scope: 'default',
    workspace_id: null,
    created_by: null,
    created_at: '2026-11-30T00:00:00Z',
    required_fields: ['title', 'period_start', 'period_end'],
    sections: sections.map(({ heading, block, columns }, index) => ({
      id: id + '-' + (index + 1),
      heading,
      description: heading,
      required: index === 0,
      initial_blocks: [
        columns
          ? emptyTable(columns)
          : { type: block ?? 'paragraph', content: [] },
      ],
    })),
  }));
}
