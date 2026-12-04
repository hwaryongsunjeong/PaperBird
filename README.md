<div align="center">
  <a href="https://github.com/hwaryongsunjeong/PaperBird">
    <img src="docs/images/logo.png" alt="PaperBird Logo" width="96">
  </a>

  <h3 align="center">PaperBird</h3>
  <p align="center"><em>AI REPORT PLATFORM</em></p>

  <p align="center">
    종이 한 장을 접어 날려 보내듯, 보고서를 쓰고 · 검토하고 · 전달한다.
    <br />
    보고 체계가 부족한 중소기업 게임사를 위한 <strong>AI 보고서 작성 · 관리 · 유저 반응 분석 플랫폼</strong>
    <br /><br />
    <a href="docs/SPEC.md">기술 스펙</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/hwaryongsunjeong/PaperBird/issues">버그 신고</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/hwaryongsunjeong/PaperBird/issues">기능 요청</a>
  </p>
</div>

---

## 목차

<details>
  <summary>펼치기</summary>
  <ol>
    <li><a href="#프로젝트-소개">프로젝트 소개</a></li>
    <li><a href="#핵심-기능">핵심 기능</a></li>
    <li><a href="#기술-스택">기술 스택</a></li>
    <li><a href="#저장소-구조">저장소 구조</a></li>
    <li><a href="#아키텍처">아키텍처</a></li>
    <li><a href="#시작하기">시작하기</a></li>
    <li><a href="#개발-가이드">개발 가이드</a></li>
    <li><a href="#로드맵">로드맵</a></li>
    <li><a href="#기여하기">기여하기</a></li>
    <li><a href="#팀">팀</a></li>
  </ol>
</details>

---

## 프로젝트 소개

**PaperBird**는 보고서 작성·검수·공유 체계가 미비한 중소 게임사를 위해 만든 AI 협업 플랫폼입니다.  
Confluence형 문서 템플릿과 지라형 보고 현황 관리를 하나로 묶고, AI가 작성·검색·여론 분석을 거들어 보고 체계를 표준화합니다.

