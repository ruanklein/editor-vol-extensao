#!/usr/bin/env sh

set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO_ROOT=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)

VERSION="${1:-}"
OUTPUT_DIR="${2:-$REPO_ROOT/dist}"
EXTENSION_NAME="editor-vol-extensao"

if [ -n "$VERSION" ]; then
  ARCHIVE_NAME="$EXTENSION_NAME-$VERSION.zip"
else
  ARCHIVE_NAME="$EXTENSION_NAME.zip"
fi

STAGING_DIR=$(mktemp -d)
cleanup() {
  rm -rf "$STAGING_DIR"
}
trap cleanup EXIT INT TERM

mkdir -p "$OUTPUT_DIR"

rsync -a \
  --exclude '.git/' \
  --exclude '.github/' \
  --exclude 'dist/' \
  --exclude 'scripts/' \
  --exclude 'README.md' \
  --exclude '.gitignore' \
  --exclude '.DS_Store' \
  "$REPO_ROOT/" "$STAGING_DIR/package/"

OUTPUT_PATH="$OUTPUT_DIR/$ARCHIVE_NAME"
rm -f "$OUTPUT_PATH"

(
  cd "$STAGING_DIR/package"
  zip -qr "$OUTPUT_PATH" .
)

printf '%s\n' "$OUTPUT_PATH"