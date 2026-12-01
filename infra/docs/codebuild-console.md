# AWS 콘솔에서 Terraform 실행 환경 구성하기

이 문서는 인프라 담당자가 AWS 콘솔에서 GitHub 연결, IAM 역할, CodeBuild 프로젝트를 직접 만들고 수동 실행하는 절차다. Terraform state 버킷은 담당자가 수동 생성하고, Terraform 자체는 `foundation`·`cluster` root를 사용한다. 실제 리소스에 대한 `apply`는 사람이 수동으로 승인·실행하며 이 문서의 CodeBuild plan이 자동 실행하지 않는다.

## 현재 상태와 전환 상태

- 2026-12-01 현재 `paperbird-terraform-plan` 프로젝트와 같은 이름의 서비스 역할은 이미 존재한다. 리전은 도쿄(`ap-northeast-1`)다. 새로 생성하지 말고 설정을 먼저 확인한다.
- 현재 운영 프로젝트는 `NO_SOURCE`이고 프로젝트 안의 buildspec이 공개 GitHub 저장소를 직접 복제한다. 이전 작업에서 이 방법을 사용한 이유는 결정 기록으로 남아 있지 않다. GitHub Source provider를 사용할 수 없어서 선택했다고 단정할 근거는 없다.
- 담당자는 GitHub Source provider로 전환하고 buildspec 하나를 저장소에서 관리하기로 했다. GitHub 연결 `paperbird-github-source`는 담당자가 GitHub 앱을 승인해 `AVAILABLE` 상태다. 아래 GitHub 소스 설정은 **전환 목표**이며 아직 현재 프로젝트에는 적용되지 않았다.
- `paperbird-terraform-apply` 프로젝트와 역할도 이미 있지만 실제 리소스를 변경할 권한과 검증된 apply buildspec이 없다. #49 완료 전에는 apply를 실행하지 않는다.

### 현재 운영 설정으로 실행한 시험

- 기존 `NO_SOURCE` plan 프로젝트에서 `develop` 커밋 `9587abbeae4d57da11d6c2ee5ce4a9becfd40de5`를 지정해 `foundation`과 `cluster`를 각각 수동 시작했고 두 빌드가 성공했다. 빌드 ID 끝자리는 각각 `f943adea-7e75-4048-9fa3-b3b4c466045d`, `f7738900-96e9-4afb-8a07-b6f5b94f39ca`다. 이 시험은 기존 buildspec이 GitHub를 직접 복제한 결과이며 GitHub Source provider 시험은 아니다.
- 기존 apply 프로젝트의 시험 buildspec을 수동 시작해 `foundation` prefix 목록과 검증 전용 잠금 객체의 생성·조회·삭제를 확인했다. 빌드 ID 끝자리 `ebed3ab0-c629-4aaa-9f9d-914d1b13b95a`, 결과 성공. 이 시험은 Terraform apply나 실제 state 쓰기, EC2 생성 권한을 증명하지 않는다. 버전 관리 버킷이므로 삭제된 시험 객체의 이전 버전은 남을 수 있다.
- IAM 콘솔의 각 역할 신뢰 정책에 CodeBuild 서비스, 해당 계정 및 각 프로젝트 ARN이 지정된 것을 확인했다. GitHub 연결에 대한 역할 권한과 GitHub Source 프로젝트 설정은 아직 적용하지 않았다.

## 1. 준비물과 역할

1. AWS 루트 계정으로 콘솔에 로그인하고 리전을 **아시아 태평양(도쿄)**으로 선택한다. AWS 계정 ID는 콘솔 오른쪽 위 계정 메뉴에서 확인한다. ID나 자격 증명을 Git에 기록하거나 대화창에 보내지 않는다.
2. 수동 생성한 Terraform state 버킷의 이름과 상태를 확인한다. 버전 관리, SSE-S3 암호화와 퍼블릭 액세스 차단이 필요하다. state·잠금과 결과물 보호 설정은 [Terraform 원격 state](./terraform-state.md)를 따른다.
3. GitHub 조직에서 `hwaryongsunjeong/PaperBird` 저장소에 GitHub 앱을 설치·승인할 수 있는 권한을 준비한다. GitHub 계정 또는 조직의 승인 절차가 필요한 경우 해당 권한자가 진행한다.

## 2. GitHub 연결 만들기

