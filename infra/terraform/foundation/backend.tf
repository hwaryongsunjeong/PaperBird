terraform {
  backend "s3" {
    key          = "prod/foundation/terraform.tfstate"
    region       = "ap-northeast-1"
    encrypt      = true
    use_lockfile = true
  }
}
