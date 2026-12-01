'use client';
import Link from 'next/link';
import { Workspace } from './UI';
import { useBoardDocuments } from './documentCatalog';
export function Board({ space, base }: { space: string; base: string }) {
  const docs = useBoardDocuments(space);
  return (
    <Workspace title="보드" space={space}>
      <div className="actions">
        <Link className="button primary" href={base + '/docs/new/edit'}>
          문서 작성
        </Link>
      </div>
      <div className="grid">
        {['작성한 문서', '검토대기', '확정', '반려'].map((s, i) => (
          <section
            key={s}
            className="panel"
            style={{ background: 'var(--pb-surface-muted)' }}
          >
            <h2>{s}</h2>
            {docs
              .filter((doc) => doc.status === s)
              .map((doc) => (
                <Link
                  key={doc.id}
                  className="card"
                  href={
                    base +
                    '/docs/' +
                    encodeURIComponent(doc.id) +
                    (i === 0 ? '/edit' : '')
                  }
                >
                  <b>{doc.title}</b>
                  <small>{doc.status}</small>
                </Link>
              ))}
          </section>
        ))}
      </div>
    </Workspace>
  );
}
