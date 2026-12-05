# ban-tam.sh — bản tạm của kho để chạy chiều đỏ (bản đột biến) hay bản «trước» (sha main), không chạm cây làm việc.
# ban_tam <ref> → in đường thư mục tạm: git archive <ref> rồi liên kết node_modules của checkout chính (bẫy 6 của AGENTS.md).
# Gọi ở gốc kho. Bên gọi tự xoá thư mục (trap).
GOC_CHINH=/Users/manhphan/dev/onehub-invest
[ -d "$GOC_CHINH/pipeline/node_modules" ] || GOC_CHINH="$HOME/dev/onehub-invest"
ban_tam() {
  local d; d=$(mktemp -d "${TMPDIR:-/tmp}/gt2-ban-tam.XXXXXX") || return 1
  git archive "$1" | tar -x -C "$d" || return 1
  for m in pipeline app agent; do [ -d "$GOC_CHINH/$m/node_modules" ] && ln -s "$GOC_CHINH/$m/node_modules" "$d/$m/node_modules"; done
  echo "$d"
}
