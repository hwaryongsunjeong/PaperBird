output "target" {
  description = "민감하지 않은 root 대상 정보"
  value = {
    root        = "foundation"
    environment = var.environment
    region      = var.aws_region
  }
}

output "web_ecr_repository_url" {
  description = "웹 이미지 ECR 저장소 URL"
  value       = aws_ecr_repository.web.repository_url
}

output "github_web_ecr_role_arn" {
  description = "GitHub Actions의 웹 이미지 게시 역할 ARN"
  value       = aws_iam_role.github_web_ecr.arn
}