1. AWS 콘솔에서 **Developer Tools → Settings → Connections**를 연다. `paperbird-github-source`가 이미 있으면 새 연결을 만들지 않는다.
2. 없는 경우 **Create connection → GitHub**를 선택하고 연결 이름 `paperbird-github-source`를 입력한다. 생성 직후 상태가 `Pending`일 수 있다.
3. 연결의 상세 화면에서 **Update pending connection** 또는 **Complete connection**을 선택하고 GitHub에 로그인한다. AWS Connector for GitHub 앱을 설치·승인할 때 PaperBird 저장소에 필요한 접근 범위를 선택한다.
4. AWS 콘솔로 돌아와 연결 상태가 **Available**인지 확인한다. 상태가 Pending이면 GitHub 승인 절차가 끝나지 않은 것이다. 연결 ARN은 AWS 콘솔의 연결 상세에서 확인한다. 비밀번호나 액세스 키를 buildspec이나 환경 변수에 넣지 않는다. [AWS GitHub 연결 절차](https://docs.aws.amazon.com/dtconsole/latest/userguide/connections-create-github.html)

## 3. CodeBuild plan 서비스 역할 만들기

이미 `paperbird-terraform-plan` 역할이 있다면 내용을 확인하고 재사용한다. 새로 만들 경우 다음 순서다.

1. **IAM → Roles → Create role**에서 신뢰할 수 있는 엔터티로 **AWS service**, 사용 사례로 **CodeBuild**를 선택한다. 역할 이름을 `paperbird-terraform-plan`으로 한다.
2. 역할의 **Trust relationships → Edit trust policy**에서 아래 정책을 적용한다. `<ACCOUNT_ID>`는 실제 계정 ID로 바꾼다. 신뢰 주체는 CodeBuild이며 특정 계정과 프로젝트만 역할을 사용할 수 있도록 제한한다.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "codebuild.amazonaws.com"
      },
      "Action": "sts:AssumeRole",
      "Condition": {
        "StringEquals": {
          "aws:SourceArn": "arn:aws:codebuild:ap-northeast-1:<ACCOUNT_ID>:project/paperbird-terraform-plan",
          "aws:SourceAccount": "<ACCOUNT_ID>"
        }
      }
    }
  ]
}
```

3. **Permissions → Add permissions → Create inline policy → JSON**에서 아래 정책을 입력한다. `<ACCOUNT_ID>`와 `<STATE_BUCKET>`을 바꾼 뒤 정책 이름을 `state-and-logs`로 저장한다. state의 읽기·쓰기와 잠금 파일의 생성·조회·삭제만 허용하며, 버킷과 state 객체 삭제는 명시적으로 거부한다. 로그는 이 프로젝트의 로그 그룹으로 제한하고 `plans/`와 `plan-diagnostics/`는 쓰기만 허용한다. `verification/`은 최초 격리 시험에 사용한 범위다. 실제 AWS 인프라가 추가되면 plan 조회에 필요한 리소스별 읽기 권한을 별도로 검토해야 한다.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListState",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::<STATE_BUCKET>",
      "Condition": {
        "StringLike": {
          "s3:prefix": [
            "prod/foundation/*",
            "prod/cluster/*",
            "verification/codebuild-runner/*"
          ]
        }
      }
    },
    {
      "Sid": "ReadWriteState",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject"
      ],
      "Resource": [
        "arn:aws:s3:::<STATE_BUCKET>/prod/foundation/terraform.tfstate",
        "arn:aws:s3:::<STATE_BUCKET>/prod/cluster/terraform.tfstate"
      ]
    },
    {
      "Sid": "StateLocks",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::<STATE_BUCKET>/prod/foundation/terraform.tfstate.tflock",
        "arn:aws:s3:::<STATE_BUCKET>/prod/cluster/terraform.tfstate.tflock",
        "arn:aws:s3:::<STATE_BUCKET>/verification/codebuild-runner/*.tflock"
      ]
    },
    {
      "Sid": "ProtectBucket",
      "Effect": "Deny",
      "Action": [
        "s3:DeleteBucket"
      ],
      "Resource": "arn:aws:s3:::<STATE_BUCKET>"
    },
    {
      "Sid": "ProtectState",
      "Effect": "Deny",
      "Action": [
        "s3:DeleteObject",
        "s3:DeleteObjectVersion"
      ],
      "Resource": [
        "arn:aws:s3:::<STATE_BUCKET>/prod/foundation/terraform.tfstate",
        "arn:aws:s3:::<STATE_BUCKET>/prod/cluster/terraform.tfstate"
      ]
    },
    {
      "Sid": "WriteLogs",
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:ap-northeast-1:<ACCOUNT_ID>:log-group:/paperbird/codebuild/terraform-plan:*"
    },
    {
      "Sid": "FixtureState",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::<STATE_BUCKET>/verification/codebuild-runner/probe.tfstate"
    },
    {
      "Sid": "WritePlanArtifacts",
      "Effect": "Allow",
      "Action": "s3:PutObject",
      "Resource": [
        "arn:aws:s3:::<STATE_BUCKET>/plans/*",
        "arn:aws:s3:::<STATE_BUCKET>/plan-diagnostics/*"
      ]
    }
  ]
}
```

