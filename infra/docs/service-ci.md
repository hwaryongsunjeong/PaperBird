# 서비스별 CI 입력과 권한

[이슈 #40](https://github.com/hwaryongsunjeong/PaperBird/issues/40)의 조사 및 설계 기록이다. 2026-12-01 `develop` 커밋 `9587abbeae4d57da11d6c2ee5ce4a9becfd40de5`와 [인프라 아키텍처](../../tracks/infra/docs/references/PaperBird-Architecture-v0.1.md) §2·3·11을 대조했다. 같은 날 AWS 읽기 전용 조회에서 GitHub Actions OIDC 공급자와 도쿄 리전 ECR 저장소는 각각 0개였다.

## 배포 단위와 입력

| 배포 단위 | 코드 담당 | 확인 경로 | 현재 상태와 필요한 입력 |
| --- | --- | --- | --- |
| SSR 웹 | 풀스택 | `apps/web/` | Next.js 코드와 `format`, `lint`, `typecheck`, `test`, `build` 스크립트 및 Vitest 테스트가 있다. Dockerfile·이미지 빌드 컨텍스트·ECR 대상은 아직 없다. |
| Identity API | 풀스택 | `apps/identity/` | README만 있다. 테스트·빌드 명령, Dockerfile·컨텍스트, 공유 패키지 의존성, ECR 대상 확인 필요. |
| Document API | 풀스택 | `apps/document/` | README만 있다. 테스트·빌드 명령, Dockerfile·컨텍스트, 공유 패키지 의존성, ECR 대상 확인 필요. |
| RAG API | 풀스택, 검색 로직은 보안 | `apps/rag/api/`, `apps/rag/search/` | 실행 코드가 없다. API와 검색 모듈의 빌드 관계, 테스트·빌드 명령, Dockerfile·컨텍스트, ECR 대상은 양 담당자와 확인한다. |
| RAG 인덱서 | 인프라 | `apps/rag/indexer/` | 실행 코드가 없다. 테스트·빌드 명령, Dockerfile·컨텍스트, 의존성과 ECR 대상 확인 필요. |
| ABSA API 및 배치 | ML | `apps/absa/` | README만 있다. 실제 배포 단위, 테스트·빌드 명령, Dockerfile·컨텍스트, 의존성과 ECR 대상은 ML 담당과 확인한다. |

현재 `packages/schemas/`에는 `format`, `lint`, `typecheck`, `test`, `build` 스크립트가 있다. 루트 `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`은 웹 검사의 공통 입력이다. 현재 웹 package에는 `@paperbird/schemas` workspace 의존성이 선언돼 있지 않으며, 향후 추가되면 영향 경로를 다시 확인한다. 공유 패키지는 컨테이너 배포 단위로 간주하지 않는다. 웹 package에는 `pnpm --filter @paperbird/web`의 각 스크립트가 정의돼 있지만, 이 환경에 pnpm이 없어 명령 성공 여부는 이번 조사에서 실행하지 못했다.

### 웹 PR 검사의 확인된 입력

| 단계 | `apps/web/package.json`에 정의된 실행 명령 |
| --- | --- |
| 포맷 | `pnpm --filter @paperbird/web run format` |
| 린트 | `pnpm --filter @paperbird/web run lint` |
| 타입 | `pnpm --filter @paperbird/web run typecheck` |
| 테스트 | `pnpm --filter @paperbird/web run test` |
| 빌드 | `pnpm --filter @paperbird/web run build` |

루트 `package.json`은 `pnpm@10.33.2`를 지정한다. 후보 변경 경로는 `apps/web/**`, 루트 `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`과 해당 검사 workflow다. Node 버전, 의존성 설치·캐시 및 필수 환경 변수는 풀스택 담당과 확인하고 깨끗한 checkout에서 실행해 확정한다. 이 표는 스크립트의 존재를 확인한 것이며 CI 통과를 뜻하지 않는다.

## 이벤트와 권한 설계

| 단계 | 입력과 실행 | 권한 경계 |
| --- | --- | --- |
| PR 검사 | 해당 서비스와 실제 공유 의존성의 변경에 대해 테스트·빌드를 수행한다. 준비된 입력이 있는 단위부터 적용한다. | 저장소 읽기에 필요한 권한으로 실행한다. 외부 PR 코드와 캐시·산출물은 게시 권한이 있는 작업과 분리한다. |
| 이미지 게시 | 보호 브랜치의 검증된 소스에서 서비스별 이미지를 빌드·검사하고 ECR에 게시한다. 소스 SHA와 digest를 기록한다. | GitHub OIDC 역할을 배포 단위와 대상 ECR에 맞춰 제한한다. 신뢰 조건과 실제 거부 시험은 #57에서 확정한다. Terraform apply와 클러스터 관리자 권한을 부여하지 않는다. |
| GitOps 반영 | 검사 결과와 이미지 digest를 GitOps 변경으로 제안하고 검토한다. Argo CD가 승인된 Git 선언을 동기화한다. | 변경 경로의 리뷰·검사 보호를 확인한다. 게시 작업에 직접 EKS 배포 권한을 주지 않는다. |

러너 종류, 이벤트 필터, 캐시 키와 artifact 전달 경계는 각 서비스의 실제 빌드 입력과 신뢰 경로가 준비된 뒤 구체화한다. 외부 PR의 코드·캐시·artifact를 게시 작업에서 신뢰하려면 별도의 검증 경로가 필요하다. 실제 적용 전에 [변경 리뷰 기록](../../tracks/infra/docs/change-review.md)의 보호 조건을 확인한다. Terraform `plan`은 CodeBuild에서 수행하고 `apply`는 승인 후 사람이 수동으로 수행한다.

## 남은 확인

웹은 검사 명령을 확인할 수 있어 PR 검사 입력을 먼저 정리할 수 있다. 이미지 게시에는 웹 Dockerfile·빌드 컨텍스트·ECR 저장소와 보호 브랜치의 게시 조건이 추가로 필요하다. 다른 서비스는 실행 코드가 들어온 뒤 각 담당과 테스트·빌드·이미지 입력을 확인한다. OIDC 역할은 GitHub Actions의 ECR 게시에 사용하며, CodeBuild의 GitHub Source 연결과 별도다. `.github/workflows` 변경은 공통 하네스 경로이므로 이 이슈에서 직접 수정하지 않고 별도 승인된 작업으로 처리한다.
