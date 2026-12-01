'use client';
import { UserAvatar } from '../UserAvatar';
import {
  House,
  Columns3,
  File,
  Users,
  Settings,
  PanelLeftClose,
  ChevronUp,
  Bell,
  CircleHelp,
  Search,
  ArrowUpToLine,
  Menu as MenuIcon,
  Layers,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
} from '../ui/dialog';
import { Menu } from '../workspace/Menu';
import { Badge, Shell, Side, Main, Rail } from './styles';
function Mark() {
  return <Image src="/images/bird-emblem.webp" width={32} height={24} alt="" />;
}
export function Initial({
  name,
  color,
  small = false,
}: {
  name: string;
  color: string;
  small?: boolean;
}) {
  return (
    <Badge
      aria-hidden
      style={{
        background: color,
        ...(small
          ? { width: 26, height: 26, borderRadius: 8, fontSize: 10 }
          : {}),
      }}
    >
      {Array.from(name).slice(0, 2).join('')}
    </Badge>
  );
}
export function AppFrame({
  children,
  spaces,
  base,
  sample = false,
  home = false,
}: {
  children: ReactNode;
  spaces: readonly { name: string; color: string }[];
  base: string;
  sample?: boolean;
  home?: boolean;
}) {
  const path = usePathname();
  const [compact, setCompact] = useState(false);
  const main = useRef<HTMLElement>(null);

  const sections: Record<string, string> = {
    템플릿: 'templates',
    블록: 'blocks',
    '전달받은 보고서': 'reports',
    '구성원 보기': 'members',
    관리: 'settings',
    초대: 'members?invite=1',
  };
  return (
    <Shell data-compact={compact}>
      {' '}
      <Side aria-label="사이드바">
        <header>
          <Mark />
          <strong className="wide">PaperBird</strong>
          <button
            type="button"
            aria-label="사이드바 너비 전환"
            aria-expanded={!compact}
            onClick={() => setCompact((v) => !v)}
          >
            <PanelLeftClose size={18} />
          </button>
        </header>
        <div className="workspace">
          {spaces[0] ? (
            <>
              <Initial {...spaces[0]} />
              <div className="wide">
                <b>{spaces[0].name}</b>
                <small>스페이스{sample ? ' · 라온게임즈' : ''}</small>
              </div>
            </>
          ) : (
            <>
              <span aria-hidden>
                <Layers size={18} />
              </span>
              <span className="wide">내 스페이스</span>
            </>
          )}
        </div>
        <nav aria-label="홈 메뉴">
          <Link
            href={sample ? '/preview/home' : '/'}
            aria-label="홈"
            className={home ? 'navitem active' : 'navitem'}
            aria-current={home ? 'page' : undefined}
          >
            <House size={18} /> <span className="wide">홈</span>
          </Link>
          <Link
            href={base + '/board'}
            aria-current={path === base + '/board' ? 'page' : undefined}
            className="navitem"
            title="보드"
          >
            <Columns3 size={18} /> <span className="wide">보드</span>
          </Link>
          {[
            ['문서', '템플릿', '블록', '전달받은 보고서'],
            ['멤버', '구성원 보기', '관리', '초대'],
          ].map(([label, ...items]) => (
            <details open key={label}>
              <summary aria-label={label}>
                {label === '문서' ? <File size={18} /> : <Users size={18} />}
                <span className="wide">{label}</span>
                <ChevronUp className="disclosure wide" size={14} />
              </summary>
              <div className="wide">
                {items.map((i) => (
                  <p key={i}>
                    <Link
                      aria-current={
                        path === base + '/' + sections[i] ? 'page' : undefined
                      }
                      href={base + '/' + sections[i]}
                    >
                      {i}
                      {(i === '관리' || i === '초대') && (
                        <small className="adminTag">관리자</small>
                      )}
                    </Link>
                  </p>
                ))}
              </div>
            </details>
          ))}
          <Link
            href={base + '/settings'}
            aria-current={path === base + '/settings' ? 'page' : undefined}
            className="navitem"
            title="설정"
          >
            <Settings size={18} /> <span className="wide">설정</span>
          </Link>
        </nav>
        <Link className="profile" href="/me">
          <UserAvatar name="이승열" size="profile" online />
          <div className="wide">
            <b>{sample ? '이승열' : '내 정보'}</b>
            {sample && <small>seungyeol@raongames.io</small>}
          </div>
          {sample && <small className="roleTag wide">임원</small>}
        </Link>
      </Side>
      <Main ref={main} data-workspace={!home}>
        <Dialog>
          <DialogTrigger asChild>
            <button className="menuToggle">
              <MenuIcon size={17} /> 메뉴
            </button>
          </DialogTrigger>
          <DialogContent
            aria-describedby={undefined}
            className="max-h-[85dvh] overflow-y-auto rounded-2xl p-6 [&_nav]:grid [&_nav]:gap-2 [&_nav_a]:p-2"
          >
            <DialogTitle>전체 메뉴</DialogTitle>
            <Menu space={base.split('/').pop()} />
          </DialogContent>
        </Dialog>
        {children}
      </Main>
      <Rail aria-label="도구">
        <Link className="tool" href="/notifications" aria-label="알림">
          <Bell size={19} />
        </Link>
        <Link className="tool brand" href={base + '/omok'} aria-label="오목이">
          <span className="mascot" aria-hidden />
        </Link>
        <Link className="tool" href="/contact" aria-label="문의하기">
          <CircleHelp size={18} />
        </Link>
        <Link className="tool" href="/search" aria-label="통합 검색">
          <Search size={18} />
        </Link>
        <button
          type="button"
          aria-label="맨 위로"
          onClick={() => main.current?.scrollTo({ top: 0 })}
        >
          <ArrowUpToLine size={18} />
        </button>
      </Rail>
    </Shell>
  );
}
