#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/infra/terraform"

AWS_REGION="${AWS_REGION:-us-east-1}"
ROOT_DOMAIN="${ROOT_DOMAIN:-tcfix.me}"
SUBDOMAIN="${SUBDOMAIN:-meals}"
GOOGLE_API_KEY="${GOOGLE_API_KEY:-}"
ZIP_PATH="${ZIP_PATH:-$ROOT_DIR/build/lambda/google-sheets-proxy.zip}"
PURGE_LOCAL_STATE="${PURGE_LOCAL_STATE:-false}"

if ! command -v terraform >/dev/null 2>&1; then
  echo "terraform is required."
  exit 1
fi

TEMP_ZIP_CREATED="false"
if [[ ! -f "$ZIP_PATH" ]]; then
  mkdir -p "$(dirname "$ZIP_PATH")"
  if ! command -v zip >/dev/null 2>&1; then
    echo "zip is required when ZIP_PATH does not exist."
    exit 1
  fi
  zip -j "$ZIP_PATH" "$ROOT_DIR/backend/google_sheets_proxy.py" >/dev/null
  TEMP_ZIP_CREATED="true"
fi

pushd "$TERRAFORM_DIR" >/dev/null
terraform init -upgrade
terraform destroy -auto-approve \
  -var "region=$AWS_REGION" \
  -var "root_domain=$ROOT_DOMAIN" \
  -var "subdomain=$SUBDOMAIN" \
  -var "google_api_key=$GOOGLE_API_KEY" \
  -var "lambda_zip_path=$ZIP_PATH"
popd >/dev/null

if [[ "$TEMP_ZIP_CREATED" == "true" ]]; then
  rm -f "$ZIP_PATH"
fi

if [[ "$PURGE_LOCAL_STATE" == "true" ]]; then
  rm -rf "$TERRAFORM_DIR/.terraform" \
    "$TERRAFORM_DIR/.terraform.lock.hcl" \
    "$TERRAFORM_DIR/terraform.tfstate" \
    "$TERRAFORM_DIR/terraform.tfstate.backup"
fi

rm -f "$ROOT_DIR/build/lambda/google-sheets-proxy.zip"

echo "Destroy complete. AWS resources removed."
