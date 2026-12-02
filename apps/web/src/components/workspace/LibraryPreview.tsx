import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Copy, Star, X } from 'lucide-react';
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
  onClose,
  href,
  onEdit,
  onDuplicate,
  disabledReason,
  label,
  color,
  background,
  recommended = false,
}: {
  name: string;
  description: string;
  content: TemplateContent;
  template: boolean;
  starred: boolean;
  toggleStar: () => void;
  onClose: () => void;
  href: string;
  onEdit?: () => void;
  onDuplicate: () => void;
  disabledReason?: string;
  label: string;
  color?: string;
  background?: string;
  recommended?: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!recommended && window.matchMedia('(max-width:1000px)').matches)
      panel.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches
          ? 'instant'
          : 'smooth',
      });
  }, [name, recommended]);
  return (
    <aside
      ref={panel}
      className="libraryPreview"
      aria-label={name + ' 미리보기'}
    >
      <div className="libraryPreviewNav">
        <span className="chip" style={{ color, background }}>
          {label}
        </span>
        <div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={name + ' 복제'}
            onClick={onDuplicate}
          >
            <Copy />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={starred ? 'isStarred' : ''}
            aria-label="즐겨찾기"
            aria-pressed={starred}
            onClick={toggleStar}
          >
            <Star fill={starred ? 'currentColor' : 'none'} />
          </Button>
          {!recommended && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="미리보기 닫기"
              onClick={onClose}
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      {recommended && (
        <small className="libraryRecommendation">
          추천 {template ? '템플릿' : '블록'}
        </small>
      )}
      <h2>{name}</h2>
      <p>{description}</p>
      <div className="libraryPreviewActions">
        {disabledReason ? (
          <>
            <Button disabled>{template ? '템플릿 사용' : '블록 사용'}</Button>
            <small>{disabledReason}</small>
          </>
        ) : (
          <Button asChild>
            <Link href={href}>{template ? '템플릿 사용' : '블록 사용'}</Link>
          </Button>
        )}
        {onEdit && (
          <Button variant="outline" onClick={onEdit}>
            템플릿 편집
          </Button>
        )}
      </div>
      <small className="libraryPreviewCaption">미리보기</small>
      <div className="libraryPreviewBody">
        <div className="libraryPaper">
          <h3>{name}</h3>
          <DynamicEditor
            key={name}
            body={content.body}
            sections={content.sections}
          />
        </div>
      </div>
    </aside>
  );
}
