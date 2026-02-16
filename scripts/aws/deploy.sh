#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TERRAFORM_DIR="$ROOT_DIR/infra/terraform"
BUILD_DIR="$ROOT_DIR/build/lambda"
ZIP_PATH="$BUILD_DIR/google-sheets-proxy.zip"

AWS_REGION="${AWS_REGION:-us-east-1}"
ROOT_DOMAIN="${ROOT_DOMAIN:-tcfix.me}"
SUBDOMAIN="${SUBDOMAIN:-meals}"
GOOGLE_API_KEY="${GOOGLE_API_KEY:-}"

if ! command -v terraform >/dev/null 2>&1; then
  echo "terraform is required."
  exit 1
fi

if ! command -v zip >/dev/null 2>&1; then
  echo "zip is required."
  exit 1
fi

mkdir -p "$BUILD_DIR"
rm -f "$ZIP_PATH"
zip -j "$ZIP_PATH" "$ROOT_DIR/backend/google_sheets_proxy.py" >/dev/null

echo "Packaged lambda: $ZIP_PATH"

pushd "$TERRAFORM_DIR" >/dev/null
terraform init -upgrade
terraform apply -auto-approve \
  -var "region=$AWS_REGION" \
  -var "root_domain=$ROOT_DOMAIN" \
  -var "subdomain=$SUBDOMAIN" \
  -var "google_api_key=$GOOGLE_API_KEY" \
  -var "lambda_zip_path=$ZIP_PATH"

echo
echo "Deployment complete."
echo "Custom domain: https://${SUBDOMAIN}.${ROOT_DOMAIN}"
terraform output
popd >/dev/null
