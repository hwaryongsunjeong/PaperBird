import { LayoutTemplate, Layers, X } from 'lucide-react';
import { Button } from '../ui/button';
import { DynamicEditor } from '../workspace/DynamicEditor';
import { TemplateThumbnail } from '../workspace/TemplateThumbnail';
import { documentContent } from '../workspace/editorContent';
import type { CatalogItem, Content } from '../../lib/server-api/client';
export function ConnectedCatalog({
  catalogTab,
  setCatalogTab,
  templates,
  blocks,
  preview,
  setPreview,
  busy,
  isAdmin,
  canEdit,
  createDocument,
  insertBlock,
}: {
  catalogTab: 'templates' | 'blocks';
  setCatalogTab: (value: 'templates' | 'blocks') => void;
  templates: CatalogItem[];
  blocks: CatalogItem[];
  preview: CatalogItem | null;
  setPreview: (value: CatalogItem | null) => void;
  busy: boolean;
  isAdmin: boolean;
  canEdit: boolean;
  createDocument: (id?: string) => Promise<void>;
  insertBlock: (blocks: Content['blocks']) => void;
}) {
  return (
    <section className="space-y-4">
      <div className="flex gap-2">
        <Button
          variant={catalogTab === 'templates' ? 'secondary' : 'ghost'}
          onClick={() => {
            setCatalogTab('templates');
            setPreview(null);
          }}
        >
          <LayoutTemplate size={16} />
          템플릿
        </Button>
        <Button
          variant={catalogTab === 'blocks' ? 'secondary' : 'ghost'}
          onClick={() => {
            setCatalogTab('blocks');
            setPreview(null);
          }}
        >
          <Layers size={16} />
          블록
        </Button>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {(catalogTab === 'templates' ? templates : blocks).map((item) => (
            <button
              key={item.id}
              className="min-w-0 overflow-hidden rounded-xl border bg-white text-left hover:border-primary"
              onClick={() => setPreview(item)}
            >
              <div className="h-32 overflow-hidden bg-muted p-3" aria-hidden>
                <TemplateThumbnail
                  name={item.name}
                  tone="#7a1f2e"
                  content={documentContent(item.content.blocks)}
                />
              </div>
              <strong className="block p-3 text-sm">{item.name}</strong>
            </button>
          ))}
        </div>
        {preview && (
          <aside className="libraryPreview min-w-0 rounded-xl border bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">{preview.name}</h2>
              <Button
                size="icon"
                variant="ghost"
                aria-label="미리보기 닫기"
                onClick={() => setPreview(null)}
              >
                <X />
              </Button>
            </div>
            <p className="my-3 text-sm text-muted-foreground">
              {preview.description}
            </p>
            <div className="max-h-[60vh] overflow-auto">
              <DynamicEditor
                key={preview.id}
                {...documentContent(preview.content.blocks)}
              />
            </div>
            {catalogTab === 'templates' ? (
              <Button
                className="mt-4"
                disabled={busy || isAdmin}
                onClick={() => createDocument(preview.id)}
              >
                이 양식으로 시작
              </Button>
            ) : (
              <Button
                className="mt-4"
                disabled={busy || !canEdit}
                onClick={() => insertBlock(preview.content.blocks)}
              >
                커서 위치에 추가
              </Button>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
