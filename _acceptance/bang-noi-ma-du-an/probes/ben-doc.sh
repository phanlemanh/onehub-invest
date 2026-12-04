#!/usr/bin/env bash
# E7 (AC-7): đầu ra các bên đọc bằng nhau trước áp, sau áp, sau đảo.
#   Phần 1 (một giao dịch ROLLBACK trên bản chép): năm view, napS16TheoKhu và bản đồ bí danh toà S09, S08 bằng SQL của probe.
#   Phần 2 (bên đọc THẬT, finding vòng 1): dung() của danh-ba-vat-the.mjs, gọi luôn buocS09DanhBa của lib/s09-dung.mjs, chạy trên bản
#   chép DB máy thu dùng một lần cho từng mốc. Lệnh dựng vật thể tự COMMIT nên không bọc được trong giao dịch lùi. Ba mốc phải bằng
#   nhau về GIÁ TRỊ (S4 vòng 3): bản đồ bí danh khoá → đích bên đọc đọc vào, phần chênh dung() ghi ra trên bảng vật thể, cùng tóm tắt
#   số đếm. Chiều đỏ: ở mốc áp, trỏ một bí danh toà S09 sang đích của bí danh toà S09 khác (số bí danh giữ nguyên) thì ĐẦU RA của
#   dung() (phần chênh ghi ra hay tóm tắt) khác — không tính băm bảng bí danh probe tự sửa.
source "$(dirname "${BASH_SOURCE[0]}")/_chung.sh"
chay_db e7 pipeline node scripts/noi-du-an-nguon-that.mjs ben-doc
LOG="$(mktemp -t da3-e7)"; trap 'rm -f "$LOG"' EXIT
if chay_db e7do pipeline node scripts/noi-du-an-nguon-that.mjs ben-doc --cay-do >"$LOG" 2>&1; then
  cat "$LOG"; echo "ĐỎ: cấy bí danh S09 dạng toà mà phép so bản đồ bí danh không đỏ"; exit 1
fi
grep -q 'LỆCH bên đọc bi-danh-toa-S09 (SQL)' "$LOG" || { tail -20 "$LOG"; echo "ĐỎ: chiều đỏ không gọi tên bản đồ bí danh toà S09"; exit 1; }
echo "chiều đỏ phần 1: cấy bí danh S09 dạng toà → phép so bản đồ bí danh toà S09 đỏ"

# Phần 2: bên đọc thật trên bản chép riêng từng mốc. So GIÁ TRỊ (S4 vòng 3): dòng GIA_TRI = băm có sắp xếp bản đồ bí danh toà, trục,
# căn S09, S08 mà bên đọc đọc (khoá → đích) và băm phần chênh do dung() ghi trên các bảng vật thể; dòng TOM_TAT (số đếm) so thêm.
chay_moc() { # chay_moc <mốc> [--cay-do] → in hai dòng GIA_TRI và TOM_TAT
  local moc="$1"; shift
  local t="oneinvest_suite_da3_e7_${moc}_$$" ra
  bash "$DB_THU" "$t" >/dev/null
  ra="$(cd "$ROOT/pipeline" && DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$t" \
    node scripts/noi-du-an-nguon-that.mjs ben-doc-that --moc "$moc" "$@" 2>&1)" || { bash "$DB_THU" "$t" --xoa >/dev/null 2>&1; echo "$ra" >&2; return 1; }
  bash "$DB_THU" "$t" --xoa >/dev/null 2>&1 || true
  echo "$ra" | grep -E '^(GIA_TRI|TOM_TAT) ' | head -2
}
R0="$(chay_moc truoc)" || { echo "ĐỎ: bên đọc thật lỗi ở mốc trước áp"; exit 1; }
R1="$(chay_moc ap)" || { echo "ĐỎ: bên đọc thật lỗi ở mốc sau áp"; exit 1; }
R2="$(chay_moc dao)" || { echo "ĐỎ: bên đọc thật lỗi ở mốc sau đảo"; exit 1; }
gt() { echo "$1" | grep '^GIA_TRI ' | sed 's/^GIA_TRI //'; }
tt() { echo "$1" | grep '^TOM_TAT ' | sed 's/^TOM_TAT //'; }
[ -n "$(gt "$R0")" ] && [ -n "$(tt "$R0")" ] || { echo "ĐỎ: không đọc được GIA_TRI hay TOM_TAT của dung()"; exit 1; }
echo "giá trị trước áp: $(gt "$R0" | cut -c1-400)"
for p in R1 R2; do
  v="${!p}"; if [ "$p" = R1 ]; then nhan="sau áp"; else nhan="sau đảo"; fi
  [ "$(gt "$v")" = "$(gt "$R0")" ] || { echo "$nhan: $(gt "$v" | cut -c1-400)"; echo "LỆCH bên đọc danh-ba-vat-the + s09-dung (giá trị) $nhan"; exit 1; }
  [ "$(tt "$v")" = "$(tt "$R0")" ] || { echo "LỆCH bên đọc danh-ba-vat-the + s09-dung (tóm tắt số đếm) $nhan"; exit 1; }
done
echo "bằng danh-ba-vat-the + s09-dung (giá trị đọc vào, giá trị ghi ra, tóm tắt) ở ba mốc"
RD="$(chay_moc ap --cay-do)" || { echo "ĐỎ: bên đọc thật lỗi ở mốc chiều đỏ"; exit 1; }
# Chiều đỏ đo ĐẦU RA của bên đọc (review vòng 4): phần chênh dung() ghi trên bảng vật thể (dauRa) hay tóm tắt số đếm — KHÔNG đo băm
# bảng bí danh mà chính probe vừa sửa (biDanh), vì băm ấy đổi bất kể bên đọc có đọc bí danh hay không.
dr() { echo "$1" | grep '^GIA_TRI ' | sed 's/^GIA_TRI //' | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.stringify(JSON.parse(s).dauRa)))'; }
[ -n "$(dr "$R0")" ] && [ -n "$(dr "$RD")" ] || { echo "ĐỎ: không đọc được dauRa của dung()"; exit 1; }
if [ "$(dr "$RD")" = "$(dr "$R0")" ] && [ "$(tt "$RD")" = "$(tt "$R0")" ]; then
  echo "dauRa chiều đỏ: $(dr "$RD" | cut -c1-400)"
  echo "ĐỎ: nghỉ một bí danh toà S09 dung() đang dùng mà đầu ra dung() (phần chênh ghi ra, tóm tắt) không đổi — phép so đầu ra không phân biệt"; exit 1
fi
if [ "$(dr "$RD")" != "$(dr "$R0")" ]; then ra="phần chênh dung() ghi ra khác"; else ra="phần chênh ghi ra không đổi"; fi
if [ "$(tt "$RD")" = "$(tt "$R0")" ]; then dem="tóm tắt số đếm KHÔNG đổi"; else dem="tóm tắt số đếm khác"; fi
echo "chiều đỏ phần 2: trỏ một bí danh toà S09 sang đích khác (số bí danh giữ nguyên) → đầu ra bên đọc đổi: $ra; $dem"
