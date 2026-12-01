# 서비스별 CI 입력과 권한

[이슈 #40](https://github.com/hwaryongsunjeong/PaperBird/issues/40)의 조사 및 설계 기록이다. 2026-12-01 현재 저장소와 [인프라 아키텍처](../../tracks/infra/docs/references/PaperBird-Architecture-v0.1.md) §2·3·11을 기준으로 한다. 실제 워크플로우, ECR 저장소와 AWS 역할은 아직 확인되지 않았다.

## 배포 단위와 입력

| 배포 단위 | 코드 담당 | 확인 경로 | 현재 상태와 필요한 입력 |
| --- | --- | --- | --- |
| SSR 웹 | 풀스택 | `apps/web/` | README만 있다. 테스트·빌드 명령, Dockerfile·컨텍스트, 공유 패키지 의존성, ECR 대상 확인 필요. |
| Identity API | 풀스택 | `apps/identity/` | README만 있다. 테스트·빌드 명령, Dockerfile·컨텍스트, 공유 패키지 의존성, ECR 대상 확인 필요. |
| Document API | 풀스택 | `apps/document/` | README만 있다. 테스트·빌드 명령, Dockerfile·컨텍스트, 공유 패키지 의존성, ECR 대상 확인 필요. |
| RAG API | 풀스택, 검색 로직은 보안 | `apps/rag/api/`, `apps/rag/search/` | 실행 코드가 없다. API와 검색 모듈의 빌드 관계, 테스트·빌드 명령, Dockerfile·컨텍스트, ECR 대상은 양 담당자와 확인한다. |
| RAG 인덱서 | 인프라 | `apps/rag/indexer/` | 실행 코드가 없다. 테스트·빌드 명령, Dockerfile·컨텍스트, 의존성과 ECR 대상 확인 필요. |
| ABSA API 및 배치 | ML | `apps/absa/` | README만 있다. 실제 배포 단위, 테스트·빌드 명령, Dockerfile·컨텍스트, 의존성과 ECR 대상은 ML 담당과 확인한다. |

현재 `packages/schemas/`에는 `format`, `lint`, `typecheck`, `test`, `build` 스크립트가 있다. 루트 `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`과 해당 패키지는 TypeScript 앱의 잠재적 공통 입력이다. 각 앱이 실제로 사용하는 의존성과 영향 경로는 구현 후 확인한다. 공유 패키지는 컨테이너 배포 단위로 간주하지 않는다.

## 이벤트와 권한 설계

| 단계 | 입력과 실행 | 권한 경계 |
| --- | --- | --- |
| PR 검사 | 해당 서비스와 실제 공유 의존성의 변경에 대해 테스트·빌드를 수행한다. 준비된 입력이 있는 단위부터 적용한다. | 저장소 읽기에 필요한 권한으로 실행한다. 외부 PR 코드와 캐시·산출물은 게시 권한이 있는 작업과 분리한다. |
| 이미지 게시 | 보호 브랜치의 검증된 소스에서 서비스별 이미지를 빌드·검사하고 ECR에 게시한다. 소스 SHA와 digest를 기록한다. | GitHub OIDC 역할을 배포 단위와 대상 ECR에 맞춰 제한한다. 신뢰 조건과 실제 거부 시험은 #57에서 확정한다. Terraform apply와 클러스터 관리자 권한을 부여하지 않는다. |
| GitOps 반영 | 검사 결과와 이미지 digest를 GitOps 변경으로 제안하고 검토한다. Argo CD가 승인된 Git 선언을 동기화한다. | 변경 경로의 리뷰·검사 보호를 확인한다. 게시 작업에 직접 EKS 배포 권한을 주지 않는다. |

러너 종류, 이벤트 필터, 캐시 키와 artifact 전달 경계는 각 서비스의 실제 빌드 입력과 신뢰 경로가 준비된 뒤 구체화한다. 외부 PR의 코드·캐시·artifact를 게시 작업에서 신뢰하려면 별도의 검증 경로가 필요하다. 실제 적용 전에 [변경 리뷰 기록](../../tracks/infra/docs/change-review.md)의 보호 조건을 확인한다. Terraform `plan`·승인된 `apply`는 CodeBuild에서 수행한다.

## 남은 확인

각 코드 담당은 배포 가능한 입력과 빌드 관계를 제공하고 인프라 담당은 ECR·OIDC와 CI 실행 경로를 연결한다. 현재 저장소에는 배포 가능한 서비스의 구체 명령·Dockerfile·ECR 대상이 없어 서비스별 입력과 권한을 확정하거나 실행 검증할 수 없다. 코드가 준비된 단위부터 확인 결과를 갱신한다.