4. GitHub 앱 연결을 CodeBuild가 사용할 수 있도록 **별도 인라인 정책**을 추가한다. `<CONNECTION_ARN>`은 2단계에서 Available 상태가 된 실제 연결의 ARN이다. 연결 전체 목록에 권한을 주지 말고 해당 연결로 제한한다. [CodeBuild GitHub 앱 역할 권한](https://docs.aws.amazon.com/codebuild/latest/userguide/connections-github-app.html)

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["codeconnections:GetConnection", "codeconnections:GetConnectionToken"],
    "Resource": "<CONNECTION_ARN>"
  }]
}
```

5. CodeBuild 역할에 `AdministratorAccess`를 붙이지 않는다. 역할이 plan 파일을 저장할 수 있어도 결과물은 버킷 정책에 의해 루트만 읽는다. IAM 사용자에게 CodeBuild 실행 권한을 추가하는 결정은 아직 없다.

## 4. CodeBuild plan 프로젝트 만들기 또는 전환하기

1. **CodeBuild → Build projects → Create project**를 연다. 이미 존재하는 경우 `paperbird-terraform-plan`을 열고 **Edit → Source / Environment / Buildspec**에서 해당 설정을 확인한다. 새 프로젝트를 만들면 이름을 `paperbird-terraform-plan`으로 한다. 역할 신뢰 정책의 프로젝트 이름과 일치해야 한다.
2. **Source provider → GitHub**를 선택하고 2단계의 GitHub App 연결을 선택한다. **Public repository**와 저장소 URL `https://github.com/hwaryongsunjeong/PaperBird.git`을 지정한다. Source version은 `develop`으로 설정한다. GitHub webhook/자동 빌드 이벤트는 활성화하지 않는다.
3. **Environment**에서 Managed image, Linux, `aws/codebuild/standard:7.0`, `BUILD_GENERAL1_SMALL`을 선택하고 privileged mode를 끈다. VPC는 연결하지 않는다. Service role은 **Existing service role → `paperbird-terraform-plan`**을 선택한다.
4. 환경 변수에 `STATE_BUCKET`(수동 생성한 버킷 이름)과 `EXPECTED_ACCOUNT_ID`(대상 계정 ID)를 넣는다. 두 값은 CodeBuild 콘솔에서 볼 수 있는 일반 텍스트다. 비밀번호·토큰·AWS 키를 넣지 않는다. `TF_ROOT`는 수동 실행할 때 지정한다.
5. **Buildspec → Use a buildspec file**을 선택하고 경로 `infra/operations/codebuild/terraform-runner/buildspec.yml`을 입력한다. GitHub Source provider가 저장소에서 이 파일을 읽는다. 이 파일은 하나의 plan 진입점이며 CodeBuild가 받은 소스 SHA를 `develop`의 현재 SHA와 비교한다. 수동으로 git clone하는 두 번째 buildspec이나 별도 runner 스크립트를 등록하지 않는다.
6. **Artifacts → No artifacts**, CloudWatch Logs 활성화, 로그 그룹 `/paperbird/codebuild/terraform-plan`, 제한 시간 10분으로 설정한다. plan은 buildspec이 state 버킷의 `plans/`에 직접 암호화 저장하므로 CodeBuild 기본 artifact가 필요하지 않다. 로그 그룹의 기존 14일 보존 설정을 확인한다.
7. 설정 저장 후 다음 수동 실행으로 검증한다. 이 절차는 GitHub 앱 승인과 대상 buildspec이 `develop`에 반영된 뒤 적용한다. 현재 운영의 NO_SOURCE 방식에서 전환하기 전에 기존 설정을 기록하고 롤백 경로를 보존한다.

## 5. 수동으로 plan 실행하고 확인하기