[![대시보드 스크린샷][screenshot-dashboard]](#)

**왜 PaperBird인가?**

<table>
  <tr>
    <td><strong>문제</strong></td>
    <td><strong>해결</strong></td>
  </tr>
  <tr>
    <td>보고서 작성·검토·전달을 표준화·자동화할 도구가 없다</td>
    <td>문서 템플릿 + 칸반 워크플로우</td>
  </tr>
  <tr>
    <td>업데이트·패치 이후 유저 여론을 수치화할 수단이 없다</td>
    <td>ABSA 유저 반응 모니터링</td>
  </tr>
  <tr>
    <td>누가 언제 무엇을 승인했는지 이력이 남지 않는다</td>
    <td>감사 이력 (POL-09) 자동 기록</td>
  </tr>
</table>

**차별점**

- **권한 연동 RAG** — 사용자의 문서 조회 권한을 `reader_ids` 필터와 DB 재검증 2단계로 적용해, 권한 없는 문서는 검색 결과에서 완전히 제외합니다. 단순 검색 챗봇과 달리 엔터프라이즈 수준의 접근 통제를 RAG 파이프라인 안에서 처리합니다.
- **NeMo Guardrails** — LLM 출력 단계에 NVIDIA NeMo Guardrails를 적용해 허용되지 않은 수치·결론이 답변에 포함되지 않도록 차단합니다.
- **ABSA 풀 파이프라인** — Steam 링크 하나로 리뷰 수집 → 속성별 감성 분석 → 대시보드 → 매주 금요일 보고서 자동 생성 및 칸반 등록까지 사람 개입 없이 처리합니다.
- **3트랙 합반 거버넌스** — 풀스택·인프라·보안이 단일 레포를 `BOUNDARIES.md`로 충돌 없이 공유하며, Claude Code 하네스와 슬래시 스킬로 AI 에이전트 기반 개발 워크플로우를 운영합니다.

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 핵심 기능

기능은 개발 순서대로 출시되며, 뒤 기능은 앞 기능의 데이터 모델 위에 올라갑니다.

<!-- 기능별 스크린샷: 완성 후 docs/images/ 에 추가 -->

### 기능 1 · 문서 템플릿

[![문서 템플릿 스크린샷][screenshot-template]](#)

Confluence 수준의 블록 에디터로 보고서를 작성합니다. 슬래시(`/`) 명령으로 제목·본문·표·체크리스트·이미지 블록을 삽입하며, 워크스페이스 단위로 템플릿을 공유합니다. 기능 5(자동화)가 이 템플릿 스키마를 그대로 씁니다.

### 기능 2 · 칸반 보고 현황 관리

[![칸반 스크린샷][screenshot-kanban]](#)

보고서 한 건이 작성부터 확정까지 거치는 상태를 지라형 칸반 보드에서 추적합니다.

```
작성중 → 작성완료 → 검토대기 → 검토중 → 확정
```

리뷰어 지정, 반려 코멘트, 확정 스냅샷·봉인 도장, 참조자 전달까지 한 화면에서 처리합니다.

### 기능 3 · AI 비서 '오목이' (RAG)

[![오목이 챗봇 스크린샷][screenshot-omogi]](#)

> 짧고 정확하게 말하고, 모르는 건 모른다고 한다.

사내 문서를 출처와 함께 검색해 답하는 RAG 비서입니다. 대시보드 통합 검색, 챗봇, 보고서 상세의 '오목이에게 묻기' 패널 세 곳에서 진입합니다. 권한 범위 내 문서만 검색하며, 답변마다 출처 칩을 제공합니다.

### 기능 4 · ABSA 유저 반응 모니터링

[![ABSA 대시보드 스크린샷][screenshot-absa]](#)

Steam 상점 링크를 등록하면 리뷰를 수집해 ABSA(속성 기반 감성 분석)로 추천/비추천과 속성별(게임성·그래픽·스토리·사운드·최적화·버그·가격·운영/업데이트) 감정을 분석합니다. 매주 금요일 '유저 반응 모니터링 보고서'를 자동 생성해 칸반에 올립니다.

### 기능 5 · 문서 자동화 템플릿

[![자동화 스크린샷][screenshot-autoreport]](#)

원하는 보고서를 AI에게 말하면 기능 1의 템플릿을 가져와 내용을 정제해 자동 작성합니다. 완성된 문서는 그대로 고쳐 칸반에 제출할 수 있습니다.

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 기술 스택

### 애플리케이션

<table>
  <tr>
    <td><strong>영역</strong></td>
    <td><strong>기술</strong></td>
    <td><strong>경로</strong></td>
  </tr>
  <tr>
    <td>프론트엔드</td>
    <td><a href="https://nextjs.org/">Next.js</a></td>
    <td><code>apps/web</code></td>
  </tr>
  <tr>
    <td>백엔드 (비즈니스 로직)</td>
    <td><a href="https://nestjs.com/">NestJS</a></td>
    <td><code>apps/api</code></td>
  </tr>
  <tr>
    <td>AI 서비스 (RAG · ABSA · 자동화)</td>
    <td><a href="https://fastapi.tiangolo.com/">FastAPI</a></td>
    <td><code>apps/ai</code></td>
  </tr>
</table>

### 데이터

<table>
  <tr>
    <td><strong>용도</strong></td>
    <td><strong>기술</strong></td>
  </tr>
  <tr>
    <td>서비스별 관계형 DB</td>
    <td>MySQL (서비스별 전용 스키마)</td>
  </tr>
  <tr>
    <td>벡터 임베딩 (오목이 RAG)</td>
    <td><a href="https://qdrant.tech/">Qdrant</a></td>
  </tr>
  <tr>
    <td>Steam 리뷰 원본</td>
    <td>Amazon S3</td>
  </tr>
</table>

### AI · 모델 서빙

<table>
  <tr>
    <td><strong>모델</strong></td>
    <td><strong>서빙</strong></td>
  </tr>
  <tr>
    <td>RAG LLM (오목이)</td>
    <td>KServe + vLLM</td>
  </tr>
  <tr>
    <td>ABSA (KcELECTRA · KLUE-RoBERTa)</td>
    <td>KServe + HF Serving Runtime 또는 Triton</td>
  </tr>
</table>

### 인프라

<table>
  <tr>
    <td><strong>영역</strong></td>
    <td><strong>기술</strong></td>
  </tr>
  <tr>
    <td>클라우드</td>
    <td>AWS</td>
  </tr>
  <tr>
    <td>컨테이너 오케스트레이션</td>
    <td>Amazon EKS · Istio Ingress Gateway</td>
  </tr>
  <tr>
    <td>IaC</td>
    <td>Terraform</td>
  </tr>
  <tr>
    <td>메트릭</td>
    <td>Prometheus → Grafana</td>
  </tr>
  <tr>
    <td>로그</td>
    <td>Alloy → Loki → Grafana</td>
  </tr>
  <tr>
    <td>트레이스</td>
    <td>OpenTelemetry → Alloy → Tempo → Grafana</td>
  </tr>
</table>

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 저장소 구조

```
PaperBird/                       # pnpm 모노레포
├── apps/
│   ├── web/                     # Next.js 프론트엔드
│   ├── api/                     # NestJS 백엔드
│   ├── ai/                      # FastAPI AI 서비스 (내부 전용)
│   └── security/                # 보안 서비스
├── contracts/                   # 공개 API 계약
├── infra/                       # Terraform · K8s 설정
├── sc-test/                     # 보안 테스트
├── tracks/                      # 트랙별 문서 (fullstack / infra / security)
└── docs/                        # 프로젝트 공통 문서
```

**서비스 경계**: `web` → `api` → `ai` (단방향; `ai`는 외부 직접 노출 금지)

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 아키텍처

### 사용자 흐름

```
가입 → 워크스페이스 생성 → 대시보드(허브)
                               ├─ 문서 작성 (기능 1·5)
                               ├─ 칸반 (기능 2)
                               ├─ 통합 검색 · 챗봇 오목이 (기능 3)
                               └─ 유저 반응 모니터링 (기능 4)
```

### ABSA 파이프라인

```
Steam 링크 등록
  → 리뷰 수집 (Steam Web API)
  → ABSA 분석 (추천/비추천 · 속성별 감정)
  → 대시보드 (지표·추이·대표 리뷰)
  → 금요일 주간 보고서 자동 생성 → 칸반 등록
```

### RAG 파이프라인 (오목이)

```
질문 입력
  → Planner (검색 조건 추출)
  → 권한 필터 (reader_ids 범위 제한)
  → Qdrant 동시 검색 (문서 메타 · 목차별 메타 · 본문)
  → DB 권한 재검증
  → NeMo Guardrails 출력 가드레일
  → 답변 + 출처 칩 반환
```

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 시작하기

### 사전 요건

- **Node.js** 20+
- **pnpm** 9+
- **Python** 3.11+ (AI 서비스)
- Docker (로컬 인프라 실행 시)

### 설치

```bash
# 1. 저장소 클론
git clone https://github.com/hwaryongsunjeong/PaperBird.git
cd PaperBird

# 2. 기본 브랜치로 이동
git checkout develop

# 3. 의존성 설치
pnpm install

# 4. 환경 변수 설정
cp apps/api/.env.example apps/api/.env
cp apps/ai/.env.example apps/ai/.env
# 각 .env 파일에 필요한 값을 채운다

# 5. 개발 서버 실행
pnpm dev
```

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 개발 가이드

모든 앱은 아래 스크립트를 제공합니다.

```bash
pnpm format     # 코드 포매팅
pnpm lint       # 린트 검사
pnpm typecheck  # 타입 검사
pnpm test       # 테스트 실행
pnpm build      # 프로덕션 빌드
```

<table>
  <tr>
    <td><strong>문서</strong></td>
    <td><strong>내용</strong></td>
  </tr>
  <tr>
    <td><a href="docs/conventions/"><code>docs/conventions/</code></a></td>
    <td>브랜치 · 커밋 · PR 컨벤션</td>
  </tr>
  <tr>
    <td><a href="docs/SPEC.md"><code>docs/SPEC.md</code></a></td>
    <td>기술 스택 불변 규칙</td>
  </tr>
  <tr>
    <td><a href="docs/BOUNDARIES.md"><code>docs/BOUNDARIES.md</code></a></td>
    <td>트랙별 수정 가능 파일 범위</td>
  </tr>
  <tr>
    <td><a href="CLAUDE.md"><code>CLAUDE.md</code></a></td>
    <td>AI 에이전트 작업 규칙</td>
  </tr>
</table>

### AI 에이전트 하네스

이 프로젝트는 **Claude Code**를 개발 워크플로우에 통합해 운영합니다. 루트 [`CLAUDE.md`](CLAUDE.md)와 각 트랙의 `tracks/<트랙>/CLAUDE.md`가 에이전트 행동 규칙을 정의하며, `.claude/skills/`에 등록된 슬래시 명령(스킬)으로 반복 작업을 자동화합니다.

**작업 워크플로우 스킬**

<table>
  <tr>
    <td><strong>명령</strong></td>
    <td><strong>용도</strong></td>
  </tr>
  <tr><td><code>/seq</code></td><td>이슈 하나를 순차적으로 구현</td></tr>
  <tr><td><code>/compare</code></td><td>같은 이슈에 대해 두 가지 구현안을 draft PR로 비교</td></tr>
  <tr><td><code>/parallel</code></td><td>여러 이슈를 병렬로 동시 구현</td></tr>
  <tr><td><code>/pick</code> / <code>/refine</code> / <code>/retry</code></td><td>비교 결과 선택 · 보완 · 재시도</td></tr>
  <tr><td><code>/finish</code></td><td>PR 생성 + 트랙 STATUS · ADR 업데이트</td></tr>
  <tr><td><code>/verify</code></td><td>PR 코드 검증 (코드 수정 없음)</td></tr>
  <tr><td><code>/progress</code></td><td>현재 작업 상태 조회 (읽기 전용)</td></tr>
  <tr><td><code>/log</code> / <code>/lesson</code></td><td>저널 · 교훈 기록</td></tr>
</table>

**티켓 스킬**

<table>
  <tr>
    <td><strong>명령</strong></td>
    <td><strong>용도</strong></td>
  </tr>
  <tr><td><code>/ticket</code></td><td>할 일 목록을 <code>candidate</code> 이슈로 자동 생성</td></tr>
  <tr><td><code>/triage</code></td><td>(팀장 전용) 후보 이슈 검토 · 승인 · 병합 · 반려</td></tr>
</table>

**모드 전환 스킬**

<table>
  <tr>
    <td><strong>명령</strong></td>
    <td><strong>용도</strong></td>
  </tr>
  <tr><td><code>/unleash</code></td><td>목줄 해제 — 트랙 경계 제한 없이 자유롭게 작업 (팀장 승인 필요)</td></tr>
  <tr><td><code>/leash</code></td><td>목줄 복원 — 해제 중 작업 정리 후 일반 모드로 복귀</td></tr>
</table>

> 스킬 전체 목록과 등록 절차: [`.claude/skills/README.md`](.claude/skills/README.md)

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 로드맵

4주 개발 일정, 기능 마감마다 금요일에 완성합니다.

<table>
  <tr>
    <td><strong>주차</strong></td>
    <td><strong>기간</strong></td>
    <td><strong>완료 목표</strong></td>
  </tr>
  <tr><td>1주차</td><td>11/27 – 12/4</td><td>기능 1 (문서 템플릿) · 기능 2 (칸반)</td></tr>
  <tr><td>2주차</td><td>12/5 – 12/11</td><td>기능 3 (오목이 RAG)</td></tr>
  <tr><td>3주차</td><td>12/12 – 12/18</td><td>기능 4 (ABSA 유저 반응 모니터링)</td></tr>
  <tr><td>4주차</td><td>12/19 – 12/25</td><td>기능 5 (문서 자동화 템플릿) · 통합·데모</td></tr>
</table>

- [x] 프로젝트 초기 세팅 · 하네스 문서
- [x] 기능 1 · 문서 템플릿 (12/4)
- [x] 기능 2 · 칸반 (12/4)
- [ ] 기능 3 · AI 비서 오목이 (12/11)
- [ ] 기능 4 · ABSA 유저 반응 모니터링 (12/18)
- [ ] 기능 5 · 문서 자동화 템플릿 (12/25)

[열린 이슈 보기](https://github.com/hwaryongsunjeong/PaperBird/issues)

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 기여하기

이 프로젝트는 팀 내부에서 운영합니다.  
작업 전 반드시 [`CLAUDE.md`](CLAUDE.md)와 [`docs/conventions/`](docs/conventions/)를 확인하세요.

1. 이슈를 `candidate` 라벨로 생성
2. 금요일 16:00 이후 팀장 검토 · 승인 후 작업 시작
3. `feat/<트랙>/<설명>` 브랜치 생성
4. 커밋 · PR을 `develop`으로 오픈

<p align="right">(<a href="#목차">맨 위로</a>)</p>

---

## 팀

> 풀스택 · 인프라 · 보안 3개 트랙 캡스톤

- **이승열** — 팀장 · 풀스택
- **이정민** — 풀스택
- **김용범** — 보안
- **안준성** — 인프라

<p align="right">(<a href="#목차">맨 위로</a>)</p>

<!-- REFERENCE LINKS & IMAGES -->
<!-- 스크린샷은 docs/images/ 에 추가 후 아래 경로가 자동으로 연결됩니다 -->
[screenshot-dashboard]: docs/images/screenshot-dashboard.png
[screenshot-template]: docs/images/screenshot-template.png
[screenshot-kanban]: docs/images/screenshot-kanban.png
[screenshot-omogi]: docs/images/screenshot-omogi.png
[screenshot-absa]: docs/images/screenshot-absa.png
[screenshot-autoreport]: docs/images/screenshot-autoreport.png
