# cay_rieng <biến đích>: dựng cây mã RIÊNG cho probe cấy đột biến — worktree tạm tách rời ở HEAD, chép thêm mọi tệp pipeline/ đang
# sửa hay chưa theo dõi của cây gọi (chạy trên cây chưa commit vẫn đo đúng mã đang có), nối pipeline/node_modules. Probe chỉ cấy đột
# biến và chạy transform trong cây ấy, không bao giờ ghi vào cây làm việc chung.
# Lý do (S4 vòng 4, 18/12): kit chạy E1, E2–E8, E7, E9, E10 song song; các probe cấy đột biến thẳng vào pipeline/ của cây chung nên
# lượt này đọc phải đột biến của lượt kia (E1 «không cấy được đột biến A (neo lệch)» vì E7 vừa đổi cùng chỗ), và transform của lượt
# kia chạy trên mã đã đột biến. Gỡ: cay_rieng_go <đường> (gọi trong trap EXIT của probe).
cay_rieng() {
  local goc d; goc="$(git rev-parse --show-toplevel)"; d="$(mktemp -d)/cay"
  git -C "$goc" worktree add --detach "$d" HEAD >/dev/null 2>&1 || { echo "ĐỎ: không dựng được cây riêng"; return 2; }
  (cd "$goc" && git ls-files -m -o --exclude-standard -- pipeline | while IFS= read -r t; do mkdir -p "$d/$(dirname "$t")"; cp "$t" "$d/$t"; done)
  ln -s "$(readlink "$goc/pipeline/node_modules" 2>/dev/null || echo "$goc/pipeline/node_modules")" "$d/pipeline/node_modules" 2>/dev/null
  printf -v "$1" '%s' "$d"
}
cay_rieng_go() { [ -n "${1:-}" ] && git worktree remove --force "$1" >/dev/null 2>&1 || true; }
