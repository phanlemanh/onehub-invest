# chung.sh — phần chung của các lệnh đo ZC25 (nạp bằng `source`, không chạy riêng). Đặt: R gốc kho · T thư mục tạm · GOC_CU cây của
# commit trước vòng (tệp bọc, bộ nạp, lệnh tải bù cũ) · hàm dat, hong, dem. Không chạm kho làm việc, không mạng.
R="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"; cd "$R" || exit 2
COMMIT_CU=40ac6d3e48763de6fe45d90e386d4bb6758efed0
T=$(mktemp -d "${TMPDIR:-/tmp}/zc25.XXXXXX") || exit 2
T=$(cd "$T" && pwd -P); trap 'rm -rf "$T"' EXIT
GOC_CU="$T/cu"; export ZC25_GOC="$GOC_CU" TMPDIR="$T" # mọi bản sao nằm trong T nên bị xoá cùng T, kể cả khi lượt bị cắt
FAIL=0
dat() { echo "PASS $*"; }
hong() { echo "FAIL $*"; FAIL=1; }
dem() { sed -n "s/^ℹ $2 //p" "$1" | tail -1; }
lay_cay_cu() {
  git cat-file -e "$COMMIT_CU^{commit}" 2>/dev/null || { echo "thiếu commit gốc $COMMIT_CU trong bản clone này"; exit 2; }
  mkdir -p "$GOC_CU" && git archive "$COMMIT_CU" scripts pipeline collector/docs collector/contract _acceptance/s03-tai-bu-anh-bai-cu | tar -x -C "$GOC_CU" || { echo "không lấy được cây của commit gốc"; exit 2; }
}
# chep_cay <đích>: bản sao phần mã cần cho bản phá, từ cây đang chấm
chep_cay() { mkdir -p "$1" && git ls-files -z -- scripts pipeline collector/docs collector/contract | xargs -0 tar -cf - | tar -x -C "$1"; }
# thay <tệp> <cũ> <mới>: thay đúng một chỗ, khác một chỗ thì hỏng
thay() { python3 - "$@" <<'PY'
import sys
p, a, b = sys.argv[1:]
s = open(p, encoding="utf-8").read()
if s.count(a) != 1: sys.exit(f"bản phá: mẫu có {s.count(a)} chỗ, cần 1: {a[:80]}")
open(p, "w", encoding="utf-8").write(s.replace(a, b))
PY
}
