import type { CSSProperties } from 'react';
import type { EditorBlock } from './editorSchema';
import type { TemplateContent } from './customTemplates';
import { contentText } from './editorContent';
import { findIndustryTemplate } from './industryTemplates';

/** A lightweight view of the same document blocks used by preview and insertion. */
export function TemplateThumbnail({
  content,
  name,
  tone,
}: {
  content: TemplateContent;
  name: string;
  tone: string;
}) {
  const flatten = (items: EditorBlock[]): EditorBlock[] =>
    items.flatMap((block) => [block, ...flatten(block.children ?? [])]);
  const blocks = flatten(
    content.sections?.flatMap((section) => section.blocks) ?? [],
  );
  const headings = blocks
    .filter((block) => block.type === 'heading')
    .map((block) => contentText(block.content));
  const tables = blocks.filter((block) => block.type === 'table');
  const table =
    tables.find(
      (block) =>
        block.type === 'table' &&
        (block.content?.rows[0]?.cells.length ?? 0) >= 3,
    ) ?? tables[0];
  const checks = blocks.filter((block) => block.type === 'checkListItem');
  const layout = findIndustryTemplate(name)?.layout;
  const rows = table?.type === 'table' ? table.content?.rows.slice(0, 4) : [];
  const columns =
    layout === 'canvas' || blocks.some((block) => block.type === 'pbColumns');
  return (
    <div
      className={'templateThumb ' + (columns ? 'isCanvas' : '')}
      style={{ '--thumb-tone': tone } as CSSProperties}
    >
      <div className="thumbKicker">
        {findIndustryTemplate(name)?.category ?? '문서 양식'}
      </div>
      <strong className="thumbTitle">{name}</strong>
      {columns ? (
        <div className="thumbCanvas">
          {(headings.length ? headings : ['문제', '근거', '제안', '다음 단계'])
            .slice(0, 4)
            .map((heading, index) => (
              <section key={index}>
                <b>{heading.replace(/^\d+\.\s*/, '')}</b>
                <i />
                <i />
              </section>
            ))}
        </div>
      ) : (
        <>
          {headings[0] && <b className="thumbHeading">{headings[0]}</b>}
          <div className="thumbLines">
            <i />
            <i />
          </div>
          {rows?.length ? (
            <table>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    {row.cells.slice(0, 5).map((cell, c) => (
                      <td key={c}>{contentText(cell).trim() || '—'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="thumbSectionList">
              {headings.slice(1, 4).map((heading, index) => (
                <div key={index}>
                  <b>{heading}</b>
                  <i />
                </div>
              ))}
            </div>
          )}
          {(layout === 'checklist' || checks.length > 0) && (
            <div className="thumbChecks">
              {(checks.length
                ? checks.map((block) => contentText(block.content))
                : ['담당자 확인', '검토 완료']
              )
                .slice(0, 2)
                .map((text, index) => (
                  <div key={index}>
                    <span /> {text}
                  </div>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
