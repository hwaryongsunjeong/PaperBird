'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  accountSchema,
  roleLabels,
  teamSchema,
  inviteSchema,
  accountStatusLabels,
  type Account,
} from '@paperbird/schemas';
import { Protected } from './Session';
import { request } from './client';
import { Button } from './UI';
import { FormError } from './AccountForms';
import * as css from './accounts.css';
export default function Administration() {
  return (
    <Protected>
      {(u) =>
        u.role === 'admin' ? (
          <Admin />
        ) : (
          <p role="alert">관리자 권한이 필요합니다.</p>
        )
      }
    </Protected>
  );
}
export function DeactivateButton({
  user,
  users,
  run,
}: {
  user: Account;
  users: Account[];
  run: () => void;
}) {
  const last =
    user.role === 'admin' &&
    user.status === 'active' &&
    users.filter((u) => u.role === 'admin' && u.status === 'active').length ===
      1;
  return (
    <>
      <Button disabled={last || user.status === 'inactive'} onClick={run}>
        비활성화
      </Button>
      {last && <small>마지막 관리자는 비활성화할 수 없습니다.</small>}
    </>
  );
}
function Admin() {
  const qc = useQueryClient();
  const [error, setError] = useState(''),
    [link, setLink] = useState(''),
    [notice, setNotice] = useState('');
  const users = useQuery({
    queryKey: ['users'],
    queryFn: () => request('/users', accountSchema.array()),
  });
  const teams = useQuery({
    queryKey: ['teams'],
    queryFn: () => request('/teams', teamSchema.array()),
  });
  async function act(work: () => Promise<unknown>) {
    setError('');
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : '다시 시도하세요.');
    }
  }
  function submit(e: FormEvent<HTMLFormElement>, kind: 'invite' | 'team') {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    void act(async () => {
      if (kind === 'invite') {
        setLink('');
        const result = await request('/invites', inviteSchema, 'POST', body);
        setLink(result.invite_url ?? '');
        setNotice('초대를 만들었습니다.');
      } else {
        await request('/teams', teamSchema, 'POST', body);
        await qc.invalidateQueries({ queryKey: ['teams'] });
      }
      form.reset();
    });
  }
  return (
    <main className={css.admin}>
      <Link href="/app/home">PaperBird · 워크스페이스로 돌아가기</Link>
      <h1>워크스페이스 관리</h1>
      <FormError
        message={error || users.error?.message || teams.error?.message || ''}
      />
      <section>
        <h2>팀</h2>
        <ul>
          {teams.data?.map((t) => (
            <li key={t.id}>{t.name}</li>
          ))}
        </ul>
        <form className={css.form} onSubmit={(e) => submit(e, 'team')}>
          <label>
            팀 이름
            <input name="name" required />
          </label>
          <Button type="submit">팀 만들기</Button>
        </form>
      </section>
      <section>
        <h2>직원 초대</h2>
        <form className={css.form} onSubmit={(e) => submit(e, 'invite')}>
          <label>
            이메일
            <input type="email" name="email" required />
          </label>
          <label>
            팀
            <select name="team_id" required>
              {teams.data?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            역할
            <select name="role">
              {(['member', 'lead', 'executive'] as const).map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="primary"
            type="submit"
            disabled={!teams.data?.length}
          >
            초대 만들기
          </Button>
        </form>
        <p role="status">{notice}</p>
        {link && (
          <div>
            <input aria-label="초대 링크" value={link} readOnly />
            <Button
              onClick={() =>
                void act(async () => {
                  await navigator.clipboard.writeText(link);
                  setNotice('초대 링크를 복사했습니다.');
                })
              }
            >
              링크 복사
            </Button>
          </div>
        )}
      </section>
      <section>
        <h2>사용자 목록</h2>
        <table>
          <thead>
            <tr>
              {['이름', '이메일', '팀', '역할', '상태', '계정 관리'].map(
                (t) => (
                  <th key={t}>{t}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {users.data?.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  {teams.data?.find((t) => t.id === u.team_id)?.name ?? '—'}
                </td>
                <td>{roleLabels[u.role]}</td>
                <td>{accountStatusLabels[u.status]}</td>
                <td>
                  <DeactivateButton
                    user={u}
                    users={users.data}
                    run={() =>
                      void act(async () => {
                        await request(
                          '/users/' + u.id + '/deactivate',
                          accountSchema,
                          'POST',
                        );
                        await qc.invalidateQueries({ queryKey: ['users'] });
                      })
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
