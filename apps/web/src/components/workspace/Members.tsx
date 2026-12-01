'use client';
import { useEffect, useRef, useState } from 'react';
import { Info, MoreHorizontal, Plus, Search } from 'lucide-react';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { UserAvatar } from '../UserAvatar';
import { Workspace, Tabs } from './UI';
import { useStored } from './useStored';
import { sampleName } from '../home/sample';
import { WorkspaceDialog } from './WorkspaceDialog';
import { InviteMembers } from './InviteMembers';
import '@/styles/management.css';

const names = [
  '이승열',
  '라온 관리자',
  '김도윤',
  '정하린',
  '박지우',
  '안지호',
  '이세준',
  '정유나',
  '김민재',
];
const emails = [
  'seungyeol',
  'admin',
  'doyun',
  'harin',
  'jiwoo',
  'jiho',
  'sejun',
  'yuna',
  'minjae',
];
const jobs = [
  '대표 · PD',
  '계정 · 권한 관리',
  '클라이언트 개발 리드',
  '라이브 운영 리드',
  '아트 리드',
  '클라이언트 개발',
  'QA',
  '커뮤니티 매니저',
  '서버 개발',
];
const activity = [
  '방금 · 11월 4주차 주간 보고 수정',
  '3일 전 · 안지호 초대',
  '2시간 전 · 서버 점검 공지 개선 보고 반려',
  '1시간 전 · 겨울 업데이트 성과 보고 저장',
  '어제 · 시즌 배너 리뷰 확정',
  '2시간 전 · 로딩 시간 최적화 개선 보고 제출',
  '어제 · 11/29 일간 보고 저장',
  '어제 · 유저 반응 보고서 읽음',
  '2일 전 · 서버 점검 공지 개선 보고 작성',
];
const presence = [
  '활동 중',
  '오프라인',
  '활동 중',
  '자리 비움',
  '활동 중',
  '활동 중',
  '활동 중',
  '오프라인',
  '자리 비움',
];
const roles = ['전체', '임원', '관리자', '팀장', '직원'];
const seed = names.map((name, i) => ({
  name,
  email: emails[i] + '@raongames.io',
  role: [
    '임원',
    '관리자',
    '팀장',
    '팀장',
    '팀장',
    '직원',
    '직원',
    '직원',
    '직원',
  ][i],
}));

function RoleInfo() {
  const [open, setOpen] = useState(false),
    [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) {
        setOpen(false);
        setPinned(false);
      }
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        ref.current?.querySelector('button')?.focus();
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return (
    <div
      className="memberRoleInfo"
      ref={ref}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => !pinned && setOpen(false)}
    >
      <button
        aria-label="역할 안내"
        aria-expanded={open}
        aria-describedby={open ? 'member-role-help' : undefined}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          if (
            !pinned &&
            !e.currentTarget.parentElement?.contains(e.relatedTarget)
          )
            setOpen(false);
        }}
        onClick={() => {
          setPinned(!pinned);
          setOpen(!pinned);
        }}
      >
        <Info size={18} />
      </button>
      {open && (
        <div id="member-role-help" role="tooltip" className="memberRoleHelp">
          <b>역할별 권한</b>
          <p>
            <strong>임원 · 관리자</strong> 구성원 초대와 스페이스 설정을
            관리해요.
          </p>
          <p>
            <strong>팀장</strong> 팀의 문서를 검토하고 확정해요.
          </p>
          <p>
            <strong>직원</strong> 문서를 작성하고 검토를 요청해요.
          </p>
        </div>
      )}
    </div>
  );
}