1. GitHub의 `develop` 최신 커밋 전체 SHA를 확인한다. CodeBuild의 **paperbird-terraform-plan → Start build with overrides**를 선택하고 Source version을 `develop` 또는 해당 최신 SHA로 지정한다. CodeBuild가 받은 SHA가 실행 시점의 `develop` HEAD와 다르면 실패한다.
2. 환경 변수 override에 `TF_ROOT=foundation`을 넣고 **Start build**를 선택한다. `STATE_BUCKET`, `EXPECTED_ACCOUNT_ID`는 프로젝트에 설정된 값을 사용한다. buildspec 자체나 서비스 역할은 override하지 않는다.
3. Build details에서 **Resolved source version**과 GitHub 최신 SHA가 일치하는지, 빌드 상태가 성공인지 확인한다. Build logs에는 plan SHA-256, S3 객체 key 및 버전만 기록하며 plan 본문은 출력하지 않는다. [AWS 콘솔 수동 실행](https://docs.aws.amazon.com/codebuild/latest/userguide/run-build-console.html)
4. 루트 계정으로 **S3 → state 버킷 → `plans/foundation/<빌드 UUID>/plan.txt`**를 열어 변경 내용을 검토한다. 동일한 경로의 `plan.tfplan`은 원본 plan이며 plan 본문을 포함하므로 루트 외 사용자는 읽을 수 없다. 두 파일과 실패 진단 파일의 만료 기준은 15일이다. 버전 관리의 실제 삭제 시점은 [원격 state 문서](./terraform-state.md)를 따른다.
5. `foundation`을 확인한 뒤 같은 절차로 `TF_ROOT=cluster`를 지정한다. `develop`이 바뀌었다면 최신 SHA로 두 plan을 다시 만든다. plan은 apply가 아니며 AWS 리소스를 생성하지 않는다.

## 6. apply 역할과 프로젝트 준비 범위

1. **IAM → Roles → `paperbird-terraform-apply`**에서 기존 역할의 신뢰 관계를 확인한다. 해당 계정의 `paperbird-terraform-apply` 프로젝트만 신뢰하며, 예제는 [apply 신뢰 정책](../operations/codebuild/terraform-runner/apply-trust-policy.example.json)이다.
2. 기존 [apply 권한 예제](../operations/codebuild/terraform-runner/apply-permissions-policy.example.json)는 state·잠금·로그만 다루며 AWS 리소스 생성·변경·삭제 권한이 없다. Terraform에 실제 리소스가 추가될 때 해당 리소스에 필요한 조회·변경 권한을 별도 검토해야 한다. 권한이 아직 확정되지 않았으므로 임의의 광범위한 정책을 붙이거나 apply를 실행하지 않는다.
3. **CodeBuild → Build projects → `paperbird-terraform-apply`**의 서비스 역할이 같은 이름의 apply 역할인지 확인한다. GitHub Source, 빌드 환경, SHA와 root 입력은 plan과 같은 원칙으로 구성할 예정이며, apply 전용 실행 분기와 결과 저장 권한이 준비되고 검증된 후에만 설정한다. 아직 이 단계는 실행 가능한 절차가 아니다.

## 7. apply와 실패 처리

확인용 plan 파일은 apply에 사용하지 않는다. 담당자는 같은 `develop` SHA를 대상으로 apply를 수동 실행하며, Terraform은 apply 시점의 state와 AWS 리소스를 기준으로 계획을 다시 계산한다. 따라서 앞에서 본 plan과 실제 변경 내용은 다를 수 있다. CodeBuild에서 사람이 실행 버튼을 누르더라도 실제 Terraform 실행 주체는 프로젝트의 서비스 역할이다. CodeBuild에서 `terraform apply -auto-approve`를 사용하면 빌드를 수동 시작한 뒤 새 plan이 별도의 대화형 확인 없이 적용된다. 적용 직전 새 plan을 사람이 확인하는 절차는 이 방식에 없다. 수동 실행 경로와 필요한 권한은 #49에서 구현·검증하며 아직 구현되지 않았다. [Terraform apply](https://developer.hashicorp.com/terraform/cli/commands/apply)

CodeBuild가 실패하면 빌드 단계와 로그의 오류를 확인한다. Terraform init·plan·show 상세 오류가 있다면 루트로 S3의 `plan-diagnostics/<root>/<빌드 UUID>/`를 확인한다. 계정 불일치, `develop` SHA 변경, 권한 거부를 구분해 원인을 고친 뒤 새 plan을 실행한다. 잠금 충돌이나 실패한 apply 후에는 기존 plan을 반복 적용하지 않고 상태를 확인하고 새 plan을 검토한다. 민감한 plan·진단 내용은 PR이나 공개 로그에 붙이지 않는다.
