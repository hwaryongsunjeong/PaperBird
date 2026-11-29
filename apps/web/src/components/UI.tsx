'use client';
import {
  useEffect,
  useContext,
  createContext,
  useRef,
  useState,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { statusLabels, type Document } from '@paperbird/schemas';
import * as c from './ui.css';
import { FloatingLayer } from './FloatingLayer';
const HintContext = createContext<string | undefined>(undefined);
export function Button({
  variant = 'ghost',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof c.variants;
}) {
  const describedBy = useContext(HintContext);
  const btn = (
    <button
      aria-describedby={describedBy}
      type="button"
      className={[c.button, c.variants[variant], className].join(' ')}
      {...props}
    />
  );
  return !describedBy && variant === 'icon' && props['aria-label'] ? (
    <Tooltip label={props['aria-label']}>{btn}</Tooltip>
  ) : (
    btn
  );
}
export function Input({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={c.input + ' ' + className} {...props} />;
}
export function visibleTooltipAnchor<T>(anchor: T | null, panelOpen: boolean) {
  return panelOpen ? null : anchor;
}
export function Tooltip({
  label,
  children,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  disabled?: boolean;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();
  function hide() {
    clearTimeout(timer.current);
    setAnchor(null);
  }
  function show(node: HTMLElement) {
    clearTimeout(timer.current);
    if (!disabled) timer.current = setTimeout(() => setAnchor(node), 320);
  }
  const visible = visibleTooltipAnchor(anchor, disabled);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <span
      className={c.hint}
      data-tip={label}
      onPointerEnter={(e) => show(e.currentTarget)}
      onFocus={(e) => show(e.currentTarget)}
      onPointerLeave={() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(hide, 400);
      }}
      onBlur={hide}
      onPointerDown={hide}
      onKeyDown={(e) => {
        if (e.key === 'Escape') hide();
      }}
    >
      <HintContext.Provider value={id}>{children}</HintContext.Provider>
      {visible && (
        <FloatingLayer
          anchor={visible}
          id={id}
          role="tooltip"
          className={c.tip}
        >
          {label}
        </FloatingLayer>
      )}
    </span>
  );
}
export type Choice = {
  id?: string;
  label: string;
  run: () => void;
  active?: boolean;
  disabled?: boolean;
};
export function menuFocusIndex(key: string, index: number, count: number) {
  if (!count) return -1;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return (index + (key === 'ArrowDown' ? 1 : -1) + count) % count;
}
export function Menu({
  label,
  trigger,
  choices,
  variant = 'ghost',
  note,
  placement,
}: {
  label: string;
  trigger: ReactNode;
  choices: Choice[];
  variant?: keyof typeof c.variants;
  note?: string;
  placement?: 'side' | 'grid';
}) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLButtonElement | null>(null);
  const shown = !!menuAnchor;
  function setShown(value: boolean) {
    setMenuAnchor(value ? toggle.current : null);
  }
  const root = useRef<HTMLSpanElement>(null),
    toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!shown) return;
    const first = panel.current?.querySelector<HTMLButtonElement>(
      '[role=menuitem]:not(:disabled)',
    );
    (first ?? toggle.current)?.focus();
    const outside = (e: PointerEvent) => {
      if (
        e.target instanceof Node &&
        !root.current?.contains(e.target) &&
        !panel.current?.contains(e.target)
      )
        setShown(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [shown]);
  return (
    <span
      className={c.pop}
      ref={root}
      onBlur={(e) => {
        if (
          !e.currentTarget.contains(e.relatedTarget) &&
          !panel.current?.contains(e.relatedTarget)
        )
          setShown(false);
      }}
      onKeyDown={(e) => {
        if (shown && e.key === 'Tab') {
          setShown(false);
          toggle.current?.focus();
          return;
        }
        if (shown && e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setShown(false);
          toggle.current?.focus();
        } else if (
          shown &&
          (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) ||
            (placement === 'grid' &&
              ['ArrowLeft', 'ArrowRight'].includes(e.key)))
        ) {
          e.preventDefault();
          const all = Array.from(
            panel.current?.querySelectorAll<HTMLButtonElement>(
              '[role=menuitem]:not(:disabled)',
            ) ?? [],
          );
          const i = all.indexOf(document.activeElement as HTMLButtonElement);
          const step =
            placement === 'grid'
              ? (
                  {
                    ArrowDown: 3,
                    ArrowUp: -3,
                    ArrowLeft: -1,
                    ArrowRight: 1,
                  } as Record<string, number>
                )[e.key]
              : undefined;
          all[
            step === undefined
              ? menuFocusIndex(e.key, i, all.length)
              : (i + step + all.length) % all.length
          ]?.focus();
        }
      }}
    >
      <Tooltip label={label} disabled={shown}>
        <button
          ref={toggle}
          className={c.button + ' ' + c.variants[variant]}
          aria-label={label}
          aria-haspopup="menu"
          aria-controls={id}
          aria-expanded={shown}
          onKeyDown={(e) => {
            if (!shown && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              setShown(true);
            }
          }}
          onClick={() => setShown(!shown)}
        >
          {trigger}
        </button>
      </Tooltip>
      {menuAnchor && (
        <FloatingLayer
          anchor={menuAnchor}
          layerRef={panel}
          side={placement === 'side'}
          id={id}
          role="menu"
          label={label}
          className={c.menu + ' ' + (placement === 'grid' ? c.gridMenu : '')}
        >
          {note && <small>{note}</small>}
          {choices.map((x) => (
            <Button
              role="menuitem"
              key={x.id ?? x.label}
              disabled={x.disabled}
              onClick={() => {
                setShown(false);
                toggle.current?.focus();
                x.run();
              }}
            >
              {x.label}
              {x.active && <Check size={14} />}
            </Button>
          ))}
        </FloatingLayer>
      )}
    </span>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <Menu
      label={label}
      variant="secondary"
      trigger={
        <>
          {options.find((o) => o.value === value)?.label ?? label}
          <ChevronDown size={15} />
        </>
      }
      choices={options.map((o) => ({
        id: o.value,
        label: o.label,
        active: o.value === value,
        run: () => onChange(o.value),
      }))}
    />
  );
}
export function Dialog({
  title,
  children,
  wide = false,
  close,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={c.dialog + ' ' + (wide ? c.wide : '')}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const b = ref.current.getBoundingClientRect();
          if (
            e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom
          )
            close();
        }
      }}
    >
      <header className={c.dialogHead}>
        <h2 id={id}>{title}</h2>
        <Button aria-label="닫기" variant="icon" onClick={close}>
          <X size={18} />
        </Button>
      </header>
      {children}
    </dialog>
  );
}
export function Badge({ status }: { status: Document['status'] }) {
  return (
    <span className={c.badge}>
      <i aria-hidden className={c.dot + ' ' + c.dots[status]} />
      {statusLabels[status]}
    </span>
  );
}
