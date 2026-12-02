import { findIndustryTemplate } from './industryTemplates';
import { authoredTemplates } from './authoredTemplates';
import type { EditorBlock } from './editorSchema';

export function industryContent(value: string): EditorBlock[] | undefined {
  const item = findIndustryTemplate(value);
  return item ? authoredTemplates[item.id]?.() : undefined;
}
