'use client';
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

type Rect = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
export function placeLayer(
  anchor: Rect,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  side = false,
) {
  const gap = 4,
    margin = 8;
  let left = side ? anchor.right + gap : anchor.left,
    top = side ? anchor.top : anchor.bottom + gap;
  if (left + width > viewportWidth - margin)
    left = side ? anchor.left - width - gap : anchor.right - width;
  if (
    !side &&
    top + height > viewportHeight - margin &&
    anchor.top > viewportHeight - anchor.bottom
  )
    top = anchor.top - height - gap;
  return {
    left: Math.max(margin, Math.min(left, viewportWidth - width - margin)),
    top: Math.max(margin, Math.min(top, viewportHeight - height - margin)),
  };
}
export function FloatingLayer({
  anchor,
  children,
  role,
  id,
  label,
  className,
  side = false,
  layerRef,
}: {
  anchor: HTMLElement;
  children: ReactNode;
  role: string;
  id: string;
  label?: string;
  className: string;
  side?: boolean;
  layerRef?: RefObject<HTMLDivElement | null>;
}) {
  const local = useRef<HTMLDivElement>(null);
  const ref = layerRef ?? local;
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    function update() {
      if (!node) return;
      const b = node.getBoundingClientRect();
      const p = placeLayer(
        anchor.getBoundingClientRect(),
        b.width,
        b.height,
        window.innerWidth,
        window.innerHeight,
        side,
      );
      node.style.left = p.left + 'px';
      node.style.top = p.top + 'px';
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(anchor);
    observer.observe(node);
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [anchor, side, ref]);
  return createPortal(
    <div
      ref={ref}
      id={id}
      role={role}
      aria-label={label}
      className={className}
      style={{
        position: 'fixed',
        zIndex: 1000,
        maxWidth: 'calc(100vw - 16px)',
      }}
    >
      {children}
    </div>,
    anchor.closest('dialog[open]') ?? document.body,
  );
}
