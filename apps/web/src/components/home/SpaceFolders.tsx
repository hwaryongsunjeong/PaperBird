import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pin, Plus } from 'lucide-react';
import { useStored } from '../workspace/useStored';
import { ShellTooltip } from './ShellTools';
import type { HomeSpace } from './useHomeSpaces';
export function SpaceFolders({
  spaces,
  sample,
}: {
  spaces: HomeSpace[];
  sample: boolean;
}) {
  const [pins, setPins] = useStored<string[]>(
    sample ? 'folder-pins-preview' : 'folder-pins',
    sample ? ['demo'] : [],
  );
  const [pinning, setPinning] = useState(''),
    [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const update = () => {
    const el = scroller.current;
    if (el)
      setEdges({
        left: el.scrollLeft > 2,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
      });
  };
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    update();
    return () => observer.disconnect();
  }, [spaces.length, pins.join(',')]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const ordered = [...spaces].sort((a, b) => {
    const ai = pins.indexOf(a.id),
      bi = pins.indexOf(b.id);
    return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
  });
  function pin(id: string) {
    if (pinning) return;
    if (pins.includes(id)) {
      if (!setPins(pins.filter((p) => p !== id)))
        setError('고정을 변경하지 못했어요.');
      return;
    }
    setPinning(id);
    timer.current = setTimeout(() => {
      if (!setPins((current) => [...current, id]))
        setError('고정을 저장하지 못했어요.');
      setPinning('');
      scroller.current?.scrollTo({ left: 0, behavior: 'smooth' });
    }, 350);
  }
  return (
    <section className="folderShelf">
      <div className="folderScroller" ref={scroller} onScroll={update}>
        {ordered.length ? (
          ordered.map((space) => (
            <article
              key={space.id}
              className={
                'spaceFolder ' + (pinning === space.id ? 'pinning' : '')
              }
              style={{ '--folder-color': space.color } as CSSProperties}
            >
              <Link
                className="folderOpen"
                href={'/spaces/' + space.id + '/board'}
                aria-label={space.name + ' 보드 열기'}
              >
                <span className="folderBack" />
                {Array.from(
                  { length: Math.min(3, space.docs.length) },
                  (_, i) => (
                    <span className={'folderPaper paper' + i} key={i}>
                      <i />
                      <i />
                      <i />
                    </span>
                  ),
                )}
                <span className="folderFront">
                  <b>{space.name}</b>
                  <small>{space.docs.length}개 문서</small>
                </span>
              </Link>
              <ShellTooltip
                label={pins.includes(space.id) ? '고정 해제' : '스페이스 고정'}
                side="right"
              >
                <button
                  className={
                    'folderPin ' + (pins.includes(space.id) ? 'pinned' : '')
                  }
                  aria-label={
                    space.name +
                    ' ' +
                    (pins.includes(space.id) ? '고정 해제' : '고정')
                  }
                  aria-pressed={pins.includes(space.id)}
                  onClick={() => pin(space.id)}
                >
                  <Pin
                    size={16}
                    fill={pins.includes(space.id) ? 'currentColor' : 'none'}
                  />
                </button>
              </ShellTooltip>
            </article>
          ))
        ) : (
          <div className="emptyFolder">
            <svg viewBox="0 0 500 210" preserveAspectRatio="none" aria-hidden>
              <path d="M20 5H135L160 30H480Q495 30 495 48V190Q495 205 480 205H20Q5 205 5 190V20Q5 5 20 5Z" />
            </svg>
            <h2>스페이스를 생성하세요</h2>
            <Link href="/spaces/new">
              <Plus size={14} />
              스페이스 만들기
            </Link>
          </div>
        )}
      </div>
      <span className="shelfFade left" data-visible={edges.left} />
      <span className="shelfFade right" data-visible={edges.right} />
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
