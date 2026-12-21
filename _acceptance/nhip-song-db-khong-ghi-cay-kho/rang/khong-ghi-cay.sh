#!/usr/bin/env bash
# E1 / AC-1 (HT68) — `git status --porcelain --untracked-files=all` trước, trong (mỗi 0,2 giây) và sau lượt
# `node --test scripts/nhip-song-db.test.mjs` như nhau. Chiều đỏ cùng bộ dò: bản tệp test của 94f294878 (trước khi sửa) phải
# bị bắt với dòng `scripts/.nhip-doi-chung-<pid>.mjs`. Cần DATABASE_URL của DB lượt (chạy qua db/db-thu.sh --chay), không có
# thì hook `before` của tệp test không dựng bản đối chứng và phép đo vô nghĩa.
set -uo pipefail
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$goc"
[[ -n "${DATABASE_URL:-}" ]] || { echo "LỆCH AC-1: thiếu DATABASE_URL — chạy qua db/db-thu.sh <tên> --chay" >&2; exit 2; }

BAN_CU=94f294878 # đỉnh origin/main ngay trước HT68
TMPD="$(mktemp -d)"
BAN_CU_TEP="scripts/.ht68-ban-cu-$$.test.mjs"
trap 'rm -rf "$TMPD"; rm -f "$goc/$BAN_CU_TEP"' EXIT

# Hai lớp chụp: git status thường KHÔNG in tệp bị bỏ qua, nên một bản sửa bằng .gitignore (hướng đã loại) vẫn xanh ở lớp
# một; lớp hai thêm --ignored để tệp tạm nằm trong cây bị thấy dù bị bỏ qua. Trừ .acceptance-runs/ (bộ chạy chấm ghi nhật
# ký lượt vào đó trong lúc eval chạy).
chup() {
  git status --porcelain --untracked-files=all
  echo "--- ignored"
  git status --porcelain --ignored --untracked-files=all | grep '^!!' | grep -v '^!! \.acceptance-runs/'
}
# Dấu vết của hai liên kết trong thư mục tạm: bước dọn không được đi theo liên kết mà xoá đích trong kho.
dau_app() { for p in app/node_modules/pg app/.env scripts/lib; do [[ -e "$p" ]] && stat -f '%N %m' "$p" 2>/dev/null || stat -c '%n %Y' "$p" 2>/dev/null || echo "vắng $p"; done; }

# do_cay <tệp test> <nhãn> — chạy tệp, chụp cây trong và sau; ghi dòng lạ vào $TMPD/<nhãn>.la, mã test vào $TMPD/<nhãn>.rc.
do_cay() {
  local tep="$1" nhan="$2" truoc hien lan=0
  truoc="$(chup)"
  : > "$TMPD/$nhan.la"
  node --test --test-concurrency=1 "$tep" > "$TMPD/$nhan.out" 2>&1 &
  local pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    hien="$(chup)"
    lan=$((lan + 1))
    [[ "$hien" != "$truoc" ]] && diff <(printf '%s\n' "$truoc") <(printf '%s\n' "$hien") | grep '^[<>]' >> "$TMPD/$nhan.la"
    sleep 0.2
  done
  wait "$pid"; echo $? > "$TMPD/$nhan.rc"
  hien="$(chup)"
  [[ "$hien" != "$truoc" ]] && diff <(printf '%s\n' "$truoc") <(printf '%s\n' "$hien") | grep '^[<>]' | sed 's/^/sau: /' >> "$TMPD/$nhan.la"
  echo "$lan" > "$TMPD/$nhan.lan"
}

loi=0

# .gitignore không được đổi so với bản trước HT68 (hướng bỏ qua tệp đã loại ở thiết kế).
if ! git diff --quiet "$BAN_CU" -- .gitignore; then
  git diff "$BAN_CU" -- .gitignore | head -20; echo "LỆCH AC-1: .gitignore đổi so với $BAN_CU" >&2; loi=1
fi

# Vế một — bản đang chấm.
dau_truoc="$(dau_app)"
do_cay scripts/nhip-song-db.test.mjs moi
dau_sau="$(dau_app)"
if [[ "$dau_truoc" != "$dau_sau" ]]; then
  diff <(printf '%s\n' "$dau_truoc") <(printf '%s\n' "$dau_sau"); echo "LỆCH AC-1: app/node_modules/pg, app/.env hay scripts/lib đổi sau lượt" >&2; loi=1
fi
rc="$(cat "$TMPD/moi.rc")"; lan="$(cat "$TMPD/moi.lan")"
echo "bản đang chấm: test thoát $rc · $lan lần chụp trong lúc chạy"
if [[ "$rc" != 0 ]]; then
  tail -40 "$TMPD/moi.out"; echo "LỆCH AC-1: node --test scripts/nhip-song-db.test.mjs thoát $rc" >&2; loi=1
fi
if [[ "$lan" -lt 5 ]]; then echo "LỆCH AC-1: chỉ $lan lần chụp trong lúc chạy (cần ≥ 5)" >&2; loi=1; fi
if [[ -s "$TMPD/moi.la" ]]; then
  sort -u "$TMPD/moi.la"; echo "LỆCH AC-1: cây kho đổi trong hoặc sau lượt chạy" >&2; loi=1
fi

# Vế hai — chiều đỏ: bản trước khi sửa phải bị bắt. Tệp đặt cạnh tệp thật để import tương đối giải như bản gốc; nó có mặt
# TRƯỚC lần chụp đầu nên không tính là dòng lạ.
git show "$BAN_CU:scripts/nhip-song-db.test.mjs" > "$BAN_CU_TEP"
do_cay "$BAN_CU_TEP" cu
bat="$(grep -E 'scripts/\.nhip-doi-chung-[0-9]+\.mjs' "$TMPD/cu.la" | head -1)"
if [[ -n "$bat" ]]; then
  echo "BẮT ĐƯỢC: $bat"
else
  tail -20 "$TMPD/cu.out"; echo "LỆCH AC-1: bộ dò không thấy tệp đối chứng của bản cũ ($BAN_CU)" >&2; loi=1
fi

[[ "$loi" -eq 0 ]] && echo "ĐẠT AC-1"
exit "$loi"
