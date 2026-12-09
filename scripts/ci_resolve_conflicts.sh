#!/usr/bin/env bash
# Gỡ xung đột khi job refresh rebase commit dữ liệu của bot lên main (09/12/2026).
# Gọi trong lúc `git pull --rebase` đang dừng vì xung đột. Thoát 0 = đã gỡ xong và
# `git rebase --continue` thành công; khác 0 = đã abort rebase, job phải dừng.
#
# Nguyên tắc: không bao giờ ghi đè thay đổi người khác đã đưa lên main.
# - File bị xung đột: giữ bản trên main (trong rebase, "--ours" là main). Phần mới
#   của bot ở riêng các file này bỏ lượt này; lượt chạy sau tải lại.
# - Xung đột chạm dữ liệu công khai: dựng lại file dẫn xuất từ raw đã gộp để
#   *-public-data.* và xd-policy.js khớp nhau.
# - Luôn dựng lại mã phiên bản trang, chạy lại unittest; test lỗi thì abort.
set -uo pipefail

abort() { echo "$1"; git rebase --abort || true; exit 1; }

conflicted=$(git diff --name-only --diff-filter=U)
[ -n "$conflicted" ] || abort 'Rebase dừng nhưng không có file xung đột, dừng để kiểm tra tay.'

data_conflicts=$(echo "$conflicted" | grep -vE '\.html$|^data/site-release\.json$' || true)
if [ -n "$data_conflicts" ]; then
  echo "::warning::Giữ bản trên main cho file dữ liệu bị xung đột (bot bỏ phần mới của các file này lượt này):"
  echo "$data_conflicts" | sed 's/^/  - /'
fi

# shellcheck disable=SC2086
git checkout --ours -- $conflicted || abort 'Không lấy được bản trên main cho file xung đột.'
# shellcheck disable=SC2086
git add -- $conflicted

rebuilt=()
if echo "$data_conflicts" | grep -qE '^data/raw/public/|^data/[a-z-]+-public-data\.(js|json)$'; then
  python scripts/build_sector_public.py || abort 'build_sector_public.py lỗi khi dựng lại sau xung đột.'
  rebuilt+=('data/*-public-data.js' 'data/*-public-data.json')
fi
if echo "$data_conflicts" | grep -qE '^data/raw/public/|^data/construction-public-data\.json$|^data/construction/policy\.json$'; then
  python scripts/build_construction_policy.py || abort 'build_construction_policy.py lỗi khi dựng lại sau xung đột.'
  rebuilt+=('data/xd-policy.js')
fi

python scripts/prepare_release.py --version "$(date -u +%Y%m%dT%H%M%SZ)-data" || abort 'prepare_release.py lỗi sau xung đột.'
git add -A -- '*.html' data/site-release.json "${rebuilt[@]}"

if [ -n "$data_conflicts" ]; then
  python -m unittest discover -s tests -q || abort 'Test lỗi sau khi gỡ xung đột, dừng để không publish dữ liệu sai.'
  # Một số test dựng lại file policy (đổi as_of); trả cây làm việc về đúng bản đã stage.
  git checkout -- . || abort 'Không dọn được thay đổi do test sinh ra.'
fi

# Còn file chưa gỡ (vd. dựng lại sinh xung đột mới) thì dừng.
[ -z "$(git diff --name-only --diff-filter=U)" ] || abort 'Còn xung đột sau khi dựng lại, dừng.'
GIT_EDITOR=true git rebase --continue || abort 'git rebase --continue lỗi.'
