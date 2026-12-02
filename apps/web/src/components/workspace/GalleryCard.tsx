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
  const tone = tones[index % tones.length],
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
    </button>
  );
}
