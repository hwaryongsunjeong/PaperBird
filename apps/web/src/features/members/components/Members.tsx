'use client';
import { useEffect, useState } from 'react';
import { Network, List, MoreHorizontal, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Workspace, Tabs } from '@/features/workspace/components/UI';
import { useStored } from '@/features/workspace/model/useStored';
import { sampleName } from '@/features/home/model/sample';
import { WorkspaceDialog } from '@/features/workspace/components/WorkspaceDialog';
import { InviteMembers } from '@/features/members/components/InviteMembers';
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
const roles = ['전체', '관리자', '임원', '팀장', '직원'];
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
  const [removed] = useStored<
    { member: (typeof seed)[number]; removedAt: number }[]
  >(base + '/removed-members', []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [view, setView] = useState<'chart' | 'list'>('chart');
  const changeMembership = (next: typeof seed, archive: typeof removed) => {
    const memberKey = 'pb-ui-' + base + '/members',
      archiveKey = 'pb-ui-' + base + '/removed-members';
    let oldMembers: string | null = null,
      oldArchive: string | null = null;
    try {
      oldMembers = sessionStorage.getItem(memberKey);
      oldArchive = sessionStorage.getItem(archiveKey);
      sessionStorage.setItem(archiveKey, JSON.stringify(archive));
      sessionStorage.setItem(memberKey, JSON.stringify(next));
      window.dispatchEvent(new Event('pb-storage'));
      return true;
    } catch {
      try {
        if (oldMembers === null) sessionStorage.removeItem(memberKey);
        else sessionStorage.setItem(memberKey, oldMembers);
        if (oldArchive === null) sessionStorage.removeItem(archiveKey);
        else sessionStorage.setItem(archiveKey, oldArchive);
      } catch {}
      M('변경을 저장하지 못했어요. 다시 시도해 주세요.');
      return false;
    }
  };
  const [roleFilter, setRoleFilter] = useState('전체'),
    [q, Q] = useState(''),
    [msg, M] = useState('');
  const [roleChange, setRoleChange] = useState<{
    member: (typeof seed)[number];
    role: string;
  } | null>(null);
  const [roleError, setRoleError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(Boolean(invite));
  const [removing, setRemoving] = useState<(typeof seed)[number] | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => M(''), 2500);
    return () => clearTimeout(id);
  }, [msg]);
  const inactive = (email: string) =>
    removed.find((entry) => entry.member.email === email);
  // Keep inactive people in their original roster position without restoring access.
  const roster = [
    ...members,
    ...removed
      .filter((entry) => !members.some((m) => m.email === entry.member.email))
      .map((entry) => entry.member),
  ].sort((a, b) => {
    const ai = seed.findIndex((m) => m.email === a.email),
      bi = seed.findIndex((m) => m.email === b.email);
    return (ai < 0 ? seed.length : ai) - (bi < 0 ? seed.length : bi);
  });
  function restore(member: (typeof seed)[number]) {
    if (
      changeMembership(
        [...members, member],
        removed.filter((entry) => entry.member.email !== member.email),
      )
    )
      M('다시 활성화했어요.');
  }
  function memberActions(m: (typeof seed)[number]) {
    const archived = inactive(m.email);
    if (m.role === '임원')
      return <span className="memberActionSpace" aria-hidden />;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="memberMore"
            aria-label={m.name + ' 관리'}
          >
            <MoreHorizontal size={18} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {archived ? (
            <DropdownMenuItem
              disabled={now - archived.removedAt >= 30 * 86400000}
              onSelect={() => restore(m)}
            >
              다시 활성화
            </DropdownMenuItem>
          ) : (
            <>
              {m.role !== '관리자' &&
                ['팀장', '직원']
                  .filter((role) => role !== m.role)
                  .map((role) => (
                    <DropdownMenuItem
                      key={role}
                      onSelect={() => {
                        setRoleError('');
                        setRoleChange({ member: m, role });
                      }}
                    >
                      {role}으로 변경
                    </DropdownMenuItem>
                  ))}
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setRemoving(m)}
              >
                비활성화
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  const filtered = roster.filter(
    (m) =>
      (m.name + m.email)
        .toLocaleLowerCase()
        .includes(q.trim().toLocaleLowerCase()) &&
      (roleFilter === '전체' || m.role === roleFilter),
  );
  return (
    <Workspace title="구성원" space={space}>
      <p className="memberSubtitle">
        {sampleName(space)} 스페이스에 있는 사람들이에요
        {removed.length > 0 && (
          <span>
            {' '}
            · 활동 구성원 {members.length}명 · 비활성 {removed.length}명
          </span>
        )}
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
      <div className="memberFilterBar">
        <Tabs
          items={roles}
          value={roleFilter}
          onChange={setRoleFilter}
          label={(role) => (
            <>
              {role}
              <span className="memberFilterCount">
                {role === '전체'
                  ? roster.length
                  : roster.filter((m) => m.role === role).length}
              </span>
            </>
          )}
        />
        <div
          className="memberViewSwitch"
          role="group"
          aria-label="구성원 보기 방식"
        >
          <Button
            variant="ghost"
            size="icon"
            aria-label="조직도 보기"
            aria-pressed={view === 'chart'}
            onClick={() => setView('chart')}
          >
            <Network size={18} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="리스트 보기"
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            <List size={18} />
          </Button>
        </div>
      </div>
      {view === 'chart' && (
        <div
          className="memberOrgViewport"
          aria-label="관리자와 임원, 팀장, 직원 계층의 조직도"
          tabIndex={0}
        >
          <div className="memberOrgChart">
            <div className="memberOrgBranches">
              {roles
                .slice(1)
                .filter((role) => filtered.some((m) => m.role === role))
                .map((role) => (
                  <section
                    className="memberOrgBranch"
                    key={role}
                    data-role={role}
                  >
                    <h2>
                      <i data-role={role} />
                      {role}
                      <small>
                        {filtered.filter((m) => m.role === role).length}
                      </small>
                    </h2>
                    <div className="memberOrgPeople">
                      {filtered
                        .filter((m) => m.role === role)
                        .map((m) => (
                          <article
                            key={m.email}
                            data-inactive={!!inactive(m.email)}
                          >
                            <div className="memberOrgIdentity">
                              <UserAvatar name={m.name} />
                              <div>
                                <b>{m.name}</b>
                                <span>
                                  {inactive(m.email)
                                    ? '비활성'
                                    : jobs[
                                        seed.findIndex(
                                          (s) => s.email === m.email,
                                        )
                                      ] || '직무 미등록'}
                                </span>
                              </div>
                              {memberActions(m)}
                            </div>
                            <small>{m.email}</small>
                          </article>
                        ))}
                    </div>
                  </section>
                ))}
            </div>
            {!filtered.length && (
              <p className="memberEmpty">검색 조건에 맞는 구성원이 없어요.</p>
            )}
          </div>
        </div>
      )}
      <div className="scroll memberTable" hidden={view !== 'list'}>
        <table>
          <colgroup>
            {['29%', '9%', '18%', '10%', '24%', '10%'].map((width) => (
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
              const status = inactive(m.email)
                ? '비활성'
                : presence[index] || '오프라인';
              return (
                <tr
                  key={m.email}
                  data-self={self}
                  data-inactive={!!inactive(m.email)}
                >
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
                      {memberActions(m)}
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
        title="권한을 변경하시겠습니까?"
        open={!!roleChange}
        onOpenChange={(open) => {
          if (!open) setRoleChange(null);
        }}
      >
        <p>
          <strong>{roleChange?.member.name}</strong> 님의 권한을{' '}
          {roleChange?.member.role}에서 <strong>{roleChange?.role}</strong>으로
          변경합니다.
        </p>
        <p>변경한 권한에 따라 사용할 수 있는 기능이 달라져요.</p>
        {roleError && <p role="alert">{roleError}</p>}
        <div className="actions">
          <Button variant="outline" onClick={() => setRoleChange(null)}>
            취소
          </Button>
          <Button
            onClick={() => {
              if (!roleChange) return;
              if (
                setMembers((current) =>
                  current.map((person) =>
                    person.email === roleChange.member.email
                      ? { ...person, role: roleChange.role }
                      : person,
                  ),
                )
              ) {
                M('권한을 변경했어요.');
                setRoleChange(null);
              } else
                setRoleError('권한을 저장하지 못했어요. 다시 시도해 주세요.');
            }}
          >
            변경
          </Button>
        </div>
      </WorkspaceDialog>
      <WorkspaceDialog
        title="구성원 비활성화"
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
      >
        <p>{removing?.name} 님의 스페이스 참여를 비활성화할까요?</p>
        <p>
          구성원 목록에는 그대로 남고 스페이스 접근이 중지됩니다. 30일 이내에
          다시 활성화할 수 있어요.
        </p>
        <div className="actions">
          <Button variant="outline" onClick={() => setRemoving(null)}>
            취소
          </Button>
          <Button
            onClick={() => {
              if (
                removing &&
                changeMembership(
                  members.filter((m) => m.email !== removing.email),
                  [
                    ...removed.filter((e) => e.member.email !== removing.email),
                    { member: removing, removedAt: Date.now() },
                  ],
                )
              ) {
                setRemoving(null);
                M('비활성화했어요. 목록에서 다시 활성화할 수 있어요.');
              }
            }}
          >
            비활성화
          </Button>
        </div>
      </WorkspaceDialog>
    </Workspace>
  );
}
