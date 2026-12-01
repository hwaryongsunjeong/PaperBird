'use client';
import { useStored } from './useStored';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Workspace, Field, Tabs } from './UI';

export function Account({ space }: { space?: string }) {
  const profile = !space,
    key = profile ? 'profile' : space + '/settings',
    tabs = profile
      ? ['프로필', '보안', '알림']
      : ['일반', '유저 반응 보고서', '위험 구역'];
  const [saved, persist] = useStored(key, {
    name: profile ? '이승열' : '테트리스RPG',
    game: '테트리스RPG',
    notices: [true, true, true],
  });
  const [tab, T] = useState(tabs[0]),
    [editedName, N] = useState<string | null>(null),
    [editedGame, G] = useState<string | null>(null),
    [editedNotices, S] = useState<boolean[] | null>(null),
    [confirm, C] = useState(''),
    [msg, M] = useState('');
  const name = editedName ?? saved.name,
    game = editedGame ?? saved.game,
    notices = editedNotices ?? saved.notices;
  const modal = useRef<HTMLDialogElement>(null),
    router = useRouter();
  return (
    <Workspace space={space} title={profile ? '마이페이지' : '스페이스 설정'}>
      <Tabs
        items={tabs}
        value={tab}
        onChange={(s) => {
          T(s);
          M('');
        }}
      />
      <section className="panel" style={{ maxWidth: 820 }}>
        <h2>{tab}</h2>
        {tab === '위험 구역' ? (
          <>
            <p>스페이스 삭제</p>
            <button onClick={() => modal.current?.showModal()}>삭제</button>
          </>
        ) : (
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              if (tab === '보안') {
                const d = new FormData(e.currentTarget);
                if (d.get('password') !== d.get('confirmation')) {
                  M('새 비밀번호가 일치하지 않아요.');
                  return;
                }
                e.currentTarget.reset();
                M('비밀번호 변경 입력을 확인했어요.');
                return;
              }
              persist({ name, game, notices });
              M('저장했어요.');
            }}
          >
            {tab === '프로필' || tab === '일반' ? (
              <>
                <Field name={profile ? '이름' : '스페이스 이름'}>
                  <input
                    required
                    value={name}
                    onChange={(e) => N(e.target.value)}
                  />
                </Field>
                {profile ? (
                  <p>소속 · 라온게임즈</p>
                ) : (
                  <Field name="게임">
                    <input value={game} onChange={(e) => G(e.target.value)} />
                  </Field>
                )}
              </>
            ) : tab === '보안' ? (
              <>
                {['현재 비밀번호', '새 비밀번호', '새 비밀번호 확인'].map(
                  (l, i) => (
                    <Field key={l} name={l}>
                      <input
                        type="password"
                        required
                        minLength={i ? 8 : 1}
                        autoComplete={i ? 'new-password' : 'current-password'}
                        name={['current', 'password', 'confirmation'][i]}
                      />
                    </Field>
                  ),
                )}
              </>
            ) : (
              <>
                {!profile && <p>매주 금요일 18:00 자동 생성</p>}
                {(profile
                  ? ['문서 상태 변경', '보고서 도착', '코멘트']
                  : ['보고서 자동 생성', '팀장에게 전달', '신규 구성원 열람']
                ).map((s, i) => (
                  <p key={s}>
                    <label>
                      <input
                        type="checkbox"
                        role="switch"
                        checked={notices[i]}
                        onChange={(e) =>
                          S(
                            notices.map((v, j) =>
                              j === i ? e.target.checked : v,
                            ),
                          )
                        }
                      />
                      {s}
                    </label>
                  </p>
                ))}
              </>
            )}
            <button className="primary" type="submit">
              저장
            </button>
          </form>
        )}
        <p role="status">{msg}</p>
      </section>
      <dialog ref={modal}>
        <h2>스페이스 삭제</h2>
        <Field name={'확인하려면 ' + name + ' 입력'}>
          <input value={confirm} onChange={(e) => C(e.target.value)} />
        </Field>
        <div className="actions">
          <button onClick={() => modal.current?.close()}>취소</button>
          <button
            disabled={!name || confirm !== name}
            onClick={() => {
              sessionStorage.removeItem('pb-ui-' + key);
              modal.current?.close();
              router.push('/');
            }}
          >
            삭제
          </button>
        </div>
      </dialog>
    </Workspace>
  );
}
