import { blockSamples, templateCatalog } from './fixtures';
import {
  Info,
  FileText,
  CircleCheck,
  Quote,
  TriangleAlert,
  Star,
  Check,
  ChevronRight,
} from 'lucide-react';

const tones = [
  '#6e44e0',
  '#3f3f46',
  '#1f8a45',
  '#d63a3f',
  '#7a1f2e',
  '#2b6cb0',
  '#9a6700',
  '#d63a3f',
  '#6e44e0',
];
export function GalleryCard({
  name,
  template,
  index,
  choose,
  selected = false,
  starred = false,
  toggleStar,
}: {
  name: string;
  template: boolean;
  index: number;
  choose: () => void;
  selected?: boolean;
  starred?: boolean;
  toggleStar?: () => void;
}) {
  const item = templateCatalog.find((item) => item.name === name);
  const tone = template
      ? tones[index % tones.length]
      : ['#3976a3', '#7354a3', '#38885a', '#b96836'][index] || '#52525b',
    Icon = [Info, FileText, CircleCheck, TriangleAlert][index % 4];
  return (
    <div className="galleryCardWrap">
      <button
        className="pb-workspace-gallery-card-tile card"
        onClick={choose}
        aria-pressed={selected}
      >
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
              {['점검 공지 초안', 'QA 2차 확인', '리뷰어에게 제출'].map(
                (name, i) => (
                  <div key={name}>
                    <span className={i === 0 ? 'checked' : ''}>
                      {i === 0 && <Check size={12} />}
                    </span>
                    <span
                      className={
                        i === 0 ? 'line-through text-muted-foreground' : ''
                      }
                    >
                      {name}
                    </span>
                  </div>
                ),
              )}
            </div>
          ) : index === 6 ? (
            <div className="miniDecision">
              <span>결정</span>시즌 패스 가격은 현행 유지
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
              {[0, 1].map((n) => (
                <div key={n}>
                  <i />
                  <i />
                  <i />
                </div>
              ))}
            </div>
          ) : index === 9 ? (
            <div className="miniToggle">
              <ChevronRight size={14} />
              상세 로그 보기
            </div>
          ) : index === 10 ? (
            <div className="miniQuote">
              <Quote size={14} />
              {blockSamples[index]}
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
              style={{
                color:
                  ['#2b5378', '#6e44e0', '#1f8a45', '#b45317'][index] ?? tone,
                background:
                  ['#eaf3fb', '#f1ecfe', '#e8f7ec', '#fdf1ea'][index] ??
                  tone + '12',
              }}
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
              {item?.id === 'bug-report' ? '개선 보고' : (item?.kind ?? name)}
            </small>
          )}
          <h3>{name}</h3>
          <small>
            {template
              ? (['김도윤', '정하린', '안지호', '이승열'][index - 5] ??
                'PaperBird')
              : 'PaperBird'}{' '}
            · 사용{' '}
            {template
              ? (item?.uses ?? 0)
              : ([24, 12, 6, 9, 31, 44, 15, 38, 17, 8, 6, 4][index] ?? 0)}
            회
          </small>
        </footer>
      </button>
      {toggleStar && (
        <button
          type="button"
          className={'galleryStar ' + (starred ? 'isStarred' : '')}
          aria-label={name + ' 별표'}
          aria-pressed={starred}
          onClick={toggleStar}
        >
          <Star size={15} fill={starred ? 'currentColor' : 'none'} />
        </button>
      )}
    </div>
  );
}