export function Members({
  base,
  space,
  invite = false,
}: {
  base: string;
  space: string;
  invite?: boolean;
}) {
  const [members, setMembers] = useStored(base + '/members', seed);
  const [roleFilter, setRoleFilter] = useState('전체'),
    [q, Q] = useState(''),
    [msg, M] = useState('');
  const [dialogOpen, setDialogOpen] = useState(Boolean(invite));
  const [removing, setRemoving] = useState<(typeof seed)[number] | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => M(''), 2500);
    return () => clearTimeout(id);
  }, [msg]);
  const filtered = members.filter(
    (m) =>
      (m.name + m.email)
        .toLocaleLowerCase()
        .includes(q.trim().toLocaleLowerCase()) &&
      (roleFilter === '전체' || m.role === roleFilter),
  );
  return (
    <Workspace title="구성원" space={space}>
      <RoleInfo />
      <p className="memberSubtitle">
        {sampleName(space)} 스페이스에 있는 사람들이에요
      </p>
      <div className="memberToolbar">
        <label className="memberSearch">
          <Search size={17} />
          <input
            aria-label="구성원 검색"
            placeholder="이름 또는 이메일 검색"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus size={17} />
          초대하기
        </Button>
      </div>
      <Tabs
        items={roles}
        value={roleFilter}
        onChange={setRoleFilter}
        label={(role) => (
          <>
            {role}
            <span className="memberFilterCount">
              {role === '전체'
                ? members.length
                : members.filter((m) => m.role === role).length}
            </span>
          </>
        )}
      />
      <div className="scroll memberTable">
        <table>
          <colgroup>
            {['30.3%', '8.7%', '19.3%', '9.2%', '25.5%', '7%'].map((width) => (
              <col key={width} style={{ width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {['이름', '역할', '직무', '상태', '최근 활동', '작성 문서'].map(
                (label) => (
                  <th key={label}>{label}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => {
              const index = seed.findIndex((s) => s.email === m.email),
                self = m.email === seed[0].email;
              const status = presence[index] || '오프라인';
              return (
                <tr key={m.email} data-self={self}>
                  <td>
                    <div className="person">
                      <span className="memberAvatar">
                        <UserAvatar name={m.name} />
                        <i className="presenceDot" data-presence={status} />
                      </span>
                      <span>
                        <b>{m.name}</b>
                        {self && <span className="memberSelf">나</span>}
                        <small>{m.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="memberRoleBadge" data-role={m.role}>
                      {m.role}
                    </span>
                  </td>
                  <td>{jobs[index] || '—'}</td>
                  <td>
                    <span className="memberPresence" data-presence={status}>
                      <i />
                      {status}
                    </span>
                  </td>
                  <td>
                    <span className="memberActivity">
                      {activity[index] || '최근 활동 없음'}
                    </span>
                  </td>
                  <td>
                    <div className="memberRowEnd">
                      <span>
                        {[41, 0, 27, 33, 19, 18, 52, 24, 15][index] ?? 0}
                      </span>
                      {m.role !== '임원' && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="memberMore"
                              aria-label={m.name + ' 관리'}
                            >
                              <MoreHorizontal size={16} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {m.role !== '관리자' &&
                              ['팀장', '직원']
                                .filter((r) => r !== m.role)
                                .map((role) => (
                                  <DropdownMenuItem
                                    key={role}
                                    onSelect={() => {
                                      if (
                                        setMembers((current) =>
                                          current.map((p) =>
                                            p.email === m.email
                                              ? { ...p, role }
                                              : p,
                                          ),
                                        )
                                      )
                                        M('역할을 변경했어요.');
                                    }}
                                  >
                                    {role}으로 변경
                                  </DropdownMenuItem>
                                ))}
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setRemoving(m)}
                            >
                              스페이스에서 제거
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!filtered.length && (
              <tr>
                <td colSpan={6} className="memberEmpty">
                  검색 조건에 맞는 구성원이 없어요.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {msg && (
        <p role="status" className="managementToast">
          {msg}
        </p>
      )}
      {dialogOpen && (
        <InviteMembers
          base={base}
          space={space}
          onClose={() => setDialogOpen(false)}
          onSuccess={() => {
            setDialogOpen(false);
            M('초대 미리보기를 만들었어요.');
          }}
        />
      )}
      <WorkspaceDialog
        title="구성원 제거"
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
      >
        <p>{removing?.name} 님을 이 스페이스에서 제거할까요?</p>
        <div className="actions">
          <Button variant="outline" onClick={() => setRemoving(null)}>
            취소
          </Button>
          <Button
            onClick={() => {
              if (
                removing &&
                setMembers((current) =>
                  current.filter((m) => m.email !== removing.email),
                )
              ) {
                setRemoving(null);
                M('스페이스에서 제거했어요.');
              }
            }}
          >
            제거
          </Button>
        </div>
      </WorkspaceDialog>
    </Workspace>
  );
}
