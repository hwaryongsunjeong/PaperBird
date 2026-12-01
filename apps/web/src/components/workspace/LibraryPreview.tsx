import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Star, X } from 'lucide-react';
import { Button } from '../ui/button';
import { DynamicEditor } from './DynamicEditor';
import type { TemplateContent } from './customTemplates';

export function LibraryPreview({
  name,
  description,
  content,
  template,
  starred,
  toggleStar,
  previous,
  next,
  onClose,
  href,
  onEdit,
  disabledReason,
}: {
  name: string;
  description: string;
  content: TemplateContent;
  template: boolean;
  starred: boolean;
  toggleStar: () => void;
  previous?: () => void;
  next?: () => void;
  onClose: () => void;
  href: string;
  onEdit?: () => void;
  disabledReason?: string;
}) {
  const panel = useRef<HTMLElement>(null);
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const navigationFocus = useRef<'previous' | 'next' | null>(null);
  useEffect(() => {
    if (window.matchMedia('(max-width: 1000px)').matches)
      panel.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [name]);
  useEffect(() => {
    if (!navigationFocus.current) return;
    const preferred =
      navigationFocus.current === 'previous'
        ? previousButton.current
        : nextButton.current;
    const fallback = previous
      ? previousButton.current
      : next
        ? nextButton.current
        : closeButton.current;
    (preferred?.disabled ? fallback : preferred)?.focus({
      preventScroll: true,
    });
    navigationFocus.current = null;
  }, [name, previous, next]);
  return (
    <aside
      ref={panel}
      className="libraryPreview panel"
      aria-label={name + ' 미리보기'}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="libraryPreviewNav">
        <Button
          ref={previousButton}
          variant="ghost"
          size="icon"
          aria-label="이전 항목"
          disabled={!previous}
          onClick={() => {
            navigationFocus.current = 'previous';
            previous?.();
          }}
        >
          <ChevronLeft />
        </Button>
        <Button
          ref={nextButton}
          variant="ghost"
          size="icon"
          aria-label="다음 항목"
          disabled={!next}
          onClick={() => {
            navigationFocus.current = 'next';
            next?.();
          }}
        >
          <ChevronRight />
        </Button>
        <Button
          ref={closeButton}
          variant="ghost"
          size="icon"
          aria-label="미리보기 닫기"
          className="ml-auto"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      <div className="libraryPreviewTitle">
        <h2>{name}</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="별표"
          aria-pressed={starred}
          onClick={toggleStar}
        >
          <Star fill={starred ? 'currentColor' : 'none'} />
        </Button>
      </div>
      <p>{description}</p>
      <div className="toolbar">
        {disabledReason ? (
          <div>
            <Button disabled aria-describedby="template-use-reason">
              사용
            </Button>
            <p
              id="template-use-reason"
              className="mt-2 text-sm text-muted-foreground"
            >
              {disabledReason}
            </p>
          </div>
        ) : (
          <Link className="button primary" href={href}>
            {template ? '사용' : '템플릿 사용'}
          </Link>
        )}
        {onEdit && (
          <Button variant="outline" onClick={onEdit}>
            템플릿 편집
          </Button>
        )}
      </div>
      <div className="libraryPreviewBody">
        <DynamicEditor body={content.body} sections={content.sections} />
      </div>
    </aside>
  );
}
