# 웹 컨테이너와 이미지 게시

`Dockerfile`은 lockfile 기반 pnpm fetch 계층, 웹 빌드 계층, 비루트 실행 계층으로 나눈다. 저장소 루트가 빌드 컨텍스트다. `Dockerfile.dockerignore`는 로컬 의존성·빌드 결과·환경 파일·Terraform state가 컨텍스트에 들어가지 않도록 한다. 베이스 이미지와 pnpm 버전은 고정돼 있다.

`.github/workflows/web.yml`은 변경 파일에 `apps/web/**`가 포함된 PR에서 웹 검사와 ARM 이미지 빌드를 수행한다. `develop` push에서도 `apps/web/**`가 변경된 경우에만 실행하며 웹 검사를 통과한 같은 커밋의 ARM 이미지를 GitHub OIDC로 `paperbird/web`에 게시한다. Dockerfile·workflow·lockfile만 변경되면 실행되지 않는다. 커밋 SHA가 이미지 태그이며 게시된 digest를 로그에 남긴다. 이미 같은 SHA 태그가 있으면 기존 digest를 기록하고 게시를 건너뛴다. ECR 태그는 불변이므로 동시 재실행이 경합하면 한 실행은 실패할 수 있다. PR 빌드는 `web-pr`과 게시 빌드가 만든 `web-publish` 캐시를 읽고 `web-pr`에만 쓴다. 게시 빌드는 `web-publish`만 읽고 쓴다. PR job에는 AWS 권한이 없다.

이미지 취약점 검사는 CI/CD 완료 후 보안 담당자가 검토한다. ECR 저장소와 게시 역할은 Terraform foundation에서 관리한다. EKS 배포는 이 workflow에 포함되지 않는다.
