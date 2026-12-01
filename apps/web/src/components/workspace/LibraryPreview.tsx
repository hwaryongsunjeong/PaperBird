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
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.matchMedia('(max-width: 1000px)').matches)
      panel.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, []);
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
          variant="ghost"
          size="icon"
          aria-label="이전 항목"
          disabled={!previous}
          onClick={previous}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="다음 항목"
          disabled={!next}
          onClick={next}
        >
          <ChevronRight />
        </Button>
        <Button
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
        <Link className="button primary" href={href}>
          {template ? '사용' : '템플릿 사용'}
        </Link>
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
