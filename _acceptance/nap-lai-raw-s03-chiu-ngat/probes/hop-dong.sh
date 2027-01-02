#!/usr/bin/env bash
# hop-dong.sh — ZC25 AC-9: điều 7 của «Quy tắc tiêu thụ» nói luật mới và số đúng; không chữ nào ngoài điều 7 đổi. Thoát 0 đạt · 1 đỏ.
set -uo pipefail
source "$(dirname "$0")/chung.sh"
lay_cay_cu
cat > "$T/kiem.py" <<'PY'
import re, sys
moi, cu = (open(p, encoding="utf-8").read() for p in sys.argv[1:3])
def cat(s):
    i = s.find("7. **Nạp lại stg")
    if i < 0: sys.exit("không thấy điều 7")
    m = re.search(r"\n(?! {3}\S)", s[i:])  # điều 7 đứng cuối tệp: hết ở dòng đầu không thụt ba dấu cách
    j = i + m.start() + 1 if m else len(s)
    return s[:i], re.sub(r"\s+", " ", s[i:j]), s[j:]
a, d, b = cat(moi); ca, cd, cb = cat(cu)
loi = [f"thiếu «{x}»" for x in (
    "thứ tự nạp không quan trọng khi các bản thu của một bài có cùng bộ link ảnh",
    "Ảnh tải được không bị bản lỗi nạp sau thay",
    "35 bản bù tính tới 30/12, trong đó 5 bản của 21–25/11 mang tên NGÀY ĐĂNG, 30 bản sau mang tên giờ chạy",
    "tai-bu-anh-2511", "`finishedAt` sớm nhất, bằng giờ thì mã nhỏ hơn; bài đang trống `captured_at` thì giữ mã cũ",
    "KHÔNG phải lời cho nạp lại từ đầu trên DB máy thu", "pipeline/lib/gop-anh-bai.mjs") if x not in d]
loi += [f"còn câu cũ «{x}»" for x in ("sapXepReplay", "phase CUỐI", "phải nạp SAU CHÓT") if x in d]
if (a, b) != (ca, cb): loi.append("chữ ngoài điều 7 khác commit gốc")
print("; ".join(loi)); sys.exit(1 if loi else 0)
PY
DC=collector/docs/DATA-CONTRACT.md; CU="$GOC_CU/$DC"
ra=$(python3 "$T/kiem.py" "$DC" "$CU") && dat "điều 7 có luật mới và số 35; chữ ngoài điều 7 và schemaVersion bằng commit gốc" || hong "điều 7: $ra"
do_ban() { local ra; if ra=$(python3 "$T/kiem.py" "$T/pha.md" "$CU"); then hong "chiều đỏ: $1 mà vẫn xanh"; elif [[ "$ra" == *"$2"* ]]; then dat "chiều đỏ: $1 → $ra"; else hong "chiều đỏ: $1 đỏ sai câu: $ra"; fi; }
cp "$DC" "$T/pha.md"; thay "$T/pha.md" "35 bản bù tính tới 30/12" "5 bản bù tính tới 30/12" || exit 2; do_ban "ghi 5 bản" "thiếu «35 bản bù"
cp "$CU" "$T/pha.md"; do_ban "giữ câu cũ" "còn câu cũ «sapXepReplay»"
cp "$DC" "$T/pha.md"; printf 'x\n' >> "$T/pha.md"; do_ban "thêm chữ ngoài điều 7" "chữ ngoài điều 7"
exit $FAIL
