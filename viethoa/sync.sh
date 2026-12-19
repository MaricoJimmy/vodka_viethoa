#!/usr/bin/env bash
# Dùng: bash viethoa/sync.sh v0.8.1
# Tạo commit merge = nguyên cây thư mục của upstream + file của bản Việt hóa + viethoa/apply.mjs.
set -euo pipefail
tag=$1
ref=refs/upstream/$tag
OURS=(viethoa launcher/src/viethoa.css launcher/src/locales/vi.ts .github/workflows/sync-release.yml)

git fetch --no-tags https://github.com/skuza-oss/vodka.git "refs/tags/$tag:$ref"
if git merge-base --is-ancestor "$ref" HEAD; then echo "$tag đã được gộp."; exit 0; fi
git diff --quiet HEAD || { echo "Còn thay đổi chưa commit."; exit 1; }
# Dựng cây đích trong index tạm: upstream + các file của mình.
index=$(git rev-parse --git-dir)/viethoa-index
GIT_INDEX_FILE=$index git read-tree "$ref"
git ls-tree -r HEAD -- "${OURS[@]}" | GIT_INDEX_FILE=$index git update-index --index-info
tree=$(GIT_INDEX_FILE=$index git write-tree)
rm -f "$index"
git merge -q -s ours --no-commit "$ref"
git read-tree -m -u HEAD "$tree"
node viethoa/apply.mjs
git add -u
git commit -q -m "Merge upstream $tag"
