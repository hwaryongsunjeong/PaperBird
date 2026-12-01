'use client';
import Link from 'next/link';
import { useRef, useState, useEffect } from 'react';
import { Workspace, Field } from './UI';
const weeks = [4, 3, 2, 1];
const scores = [82, 86, 79, 74];
const counts = [312, 284, 267, 240];
const aspects = ['콘텐츠', '그래픽', '최적화', '버그'];
export function Reports({
  base,
  space,
  id,
  params,
}: {
  base: string;
  space: string;
  id?: string;
  params: Record<string, string>;
}) {
  const list = base + '/reports',
    compare = id === 'compare',
    week = Math.max(1, Math.min(4, Number(id?.replace('week', '')) || 4)),
    pos = 4 - week;
  const [picked, setPicked] = useState<number[]>([]),
    [a, A] = useState(weeks.includes(Number(params.a)) ? Number(params.a) : 4),
    [b, B] = useState(weeks.includes(Number(params.b)) ? Number(params.b) : 3),
    [include, setInclude] = useState([
      '주요 지표',
      '주간 추이',
      '속성별 반응',
      '대표 리뷰',
    ]),
    [orientation, setOrientation] = useState('세로');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (params.export === '1' && !dialog.current?.open)
      dialog.current?.showModal();
  }, [params.export]);
  const weekSelect = (value: number, change: (n: number) => void) => (
    <select value={value} onChange={(e) => change(Number(e.target.value))}>
      {weeks.map((w) => (
        <option key={w} value={w}>
          11월 {w}주
        </option>
      ))}
    </select>
  );
  return (
    <Workspace
      space={space}
      title={
        compare
          ? '주차 비교'
          : id
            ? '11월 ' + week + '주 유저 반응 보고서'
            : '전달받은 보고서'
      }
    >
      {!id ? (
        <>
          <div className="actions">
            <Link
              aria-disabled={picked.length !== 2}
              className="button"
              href={
                picked.length === 2
                  ? list + '/compare?a=' + picked[0] + '&b=' + picked[1]
                  : '#'
              }
              onClick={(e) => {
                if (picked.length !== 2) e.preventDefault();
              }}
            >
              선택한 주차 비교 ({picked.length}/2)
            </Link>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {['선택', '보고서', '스페이스', '생성일', '상태'].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((w) => (
                  <tr key={w}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={w + '주 선택'}
                        checked={picked.includes(w)}
                        disabled={picked.length === 2 && !picked.includes(w)}
                        onChange={(e) =>
                          setPicked(
                            e.target.checked
                              ? [...picked, w]
                              : picked.filter((n) => n !== w),
                          )
                        }
                      />
                    </td>
                    <td>
                      <Link href={list + '/week' + w}>
                        테트리스RPG 유저 반응 · 11월 {w}주
                      </Link>
                    </td>
                    <td>테트리스RPG</td>
                    <td>11/{w * 7 - 1}</td>
                    <td>{w === 4 ? '새 보고서' : '전달 완료'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : compare ? (
        <>
          <div className="toolbar">
            <Field name="기준 주차">{weekSelect(a, A)}</Field>
            <Field name="비교 주차">{weekSelect(b, B)}</Field>
          </div>
          {a === b ? (
            <p>서로 다른 두 주를 선택해 주세요.</p>
          ) : (
            <section className="panel">
              <h2>핵심 지표 비교</h2>
              <table>
                <thead>
                  <tr>
                    <th>지표</th>
                    <th>{a}주</th>
                    <th>{b}주</th>
                    <th>차이</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['추천 비율', scores[4 - a], scores[4 - b], '%'],
                    ['리뷰 수', counts[4 - a], counts[4 - b], '건'],
                  ].map(([n, x, y, u]) => (
                    <tr key={n}>
                      <th>{n}</th>
                      <td>
                        {x}
                        {u}
                      </td>
                      <td>
                        {y}
                        {u}
                      </td>
                      <td>
                        {Number(x) - Number(y)}
                        {u === '%' ? '%p' : u}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <Link href={list}>보고서 목록</Link>
        </>
      ) : (
        <>
          <div className="actions">
            <Link
              className="button"
              href={list + '/compare?a=' + week + '&b=' + (week === 4 ? 3 : 4)}
            >
              주차 비교
            </Link>
            <button onClick={() => dialog.current?.showModal()}>
              PDF 내보내기
            </button>
          </div>
          <div className="grid" data-print="주요 지표">
            {[
              ['추천 비율', scores[pos] + '%'],
              ['리뷰 수', counts[pos] + '건'],
              ['지난주 대비', scores[pos] - (scores[pos + 1] ?? 72) + '%p'],
            ].map(([n, v]) => (
              <article className="panel" key={n}>
                <small>{n}</small>
                <h2>{v}</h2>
              </article>
            ))}
          </div>
          <div className="grid" style={{ marginTop: 20 }}>
            <section className="panel" data-print="주간 추이">
              <h2>최근 8주 추이</h2>
              <div
                style={{
                  height: 170,
                  display: 'flex',
                  alignItems: 'end',
                  gap: 8,
                }}
              >
                {[58, 65, 61, 73, 74, 79, 86, 82].map((n, i) => (
                  <div
                    key={i}
                    title={n + '%'}
                    style={{
                      flex: 1,
                      height: n + '%',
                      background: 'var(--pb-positive)',
                      textAlign: 'center',
                      color: 'white',
                    }}
                  >
                    {n}
                  </div>
                ))}
              </div>
            </section>
            <section className="panel" data-print="속성별 반응">
              <h2>속성별 감성</h2>
              {aspects.map((x, i) => (
                <p key={x}>
                  {x} · 긍정 {[78, 71, 38, 31][i]}%
                  <span
                    className="bar"
                    style={{ width: [78, 71, 38, 31][i] + '%' }}
                  />
                </p>
              ))}
            </section>
          </div>
          <div className="grid" data-print="대표 리뷰">
            <section className="panel">
              <h2>대표 리뷰</h2>
              <p>“업데이트 이후 콘텐츠가 풍부해졌어요.”</p>
            </section>
            <section className="panel">
              <h2>급상승 부정 속성</h2>
              <p>최적화 · 로딩 시간 관련 언급 증가</p>
            </section>
          </div>
          <dialog ref={dialog}>
            <h2>PDF로 내보내기</h2>
            {['주요 지표', '주간 추이', '속성별 반응', '대표 리뷰'].map((x) => (
              <p key={x}>
                <label>
                  <input
                    type="checkbox"
                    checked={include.includes(x)}
                    onChange={(e) =>
                      setInclude(
                        e.target.checked
                          ? [...include, x]
                          : include.filter((n) => n !== x),
                      )
                    }
                  />
                  {x}
                </label>
              </p>
            ))}
            <Field name="용지 방향">
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
              >
                <option>세로</option>
                <option>가로</option>
              </select>
            </Field>
            <div className="actions">
              <button onClick={() => dialog.current?.close()}>취소</button>
              <button
                disabled={!include.length}
                onClick={() => {
                  dialog.current?.close();
                  window.print();
                }}
              >
                내보내기
              </button>
            </div>
          </dialog>
          <style>
            {'@media print{@page{size:A4 ' +
              (orientation === '가로' ? 'landscape' : 'portrait') +
              '}' +
              ['주요 지표', '주간 추이', '속성별 반응', '대표 리뷰']
                .filter((x) => !include.includes(x))
                .map((x) => '[data-print="' + x + '"]{display:none!important}')
                .join('') +
              '}'}
          </style>
        </>
      )}
    </Workspace>
  );
}
