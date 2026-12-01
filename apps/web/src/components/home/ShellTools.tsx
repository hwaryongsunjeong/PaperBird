'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import Link from 'next/link';
import { HoverCard } from 'radix-ui';
import { Tooltip, TooltipTrigger, TooltipContent } from '../ui/tooltip';
import {
  ArrowUpToLine,
  BarChart3,
  Bell,
  CircleHelp,
  Moon,
  Undo2,
  UserRound,
} from 'lucide-react';
import { Rail } from './styles';
import { useStored } from '../workspace/useStored';
import { WorkspaceDialog } from '../workspace/WorkspaceDialog';
import {
  notificationCatalog,
  initialReadNotifications,
} from '../workspace/notificationCatalog';

export function ShellTooltip({
  label,
  children,
}: {
  label: string;
  children: ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="left" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

const notices = [0, 1, 3].map((id, index) => {
  const item = notificationCatalog.find((notice) => notice.id === id)!;
  return {
    ...item,
    title: item.previewTitle,
    icon: [UserRound, BarChart3, Undo2][index],
  };
});

export function ShellTools({
  base,
  sample,
  scrollToTop,
}: {
  base: string;
  sample: boolean;
  scrollToTop: () => void;
}) {
  const [read, markRead] = useStored<number[]>(
    'read',
    initialReadNotifications,
  );
  const [guide, setGuide] = useState(false);
  const [toast, setToast] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const unread = sample
    ? [0, 1, 2, 3, 4, 5].filter((id) => !read.includes(id)).length
    : 0;
  function showComingSoon() {
    setToast(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(false), 2500);
  }
  return (
    <>
      <Rail aria-label="도구">
        <HoverCard.Root openDelay={0} closeDelay={150}>
          <HoverCard.Trigger asChild>
            <Link
              className="tool notificationTool"
              href="/notifications"
              aria-label="알림"
              data-unread={unread > 0}
            >
              <Bell size={19} />
            </Link>
          </HoverCard.Trigger>
          <HoverCard.Portal>
            <HoverCard.Content
              className="pb-shell-notifications"
              side="left"
              align="start"
              sideOffset={10}
              collisionPadding={12}
              role="region"
              aria-label="알림 미리보기"
            >
              <header>
                <strong>알림</strong>
                <span>읽지 않음 {unread}</span>
              </header>
              {sample ? (
                notices.map(
                  ({ id, kind, title, time, href, icon: Icon, tone }) => (
                    <Link
                      key={id}
                      href={href}
                      className="notificationPreviewRow"
                      data-read={read.includes(id)}
                      onClick={() =>
                        markRead((current) => [...new Set([...current, id])])
                      }
                    >
                      <span className={'notificationPreviewIcon ' + tone}>
                        <Icon size={17} />
                      </span>
                      <span className="notificationPreviewCopy">
                        <small>{kind}</small>
                        <b>{title}</b>
                        <time>{time}</time>
                      </span>
                    </Link>
                  ),
                )
              ) : (
                <p className="notificationPreviewEmpty">새 알림이 없어요</p>
              )}
              <Link className="allNotifications" href="/notifications">
                모든 알림 보기
              </Link>
            </HoverCard.Content>
          </HoverCard.Portal>
        </HoverCard.Root>
        <ShellTooltip label="오목이 AI 챗봇">
          <Link
            className="tool brand"
            href={base + '/omok'}
            aria-label="오목이 AI 챗봇"
          >
            <span className="mascot" aria-hidden />
          </Link>
        </ShellTooltip>
        <ShellTooltip label="알아보기">
          <button
            className="tool"
            type="button"
            aria-label="알아보기"
            onClick={() => setGuide(true)}
          >
            <CircleHelp size={18} />
          </button>
        </ShellTooltip>
        <ShellTooltip label="테마 변경">
          <button
            className="tool"
            type="button"
            aria-label="테마 변경"
            onClick={showComingSoon}
          >
            <Moon size={18} />
          </button>
        </ShellTooltip>
        <ShellTooltip label="맨 위로">
          <button
            className="toTop"
            type="button"
            aria-label="맨 위로"
            onClick={scrollToTop}
          >
            <ArrowUpToLine size={18} />
          </button>
        </ShellTooltip>
      </Rail>
      {toast && (
        <div className="pb-shell-toast" role="status">
          준비 중이에요
        </div>
      )}
      {guide && (
        <WorkspaceDialog open title="사용 가이드" onOpenChange={setGuide}>
          <p className="mb-5 text-sm text-muted-foreground">
            필요한 기능으로 이동해 문서를 작성하고 함께 검토하세요.
          </p>
          <nav className="pb-shell-guide" aria-label="사용 가이드">
            {[
              ['문서 작성', '/docs/new/edit', '빈 문서에서 보고서를 시작해요.'],
              [
                '템플릿 고르기',
                '/templates',
                '양식을 미리 보고 새 문서에 적용해요.',
              ],
              ['문서 검토', '/board', '작성·검토·확정·반려 상태를 확인해요.'],
              [
                '보고서 확인',
                '/reports',
                '전달받은 보고서와 주간 변화를 살펴봐요.',
              ],
            ].map(([title, href, description]) => (
              <Link
                key={href}
                href={base + href}
                onClick={() => setGuide(false)}
              >
                <b>{title}</b>
                <span>{description}</span>
              </Link>
            ))}
          </nav>
        </WorkspaceDialog>
      )}
    </>
  );
}
