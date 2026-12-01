import { blockSamples } from './fixtures';
import { Info, CheckSquare, Quote, TriangleAlert } from 'lucide-react';

const tones = [
  '#7455ba',
  '#52525b',
  '#34845a',
  '#c54c57',
  '#85394e',
  '#407daf',
  '#a47d23',
];
export function GalleryCard({
  name,
  template,
  index,
  choose,
}: {
  name: string;
  template: boolean;
  index: number;
  choose: () => void;
}) {
  const tone = template
      ? tones[index % tones.length]
      : ['#3976a3', '#7354a3', '#38885a', '#b96836'][index] || '#52525b',
    Icon = [Info, CheckSquare, Quote, TriangleAlert][index % 4];
  return (
    <button className="pb-workspace-gallery-card-tile card" onClick={choose}>
      <div className="preview" aria-hidden>
        {template ? (
          <div className="sheet">
            <i style={{ background: tone, width: '38%' }} />
            <i />
            <i />
            <i />
            <i />
          </div>
        ) : index === 4 ? (
          <div className="blockLabels">
            {['진행 중', '검토대기', '완료', '반려'].map((label, i) => (
              <span
                key={label}
                style={{
                  background: ['#fff4d9', '#eef1f4', '#e9f6ea', '#f7e5e5'][i],
                }}
              >
                {label}
              </span>
            ))}
          </div>
        ) : index === 5 ? (
          <div className="blockTasks">
            ☑ 점검 공지 초안
            <br />☑ QA 2차 확인
            <br />□ 리뷰어에게 제출
          </div>
        ) : index === 7 ? (
          <table className="miniTable">
            <thead>
              <tr>
                <th>항목</th>
                <th>담당</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>이벤트 오픈</td>
                <td>정하린</td>
                <td>완료</td>
              </tr>
              <tr>
                <td>로딩 개선</td>
                <td>안지호</td>
                <td>검토</td>
              </tr>
            </tbody>
          </table>
        ) : index === 8 ? (
          <div className="miniColumns">
            <i />
            <i />
          </div>
        ) : index === 11 ? (
          <pre className="miniCode">
            {'// 서버 점검 로그'}
            <br />
            status: ok
          </pre>
        ) : (
          <div
            className="snippet"
            style={{ color: tone, background: tone + '12' }}
          >
            <Icon size={16} />
            {blockSamples[index]}
          </div>
        )}
      </div>
      <footer>
        {template && (
          <small
            className="chip"
            style={{ background: tone + '14', color: tone }}
          >
            {template ? name : '문서 블록'}
          </small>
        )}
        <h3>
          {(template &&
            [
              '주간 보고',
              '일간 보고',
              '성과 보고',
              '개선 보고',
              '유저 반응 보고서',
              '라이브 회의록',
              '패치 회고',
              '버그 리포트 정리',
              '내 주간 업무 정리',
            ][index]) ||
            name}
        </h3>
        <small>
          PaperBird · 사용{' '}
          {(template
            ? [48, 212, 9, 14, 52, 21, 6, 11, 7]
            : [24, 12, 6, 9, 31, 44, 15, 38, 17, 8, 6, 4])[index] ?? 0}
          회
        </small>
      </footer>
    </button>
  );
}
