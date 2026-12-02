# infra STATUS

## 현재 상태

- [인프라 저장소 목표 구조](../../../infra/README.md)와 영역별 역할 문서화 (#32)
- [RAG 인덱서](../../../apps/rag/README.md)의 담당 경로를 MSA 규칙에 명시했다.
- [AWS·EKS, Terraform, GitOps, CI/CD 작업 계획](./platform-plan.md)을 정리했다. Terraform 실행은 CodeBuild, 이미지 빌드·게시는 배포 단위별 GitHub Actions, EKS 배포는 Argo CD를 기준으로 계획한다.
- [AWS 환경과 담당 범위](./aws-environment.md)에 #38의 수용 기준에 따른 환경·담당·작업 범위와 후속 확인 조건을 정리했다. 현재 존재하는 환경은 `prod` 하나이며 기존 VPC·외부망 연동은 후속 확인 사항이다. 문서는 PR 리뷰 중이다.
- [인프라 변경 경로와 리뷰](./change-review.md)에 #39의 `develop` 보호 설정과 Code Owner 적용 범위, 후속 검증 지점을 기록했다. 문서는 PR 리뷰 중이다.
- [서비스별 CI 입력과 권한](../../../infra/docs/service-ci.md)에 #40의 배포 단위와 미준비 입력을 조사했다. 실제 서비스 빌드 입력과 ECR·러너 권한 확정은 남아 있다.
- [AWS 비용과 서비스 쿼터](./aws-cost-quotas.md)에 #41의 산정 가정, 상시·종료/복구 운영 비교와 도쿄·서울 GPU Spot 가격 이력 예시를 정리했다. 도쿄 일반 On-Demand 적용 쿼터는 5 vCPU이며, GPU 후속 계획은 G/VT Spot 8 vCPU 확보를 가정한다. 나머지 쿼터·사용량 확인과 총액 산정은 미완료다.
- [플랫폼 버전과 용량 검토](./platform-versions.md)에 #42의 EKS 1.36 기준 조합, CPU 후보와 Pod/IP 용량 산식·재측정 기준을 정리했다. PR 리뷰 중이며 실제 배포 및 용량 실측은 후속 구축 작업에서 검증한다.
- [환경·변경·자원 소유권 ADR](./adr/ADR-44-platform-ownership.md)에 #44의 소유권과 변경 경로를 정리했다. 인프라 담당 사용자가 팀장 승인 완료를 확인했으며 PR 리뷰 중이다. #41의 상세 비용·쿼터는 열린 상태로 추적한다.
- 인프라 담당자의 승인에 따라 CodeBuild Terraform 실행 기반과 실행 역할은 수동 관리하며 foundation Terraform 소유에서 제외한다. 생성·변경 기록과 복구 절차는 #48에서 마련한다.
- [Terraform root와 대상 입력](../../../infra/docs/terraform-layout.md)에 #45의 `foundation`·`cluster` root, 버전 및 계정·리전·환경 검증을 정리했다. `data` root는 후속 범위다. state용 S3 버킷은 인프라 담당자가 수동 생성했다.
- [Terraform 원격 state](../../../infra/docs/terraform-state.md)에 #46의 S3 backend와 버킷·접근·잠금 검증 결과를 정리했다. 두 root의 원격 초기화와 plan, 격리된 state의 동시 잠금 검증을 마쳤다. 역할별 접근 및 버킷 삭제 거부 검증은 남아 있다.
- #46은 원격 state 수용 기준을 충족해 완료 처리했다. CodeBuild plan·apply 역할의 state·버킷 삭제 명시적 거부를 IAM 시뮬레이션으로 확인했고, 사용자 승인에 따라 state 버킷은 루트와 두 CodeBuild 역할만 허용한다. 두 역할의 정상 접근과 S3 읽기 권한이 있는 미승인 역할의 접근 거부를 실제로 검증했다. apply 역할의 인프라 변경 권한과 적용 절차는 #49의 범위다.
- [CodeBuild Terraform 실행 기반](../../../infra/operations/codebuild/terraform-runner/README.md)의 plan·apply 프로젝트와 제한된 역할을 수동 생성하고 각 역할로 격리된 Terraform 초기화·plan을 실행했다. 두 역할 모두 아직 인프라 적용 권한은 없다. plan 역할의 암호화 artifact 저장·버전 관리가 확인됐고, plan 프로젝트에 `develop` SHA 검증 buildspec을 연결했다. 실제 root의 전체 plan과 루트 수동 apply는 미검증이다.
- 인프라 담당자는 `develop`의 동일 커밋으로 plan 및 루트 수동 apply하고, plan·진단 파일은 루트만 읽고 15일 만료 기준을 적용하기로 했다. 버킷 정책과 결과물 prefix의 S3 수명 주기를 적용했으며, CodeBuild와 로컬 실행 환경 사이의 동일 승인 plan 재현은 #49에서 검증한다. 기존 IAM 사용자 권한은 변경하지 않았다.
- [인프라 교훈](./lessons/)에 회사·워크스페이스 경계, 아키텍처 대조, 승인·가정 기록과 이슈 완료 판정의 교훈을 정리했다.
- Terraform root와 원격 state backend가 준비됐다. 애플리케이션용 AWS 자원 선언, Argo CD 설정과 서비스별 CI 워크플로우는 구현 전이다. 실제 root의 apply와 성능 실측은 하지 않았다.

## 다음 작업

1. #38 문서를 PR에서 리뷰하고 후속 확인 사항을 추적한다. 현재 환경이 하나라는 사실을 영구 단일 환경 정책으로 취급하지 않는다.
2. 비용·쿼터 확인(#41)을 이어간다. #42의 버전 선택과 재측정 기준을 PR에서 리뷰하고, 서비스 CI와 GitOps 자동 동기화 전에 #39에서 기록한 보호 경로를 다시 검증한다. 실제 작업은 해당 이슈 범위와 하네스의 승인 절차를 따른다.
3. 계정·비용·호환 버전·권한과 위험 변경의 승인 등 선행 조건을 충족한 뒤 원격 state·CodeBuild, VPC·EKS·Argo CD 및 첫 배포·롤백 검증을 순서대로 진행한다.

Document 스냅샷 이벤트와 Qdrant 적재 필드의 교차 트랙 협의는 후속 RAG 인덱서 작업에서 진행한다.

## 아키텍처 참고 문서

- [아키텍처 요약](./references/PaperBird-Architecture-Summary-v0.1.md) — 기능 흐름, 서비스 간 연결과 배포 개요.
- [상세 아키텍처](./references/PaperBird-Architecture-v0.1.md) — AWS·EKS, 서비스 경계, GitOps, 운영·복구의 설계 근거.

두 문서는 설계 초안이다. 프로젝트 기준은 [SPEC](../../../docs/SPEC.md)을 따른다. [작업 계획](./platform-plan.md)의 개발 환경 전제와 후속으로 분류한 범위는 두 아키텍처 문서와 작업마다 대조하며, 각 작업의 선행 조건·승인·완료 증거를 확인한다.

- CodeBuild apply 시험용 EC2의 생성·종료를 확인했으며 자원·state·임시 IAM 권한을 정리했다. 시험 전용 Terraform 선언을 제거한다. 실행 상세는 #49와 인프라 콘솔 문서 PR을 따른다.
