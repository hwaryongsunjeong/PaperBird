# ADR-103 BlockNote 프론트 에디터 적용

- 승인 근거는 2026-12-01 팀장의 BlockNote 사용 지시다.
- 기존 ADR-12의 에디터 선택과 섹션 단위 저장을 이어서 적용한다.
- @blocknote/core, @blocknote/react, @blocknote/shadcn 0.57.0을 사용한다. 각 패키지의 package.json 라이선스는 MPL-2.0이다.
- Next.js 클라이언트 동적 로딩과 한국어 메뉴를 사용하고 Tailwind·shadcn 구성에 연결한다.
- 프론트 미리보기 저장소에는 heading과 blocks를 가진 sections 및 기존 소비자를 위한 body 텍스트를 함께 저장한다. 기존 텍스트는 최초 로딩 시 제목과 표를 변환한다. 서비스 API 연결과 서버 문서 계약은 후속 작업이다.
- Confluence 지정 사이트는 REA의 2026-12-01 접근에서 Atlassian 로그인으로 이동했다. Evidence ev_ad3026d1e7e54d635a7d96934052378fc38c66f7261ca9f01642fed63a4ad839. 템플릿·블록 실제 상호작용 분석은 인증 세션 연결 후 진행한다.
- 현재 패널은 색상 문단, 2단 레이아웃은 2열 표로 표현한다. Confluence 분석 후 필요한 전용 블록과 갤러리 동작을 확정한다.
