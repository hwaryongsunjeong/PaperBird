import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Landing } from './Landing';
import { workspaceRoute, workspacePath, type View } from '@/components/routes';
describe('공개 메인과 앱 주소', () => {
  it('두 시작 링크는 로그인으로 이동하고 다섯 기능을 소개한다', () => {
    const html = renderToStaticMarkup(<Landing />);
    expect(html.match(/href="\/login"/g)).toHaveLength(2);
    for (const name of [
      '템플릿 문서',
      '칸반 검토',
      'AI 문서 검색',
      '게임 리뷰 분석',
      '보고서 자동 작성',
    ])
      expect(html).toContain(name);
  });
  it('세션이 있는 방문자의 시작 링크는 앱 홈을 가리킨다', () => {
    const html = renderToStaticMarkup(<Landing signedIn />);
    expect(html.match(/href="\/app\/home"/g)).toHaveLength(2);
    expect(html).toContain('워크스페이스로 이동');
  });
  it('새로 열 때 선택한 문서·스페이스·화면을 복원한다', () => {
    for (const view of [
      'doc',
      'space',
      'gallery',
      'kanban',
      'home',
      'recent',
      'mine',
    ] as View[]) {
      const path = workspacePath(view, 'qa space', 'report/1');
      const route = workspaceRoute(
        path.split('/').slice(2).map(decodeURIComponent),
      );
      expect(route?.view).toBe(view);
      if (view === 'doc') expect(route?.id).toBe('report/1');
      else expect(route?.space).toBe('qa space');
    }
    expect(workspaceRoute(['documents'])).toBeNull();
    expect(workspaceRoute(['spaces', 'qa', 'unknown'])).toBeNull();
  });
});
