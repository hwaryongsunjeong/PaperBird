resource "aws_eks_access_entry" "admin" {
  cluster_name  = aws_eks_cluster.paperbird.name
  principal_arn = data.aws_ssm_parameter.eks_roles["admin"].value
  type          = "STANDARD"
}

resource "aws_eks_access_policy_association" "admin" {
  cluster_name  = aws_eks_cluster.paperbird.name
  principal_arn = aws_eks_access_entry.admin.principal_arn
  policy_arn    = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy"
  access_scope {
    type = "cluster"
  }
}

resource "aws_eks_access_entry" "terraform_apply" {
  cluster_name  = aws_eks_cluster.paperbird.name
  principal_arn = "arn:aws:iam::${var.expected_account_id}:role/paperbird-terraform-apply"
  type          = "STANDARD"
}

resource "aws_eks_access_entry" "developer" {
  cluster_name      = aws_eks_cluster.paperbird.name
  principal_arn     = data.aws_ssm_parameter.eks_roles["developer"].value
  kubernetes_groups = ["paperbird-developers"]
  type              = "STANDARD"
}

resource "aws_eks_access_entry" "terraform_plan" {
  cluster_name      = aws_eks_cluster.paperbird.name
  principal_arn     = "arn:aws:iam::${var.expected_account_id}:role/paperbird-terraform-plan"
  kubernetes_groups = ["paperbird-terraform-plan"]
  type              = "STANDARD"
}

resource "aws_eks_access_policy_association" "terraform_apply" {
  cluster_name  = aws_eks_cluster.paperbird.name
  principal_arn = aws_eks_access_entry.terraform_apply.principal_arn
  policy_arn    = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy"
  access_scope {
    type = "cluster"
  }
}

resource "aws_eks_pod_identity_association" "load_balancer_controller" {
  cluster_name    = aws_eks_cluster.paperbird.name
  namespace       = "kube-system"
  service_account = "aws-load-balancer-controller"
  role_arn        = data.aws_ssm_parameter.eks_roles["lbc"].value
}
