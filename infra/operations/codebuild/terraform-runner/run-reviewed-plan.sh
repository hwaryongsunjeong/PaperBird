#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${APPROVED_COMMIT:?}" "${TF_ROOT:?}" "${EXPECTED_ACCOUNT_ID:?}" "${STATE_BUCKET:?}" "${CODEBUILD_BUILD_ID:?}"
[[ "$APPROVED_COMMIT" =~ ^[0-9a-f]{40}$ ]] || { echo 'Invalid commit' >&2; exit 1; }
[[ "$EXPECTED_ACCOUNT_ID" =~ ^[0-9]{12}$ ]] || { echo 'Invalid account' >&2; exit 1; }
case "$TF_ROOT" in foundation|cluster) ;; *) echo 'Invalid Terraform root' >&2; exit 1 ;; esac
[[ "$CODEBUILD_BUILD_ID" =~ ^[a-zA-Z0-9_-]+:[0-9a-f-]{36}$ ]] || { echo 'Invalid build ID' >&2; exit 1; }

repo_dir=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
[[ "$(git -C "$repo_dir" rev-parse HEAD)" == "$APPROVED_COMMIT" ]] || { echo 'Commit mismatch' >&2; exit 1; }
[[ "$(git -C "$repo_dir" status --porcelain)" == '' ]] || { echo 'Source has local changes' >&2; exit 1; }
remote_head=$(git ls-remote https://github.com/hwaryongsunjeong/PaperBird.git refs/heads/develop)
[[ "${remote_head%%[[:space:]]*}" == "$APPROVED_COMMIT" ]] || { echo 'Commit is not the current develop head' >&2; exit 1; }
[[ "$(aws sts get-caller-identity --query Account --output text)" == "$EXPECTED_ACCOUNT_ID" ]] || { echo 'Account mismatch' >&2; exit 1; }

work_dir=$(mktemp -d)
curl --fail --silent --show-error --location https://releases.hashicorp.com/terraform/1.17.2/terraform_1.17.2_linux_amd64.zip --output "$work_dir/terraform.zip"
echo "e6f16b2f0b137ee5729caa8c4e79a3bae4ee261acd198a1fcfa8584a6296605b  $work_dir/terraform.zip" | sha256sum --check >/dev/null
unzip -q "$work_dir/terraform.zip" -d "$work_dir/bin"
export TF_IN_AUTOMATION=1 TF_INPUT=0 TF_VAR_expected_account_id="$EXPECTED_ACCOUNT_ID" TF_DATA_DIR="$work_dir/data"
terraform="$work_dir/bin/terraform"
root="$repo_dir/infra/terraform/$TF_ROOT"
save_failure() {
  local stage="$1" key="plan-diagnostics/$TF_ROOT/${CODEBUILD_BUILD_ID##*:}/$1.log" version
  if version=$(aws s3api put-object --bucket "$STATE_BUCKET" --key "$key" --body "$work_dir/$stage.log" --server-side-encryption AES256 --metadata "commit=$APPROVED_COMMIT,root=$TF_ROOT" --query VersionId --output text); then
    if [[ -n "$version" && "$version" != 'None' && "$version" != 'null' ]]; then
      printf 'Terraform %s failed; diagnostic_key=%s version=%s\n' "$stage" "$key" "$version" >&2
    else
      printf 'Terraform %s failed; diagnostic version missing\n' "$stage" >&2
    fi
  else
    printf 'Terraform %s failed; diagnostic upload failed\n' "$stage" >&2
  fi
  exit 1
}
"$terraform" -chdir="$root" init -no-color -lockfile=readonly -backend-config="bucket=$STATE_BUCKET" -backend-config="allowed_account_ids=[\"$EXPECTED_ACCOUNT_ID\"]" >"$work_dir/init.log" 2>&1 || save_failure init
"$terraform" -chdir="$root" plan -no-color -out="$work_dir/plan.tfplan" >"$work_dir/plan.log" 2>&1 || save_failure plan
plan_sha=$(sha256sum "$work_dir/plan.tfplan" | cut -d ' ' -f 1)
plan_key="plans/$TF_ROOT/${CODEBUILD_BUILD_ID##*:}/plan.tfplan"
version=$(aws s3api put-object --bucket "$STATE_BUCKET" --key "$plan_key" --body "$work_dir/plan.tfplan" --server-side-encryption AES256 --metadata "sha256=$plan_sha,commit=$APPROVED_COMMIT,root=$TF_ROOT" --query VersionId --output text)
[[ -n "$version" && "$version" != 'None' && "$version" != 'null' ]] || { echo 'Plan version missing' >&2; exit 1; }
printf 'commit=%s root=%s plan_sha256=%s key=%s version=%s\n' "$APPROVED_COMMIT" "$TF_ROOT" "$plan_sha" "$plan_key" "$version"
