# 플랫폼 버전과 용량 검토

[이슈 #42](https://github.com/hwaryongsunjeong/PaperBird/issues/42)의 조사 초안이다. 2026-12-01에 공식 문서와 도쿄 리전 EKS 애드온 API를 확인했다. 실행 환경은 검증하지 않았고, 아래 후보는 배포할 버전 조합으로 확정하지 않았다.

## EKS 버전 후보

| Kubernetes | EKS 표준 지원 종료 | EKS 확장 지원 종료 | 검토 |
| --- | --- | --- | --- |
| 1.34 | 2026-12-02 | 2027-12-02 | 표준 지원 종료가 임박해 신규 기준으로 부적합하다. |
| 1.35 | 2027-03-27 | 2028-03-27 | 지원 기간과 다른 구성요소의 호환성 검토가 필요하다. |
| 1.36 | 2027-08-02 | 2028-08-02 | 상대적으로 긴 표준 지원 기간이 있는 검토 후보다. |
| 1.37 | 2027-12-01 | 2028-12-01 | 다른 구성요소의 지원과 안정성을 검토할 후보다. |

종료일은 AWS가 표시한 UTC 기준이며 변경 여부를 적용 전에 다시 확인한다. [EKS 버전 수명](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html)

사용자가 선호한 1.35·1.36 가운데 1.36을 우선 검토한다. EKS 표준 지원 기간이 1.35보다 길며, 조회 시점에 Istio 1.32와 Karpenter의 호환성 표가 1.36을 포함한다. Karpenter는 1.36에 1.13 이상을 명시한다. Argo CD·KFP·KServe 및 각 정확한 릴리스의 호환성과 실행 검증은 남아 있으므로 최종 확정 전 1.35와 함께 대조한다. [Istio 지원](https://istio.io/latest/docs/releases/supported-releases/), [Karpenter 호환성](https://github.com/aws/karpenter-provider-aws/blob/main/website/content/en/v1.15/upgrading/compatibility.md)

### 도쿄 리전 기본 EKS 애드온 조회

2026-12-01 `describe-addon-versions`에서 Kubernetes 버전별 `defaultVersion`을 조회했다. 값은 변경될 수 있고 고정하거나 설치한 상태가 아니다.

| 애드온 | Kubernetes 1.35 | Kubernetes 1.36 |
| --- | --- | --- |
| VPC CNI | `v1.22.4-eksbuild.14` | `v1.22.4-eksbuild.14` |
| CoreDNS | `v1.13.2-eksbuild.75` | `v1.14.7-eksbuild.35` |
| kube-proxy | `v1.35.3-eksbuild.69` | `v1.36.0-eksbuild.65` |
| Pod Identity Agent | `v1.4.1-eksbuild.3` | `v1.4.1-eksbuild.3` |
| EBS CSI | `v1.68.1-eksbuild.1` | `v1.68.1-eksbuild.1` |

## 구성요소별 미결 검증

| 구성요소 | 확인 항목 |
| --- | --- |
| EKS 최적화 AMI·kubelet·kubectl | 대상 Kubernetes 버전, CPU·GPU 아키텍처와 GPU 드라이버 및 도구 버전 호환성. EKS 1.34부터 EKS 최적화 AL2 AMI는 제공되지 않는다. [EKS 릴리스](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions-standard.html) |
| VPC CNI·CoreDNS·kube-proxy·Pod Identity Agent·EBS CSI | 선택한 Kubernetes 버전과 리전별 제공 버전, 컴퓨팅 유형·아키텍처와 구성 호환성을 확인한다. [애드온 호환성](https://docs.aws.amazon.com/eks/latest/userguide/addon-compat.html) |
| Istio Ambient | Istio 릴리스의 Kubernetes 지원 범위와 CNI·ztunnel 동작을 확인한다. 조회한 설치 안내는 Istio 1.32의 Kubernetes 1.33~1.37 시험 범위를 명시한다. [Istio 설치](https://istio.io/latest/docs/setup/install/) |
| Argo CD·Karpenter·AWS Load Balancer Controller | 각 프로젝트의 릴리스별 지원 범위와 CRD·chart·IAM 호환성을 확인한다. LBC 설치 안내의 최소 버전 조건만으로 특정 최신 Kubernetes 버전의 전체 동작을 판정하지 않는다. [LBC 설치](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/) |
| KFP·KServe·vLLM·GPU | 선택 버전의 Kubernetes 호환성, GPU 드라이버·플러그인, 모델과 런타임·메모리 적합성을 확인한다. [GPU 계획](./aws-cost-quotas.md) |

### Kubernetes 1.36 기준 후보 조합

다음은 2026-12-01 기준 버전 선택안이다. 릴리스별 문서상 호환 여부와 실제 PaperBird 구성의 동작 검증은 별도로 기록한다. 패치 버전·이미지 digest와 chart는 구현 시점의 최신 지원 릴리스를 확인해 고정한다.

| 구성 | 후보와 근거 | 남은 검증 |
| --- | --- | --- |
| EKS·도구 | Kubernetes 1.36, kubectl·kubelet 1.36. 표준 지원 2027-08-02까지 | 도구별 패치·업그레이드 순서 확인. 1.35의 표준 지원 종료는 2027-03-27이다. |
| AMI | EKS 최적화 Amazon Linux 2023 x86_64 표준·NVIDIA | 도쿄 리전 SSM 추천 이미지가 2026-12-01에 각각 `ami-0f01eef09abc20d29`, `ami-0f6ec2657e8e9359f`로 조회됐다. 적용 직전 재조회하고 AMI·드라이버를 고정해 검증한다. |
| EKS 애드온 | 위 1.36 기본 버전 표의 CNI·CoreDNS·kube-proxy·Pod Identity·EBS CSI | 정확한 아키텍처·설정과 플랫폼 버전의 호환 및 실행 상태 검증. 기본값은 자동 최신 추적이 아니다. |
| Istio Ambient | Istio 1.32 계열. Kubernetes 1.36 지원, 예상 지원 종료 2027-06 | CNI·ztunnel과 mTLS·ingress 경로 시험. [지원 표](https://istio.io/latest/docs/releases/supported-releases/) |
| Karpenter | 1.14 LTS 계열. Kubernetes 1.36은 1.13 이상, LTS 지원 종료 2027-07 | NodePool·NodeClass·IAM과 Spot 중단 처리 검증. [호환성·지원](https://karpenter.sh/v1.14/upgrading/compatibility/) |
| Argo CD | 3.6 계열은 Kubernetes 1.36을 시험한 버전으로 명시 | 세부 패치·지원 종료와 관리자 권한 경계 및 동기화 시험. [설치·시험 버전](https://argo-cd.readthedocs.io/en/stable/operator-manual/installation/) |
| AWS Load Balancer Controller | Kubernetes 1.36에서 사용할 정확한 릴리스와 chart 후보 확인 중 | 최소 Kubernetes 조건 외에 CRD·IAM·NLB 동작을 검증한다. [설치 조건](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/) |
| KFP·KServe | KFP 2.16.1·KServe 0.18.0은 Kubeflow 배포판의 Kubernetes 1.36 CI 기록에 등장하는 조사 후보 | 배포판 CI 결과를 독립형 KFP와 KServe Standard 구성의 확정 지원으로 간주하지 않는다. 수동 트리거·모델 실행·버전 호환을 별도로 시험한다. [Kubeflow 배포판 릴리스](https://github.com/kubeflow/community-distribution/releases) |

## 용량 산정

초기 CPU 노드 1대를 기준으로 한다. CPU 여유는 노드 allocatable CPU에서 각 노드에 배치되는 시스템 DaemonSet과 플랫폼·업무 Pod의 CPU requests 합계를 빼서 구한다. 메모리도 같은 방식으로 산정하며 kubelet·OS 예약과 eviction 설정은 allocatable 및 노드 설정을 함께 확인해 중복 차감하지 않는다. 여유가 음수이거나 필요한 추가 Pod를 배치할 수 없으면 해당 노드는 기준을 충족하지 않는다. [kubelet 예약](https://docs.aws.amazon.com/eks/latest/eksctl/customizing-the-kubelet.html)

Pod 여유는 kubelet의 실제 `maxPods`에서 실행 중인 시스템·업무 Pod 수를 뺀 값과 사용 가능한 Pod IP 수를 함께 확인한다. ENI·IP 기반 기본 산식은 `ENI 수 × (ENI당 IPv4 수 − 1) + 2`이지만 prefix delegation, 사용자 지정 설정, 인스턴스와 관리형 노드의 제한에 따라 실제 값이 달라진다. subnet 잔여 IP는 AZ별 노드·Pod·로드밸런서·기타 ENI와 확장 여유를 반영해 별도로 계산한다. [EKS 인스턴스 선택](https://docs.aws.amazon.com/eks/latest/userguide/choosing-instance-type.html)

CPU 인스턴스 유형, 각 구성요소의 requests·Pod 수, subnet 크기가 아직 없어 수치상 최소 용량을 확정할 수 없다. 실제 노드에서 allocatable·예약·requests·Pod/IP와 Pending 원인을 기록하고, 노드 중단 시 업무 및 관측 중단 영향을 검증한다. GPU는 선택 리전의 G/VT Spot 8 vCPU 확보를 계획 가정으로 사용하며 실제 승인과 공급은 별도 확인한다.

### CPU 인스턴스 비교와 검증 기준

2026-12-01 도쿄 리전 `describe-instance-types`와 `describe-instance-type-offerings`를 조회했다. 세 유형 모두 리전 제공 목록에 있으나 특정 AZ의 실제 용량 확보를 의미하지 않는다. 아래 Pod 수는 일반 IPv4 비-prefix 산식의 이론값으로 실제 `maxPods`와 다를 수 있다.

| 후보 | vCPU | 메모리 | ENI × ENI당 IPv4 | Pod 이론값 |
| --- | --- | --- | --- | --- |
| `m7i.large` | 2 | 8 GiB | 3 × 10 | 3 × (10 − 1) + 2 = 29 |
| `m7i.xlarge` | 4 | 16 GiB | 4 × 15 | 4 × (15 − 1) + 2 = 58 |
| `m7i.2xlarge` | 8 | 32 GiB | 4 × 15 | 4 × (15 − 1) + 2 = 58 |

초기 검토 후보는 `m7i.xlarge` 한 대다. `large`보다 CPU와 메모리에 여유가 있고, `2xlarge`와 기본 IP 산식의 Pod 이론값이 같다. 가격·실제 requests와 함께 판정하며, 이 비교는 한 대가 모든 구성요소를 수용한다는 결론이 아니다. [EC2 인스턴스 유형](https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instance-types.html)

예를 들어 4 vCPU·16 GiB 노드에서 kubelet·OS에 CPU 0.6 vCPU와 메모리 0.6 GiB가 예약되고 다른 예약이 없다고 가정하면 allocatable은 3.4 vCPU·15.4 GiB다. 여기에 시스템·앱 requests 합계가 각각 2 vCPU·10 GiB라면 여유는 1.4 vCPU·5.4 GiB다. 이 수치는 계산 방법을 보여 주는 가상 입력이며 실제 설정·실측치가 아니다.

검증 시에는 노드의 capacity·allocatable·`maxPods`, 모든 namespace의 requests 및 DaemonSet·실제 Pod 수를 수집한다. 대상 subnet의 가용 IP와 추가 노드용 IP를 대조하고, 배포·확장 시 Pending·eviction, DNS 및 노드 교체 시 서비스와 관측 중단을 기록한다. 서비스와 플랫폼의 requests가 작성되지 않은 현재 저장소에서는 수치 판정을 완료할 수 없다.

## 남은 작업

도쿄 이외의 GPU 실행 리전을 선택하면 해당 리전의 애드온·AMI 가용성도 확인한다. 각 컨트롤러 릴리스와 Kubernetes의 호환 범위·지원 종료일을 근거와 함께 고정하고, 실제 requests와 인스턴스별 CPU·메모리·Pod/IP 수치를 채운다. 이슈 #42는 미완료 상태다.
