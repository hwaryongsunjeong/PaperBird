import styled from '@emotion/styled';
import { Info, CheckSquare, Quote, TriangleAlert } from 'lucide-react';
const Tile = styled.button`
  && {
    padding: 0;
    gap: 0;
    overflow: hidden;
    border-radius: 18px;
  }
  .preview {
    height: 136px;
    background: #f5f5f7;
    display: grid;
    place-items: end center;
    overflow: hidden;
    padding: 22px 14px 0;
  }
  .sheet {
    width: 86%;
    height: 100%;
    padding: 14px;
    background: white;
    border-radius: 8px 8px 0 0;
    box-shadow: 0 0 12px #18181b0d;
  }
  .sheet i {
    display: block;
    height: 5px;
    margin-bottom: 6px;
    border-radius: 4px;
    background: #e4e4e7;
  }
  .sheet i:nth-child(2) {
    background: #52525b;
    width: 88%;
  }
  .sheet i:last-child {
    width: 66%;
  }
  .snippet {
    align-self: center;
    width: 100%;
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 12px;
    border-radius: 6px;
    font-size: 12px;
  }
  footer {
    padding: 14px 16px;
    display: grid;
    justify-items: start;
    gap: 6px;
  }
`;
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
  const tone = tones[index % tones.length],
    Icon = [Info, CheckSquare, Quote, TriangleAlert][index % 4];
  return (
    <Tile className="card" onClick={choose}>
      <div className="preview" aria-hidden>
        {template ? (
          <div className="sheet">
            <i style={{ background: tone, width: '38%' }} />
            <i />
            <i />
            <i />
            <i />
          </div>
        ) : (
          <div
            className="snippet"
            style={{ color: tone, background: tone + '12' }}
          >
            <Icon size={16} />
            {name}
          </div>
        )}
      </div>
      <footer>
        <small
          className="chip"
          style={{ background: tone + '14', color: tone }}
        >
          {template ? name : '문서 블록'}
        </small>
        <h3>{name}</h3>
        <small>PaperBird · 사용 {Math.max(1, 44 - index * 7)}회</small>
      </footer>
    </Tile>
  );
}
