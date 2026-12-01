# PaperBird 웹

`pnpm --filter @paperbird/web dev`로 시작한 뒤 `/login`을 연다. Next.js와 Emotion으로 로그인 화면을 표시한다. 폼은 입력을 검증하고 성공 시 홈 경로로 이동한다. 인증 서비스 연결은 후속 작업이다.

상태 미리보기는 `/login/preview/invalid`, `/login/preview/loading`, `/login/preview/server`에서 확인한다.

## 화면별 원본 이미지

핸드오프 PNG와 대조해 WebP로 저장했다. 파일은 `public/images/`에 있다.

| 이미지                          | 핸드오프 화면                                                       |
| ------------------------------- | ------------------------------------------------------------------- |
| templates-banner.webp           | 02 템플릿 상단 배너                                                 |
| pricing.webp                    | 25 요금제 히어로                                                    |
| signup.webp                     | 08 가입, 09 이메일 인증, 10 회사 만들기, 11 첫 스페이스의 왼쪽 패널 |
| login.webp                      | 07 로그인, 12 비밀번호 찾기·재설정, 13 초대 수락·만료의 왼쪽 패널   |
| not-found.webp                  | 24 오류 화면 중앙                                                   |
| bird-emblem.webp, wax-seal.webp | 브랜드 원본. 적용 위치 확인 대기                                    |
