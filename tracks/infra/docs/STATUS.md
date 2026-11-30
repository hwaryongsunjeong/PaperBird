# infra STATUS

## 현재 상태

- [인프라 저장소 목표 구조](../../../infra/README.md)와 영역별 역할 문서화 (#32)
- [RAG 인덱서](../../../apps/rag/README.md)의 담당 경로를 MSA 규칙에 명시했다.
- [AWS·EKS, Terraform, GitOps, CI/CD 작업 계획](./platform-plan.md)을 정리했다. Terraform 실행은 CodeBuild, 이미지 빌드·게시는 배포 단위별 GitHub Actions, EKS 배포는 Argo CD를 기준으로 계획한다.
- [AWS 환경과 담당 범위](./aws-environment.md)에 #38의 확인 사항과 미결 조건을 정리했다. 현재 `prod`를 이번 문서의 검토 기준으로 삼되, 허용 작업은 문서·로컬 정적 검토뿐이다. #38은 수용 기준 리뷰·종료 전이며, 기존 VPC·외부망 연동과 실제 AWS 작업 승인은 미결이다.
- 저장소의 AWS 환경 구성, Terraform 코드, Argo CD 설정, 서비스별 CI 워크플로우는 구현 전이다. 이번 작업에서 AWS 조회·실측·변경은 하지 않았다.

## 다음 작업

1. #38 문서의 수용 기준을 리뷰하고 미결 사항의 확인·승인 시점을 추적한다. 현재 환경이 하나라는 사실을 영구 단일 환경 정책으로 취급하지 않는다.
2. 검토 기준 환경을 바탕으로 비용·버전 문서 검토(#41·#42)를 별도 범위에서 진행할 수 있다. 변경 경로·리뷰 권한(#39)은 A1과 독립적이다. AWS 조회·실측·적용은 각각 필요한 접근과 승인 확인 뒤에 진행한다.
3. 계정·비용·호환 버전·권한과 위험 변경의 승인 등 선행 조건을 충족한 뒤 원격 state·CodeBuild, VPC·EKS·Argo CD 및 첫 배포·롤백 검증을 순서대로 진행한다.

Document 스냅샷 이벤트와 Qdrant 적재 필드의 교차 트랙 협의는 후속 RAG 인덱서 작업에서 진행한다.

## 아키텍처 참고 문서

- [아키텍처 요약](./references/PaperBird-Architecture-Summary-v0.1.md) — 기능 흐름, 서비스 간 연결과 배포 개요.
- [상세 아키텍처](./references/PaperBird-Architecture-v0.1.md) — AWS·EKS, 서비스 경계, GitOps, 운영·복구의 설계 근거.

두 문서는 설계 초안이다. 프로젝트 기준은 [SPEC](../../../docs/SPEC.md)을 따른다. [작업 계획](./platform-plan.md)의 개발 환경 전제와 후속으로 분류한 범위는 두 아키텍처 문서와 작업마다 대조하며, 각 작업의 선행 조건·승인·완료 증거를 확인한다.
