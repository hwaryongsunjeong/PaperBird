'use client';
import { WorkspaceDialog } from './WorkspaceDialog';
import { Button } from '../ui/button';
import { UserAvatar } from '../UserAvatar';
import { useState } from 'react';
import { Workspace, Tabs, Field } from './UI';
import { useStored } from './useStored';
import { sampleName, sampleIds } from '../home/sample';
import { save } from './fixtures';
export function Members({
  base,
  space,
  invite = false,
}: {
  base: string;
  space: string;
  invite?: boolean;
}) {
  const [members, setMembers] = useStored(
      base + '/members',
      [
        '이승열',
        '라온 관리자',
        '김도윤',
        '정하린',
        '박지우',
        '안지호',
        '이세준',
        '정유나',
        '김민재',
      ].map((name, i) => ({
        name,
        email:
          [
            'seungyeol',
            'admin',
            'doyun',
            'harin',
            'jiwoo',
            'jiho',
            'sejun',
            'yuna',
            'minjae',
          ][i] + '@raongames.io',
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
      })),
    ),
    [roleFilter, setRoleFilter] = useState('전체'),
    [q, Q] = useState(''),
    [msg, M] = useState('');
  const [inviteSpaces, setInviteSpaces] = useState([space]);
  const [dialogOpen, setDialogOpen] = useState(Boolean(invite));
  return (
    <Workspace title="구성원" space={space}>
      <p className="muted">{sampleName(space)} 스페이스에 있는 사람들이에요</p>
      <div className="toolbar">
        <input
          aria-label="구성원 검색"
          placeholder="이름 또는 이메일 검색"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <Button onClick={() => setDialogOpen(true)}>초대하기</Button>
      </div>
      <Tabs
        items={['전체', '임원', '관리자', '팀장', '직원']}
        value={roleFilter}
        onChange={setRoleFilter}
      />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>이름</th>

              <th>역할</th>
              <th>직무</th>
              <th>상태</th>
              <th>최근 활동</th>
              <th>작성 문서</th>
            </tr>
          </thead>
          <tbody>
            {members
              .filter(
                (m) =>
                  (m.name + m.email).includes(q) &&
                  (roleFilter === '전체' || m.role === roleFilter),
              )
              .map((m) => (
                <tr key={m.email}>
                  <td>
                    <div className="person">
                      <UserAvatar name={m.name} />
                      <span>
                        <b>{m.name}</b>
                        <small>{m.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    {['관리자', '임원'].includes(m.role) ? (
                      m.role
                    ) : (
                      <select
                        aria-label={m.name + ' 역할'}
                        value={m.role}
                        onChange={(e) => {
                          const next = members.map((p) =>
                            p.email === m.email
                              ? { ...p, role: e.target.value }
                              : p,
                          );
                          setMembers(next);
                        }}
                      >
                        <option>팀장</option>
                        <option>직원</option>
                      </select>
                    )}
                  </td>
                  <td>
                    {
                      [
                        '대표 · PD',
                        '계정 · 권한 관리',
                        '클라이언트 개발 리드',
                        '라이브 운영 리드',
                        '아트 리드',
                        '클라이언트 개발',
                        'QA',
                        '커뮤니티 매니저',
                        '서버 개발',
                      ][members.indexOf(m)]
                    }
                  </td>
                  <td>
                    ● {members.indexOf(m) % 3 === 1 ? '오프라인' : '활동 중'}
                  </td>
                  <td>{members.indexOf(m) + 1}시간 전</td>
                  <td>
                    {[41, 0, 27, 33, 19, 18, 52, 24, 15][members.indexOf(m)]}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p role="status">{msg}</p>
      <WorkspaceDialog
        title="구성원 초대"
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            if (
              !save(base + '/invite', {
                spaceIds: inviteSpaces,
                email: d.get('emails'),
                role: d.get('role'),
                message: d.get('message'),
              })
            )
              return;
            M('초대 미리보기를 만들었어요.');
            setDialogOpen(false);
          }}
        >
          <Field name="이메일">
            <input type="email" multiple required name="emails" />
          </Field>
          <Field name="역할">
            <select name="role">
              <option>직원</option>
              <option>팀장</option>
            </select>
          </Field>
          <fieldset>
            <legend>스페이스</legend>
            {(sampleIds.includes(space) ? sampleIds : [space]).map((id) => (
              <label key={id} style={{ display: 'block', padding: 8 }}>
                <input
                  type="checkbox"
                  checked={inviteSpaces.includes(id)}
                  onChange={(e) =>
                    setInviteSpaces(
                      e.target.checked
                        ? [...inviteSpaces, id]
                        : inviteSpaces.filter((v) => v !== id),
                    )
                  }
                />{' '}
                {sampleName(id)}
              </label>
            ))}
          </fieldset>
          <Field name="메시지">
            <textarea name="message" />
          </Field>
          <p>초대 링크는 7일간 유효해요.</p>
          <div className="actions">
            <Button
              variant="outline"
              type="button"
              onClick={() => setDialogOpen(false)}
            >
              취소
            </Button>
            <Button disabled={!inviteSpaces.length}>초대하기</Button>
          </div>
        </form>
      </WorkspaceDialog>
    </Workspace>
  );
}
