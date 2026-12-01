'use client';
import { useStored } from './useStored';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Workspace, Tabs, Field } from './UI';
import { people, save, templates, defaultBody } from './fixtures';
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
      people.map((name, i) => ({
        name,
        email:
          ['seungyeol', 'harin', 'jihun', 'yujin', 'seojun'][i] +
          '@raongames.io',
        role: ['관리자', '팀장', '직원', '직원', '직원'][i],
      })),
    ),
    [q, Q] = useState(''),
    [msg, M] = useState('');
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (invite && !modal.current?.open) modal.current?.showModal();
  }, [invite]);
  return (
    <Workspace title="구성원" space={space}>
      <div className="toolbar">
        <input
          aria-label="구성원 검색"
          placeholder="이름 또는 이메일 검색"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <button className="primary" onClick={() => modal.current?.showModal()}>
          초대하기
        </button>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>이름</th>
              <th>이메일</th>
              <th>역할</th>
            </tr>
          </thead>
          <tbody>
            {members
              .filter((m) => (m.name + m.email).includes(q))
              .map((m) => (
                <tr key={m.email}>
                  <td>{m.name}</td>
                  <td>{m.email}</td>
                  <td>
                    {m.role === '관리자' ? (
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
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p role="status">{msg}</p>
      <dialog ref={modal}>
        <h2>구성원 초대</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            save(base + '/invite', {
              email: d.get('emails'),
              role: d.get('role'),
              message: d.get('message'),
            });
            M('초대 미리보기를 만들었어요.');
            modal.current?.close();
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
          <Field name="메시지">
            <textarea name="message" />
          </Field>
          <p>초대 링크는 7일간 유효해요.</p>
          <div className="actions">
            <button type="button" onClick={() => modal.current?.close()}>
              취소
            </button>
            <button className="primary">초대하기</button>
          </div>
        </form>
      </dialog>
    </Workspace>
  );
}
export function Omok({ base, space }: { base: string; space: string }) {
  const [text, T] = useState(''),
    [messages, M] = useState<string[]>([]),
    [busy, B] = useState(false),
    [choice, C] = useState('주간 보고');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function send(s: string) {
    if (!s.trim() || busy) return;
    M((v) => [...v, s.trim()]);
    T('');
    B(true);
    timer.current = setTimeout(() => B(false), 450);
  }
  return (
    <Workspace title="오목이" space={space}>
      <div className="split">
        <section className="panel">
          <h2>추천 템플릿</h2>
          {messages.length > 0 && !busy ? (
            <>
              <Tabs items={templates.slice(0, 3)} value={choice} onChange={C} />
              <article className="paper">
                <span className="chip">미리보기</span>
                <h2>{choice}</h2>
                <p>{messages.at(-1)}</p>
                <p>{defaultBody}</p>
              </article>
              <Link
                className="button primary"
                href={
                  base + '/docs/new/edit?template=' + encodeURIComponent(choice)
                }
              >
                이 문서로 시작
              </Link>
            </>
          ) : (
            <p role="status">
              {busy
                ? '템플릿을 찾는 중…'
                : '오목이에게 어떤 글이 필요한지 알려 주세요.'}
            </p>
          )}
        </section>
        <aside className="panel">
          <h2>오목이와 대화</h2>
          {messages.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
          {messages.length > 0 && !busy && (
            <p>말씀하신 내용으로 시작할 템플릿을 골라 봤어요.</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <Field name="메시지">
              <textarea
                placeholder="어떤 내용의 문서를 쓸지 생각나는 대로 마음껏 적어 주세요"
                value={text}
                onChange={(e) => T(e.target.value)}
              />
            </Field>
            <div className="toolbar">
              <button
                type="button"
                disabled={busy}
                onClick={() => send('주간 보고 쓰기')}
              >
                주간 보고 쓰기
              </button>
              <button className="primary" disabled={busy || !text.trim()}>
                전송
              </button>
            </div>
          </form>
        </aside>
      </div>
    </Workspace>
  );
}
export function Board({ space, base }: { space: string; base: string }) {
  return (
    <Workspace title="보드" space={space}>
      <div className="actions">
        <Link className="button primary" href={base + '/docs/new/edit'}>
          문서 작성
        </Link>
      </div>
      <div className="grid">
        {['작성한 문서', '검토대기', '확정', '반려'].map((s, i) => (
          <section
            key={s}
            className="panel"
            style={{ background: 'var(--pb-surface-muted)' }}
          >
            <h2>{s}</h2>
            <Link
              className="card"
              href={base + '/docs/' + (i + 1) + (i === 0 ? '/edit' : '')}
            >
              <span className="chip">{templates[i]}</span>
              <b>
                {
                  [
                    '11월 4주차 주간 보고',
                    '블록 이벤트 밸런스 개선안',
                    '겨울 업데이트 성과 보고',
                    '로딩 시간 최적화 개선 보고',
                  ][i]
                }
              </b>
              <small>{people[i]}</small>
            </Link>
          </section>
        ))}
      </div>
    </Workspace>
  );
}
