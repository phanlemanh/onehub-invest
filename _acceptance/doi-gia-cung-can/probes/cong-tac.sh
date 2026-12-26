#!/usr/bin/env bash
# GT6 E1 (AC-1): công tắc gom-tin:doi-gia. Trên BẢN CHÉP DB máy thu, đã áp 176, hai tầng bật:
#   đường chuẩn = transform-zalo của origin/main (GT5, worktree tạm, ghi sha) → chụp S1 (băm tập bài mỗi offer_id, giá, đếm lịch sử giá);
#   nhánh, GT6 vắng → S2 = S1; dòng bat rồi dòng tat (mới nhất) → S3 = S1;
#   đột biến đọc dòng công tắc CŨ NHẤT (bản nhân) → khác S1 (bắt được), ghim mã hai dòng công tắc;
#   hai tầng tắt + GT6 bật: nhánh = đường chuẩn hai tầng tắt (S5 = S6);
#   cả hai bật (dòng mới nhất) → khác S1 và ít tin hơn (đối chứng dương, in số tin trước/sau).
# Đỉnh hai DB: bản chép + một bản nhân cho ca đột biến (xoá xong mới đi tiếp). Dọn trong trap EXIT; sót thì sổ DB thử (dung-thu.sh).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/doi-gia-cung-can/probes/dung-thu.sh
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
D=$GT6_DB; RA="$(mktemp -d)"; WT="$(mktemp -d)/main"; HAU="${GT6_HAU:-$$}"; BASE=oneinvest_gt6_ct_$HAU; DA=${BASE}_a
cay_rieng CAY || exit 2
F1=$CAY/pipeline/lib/gom-tin.mjs; F2=$CAY/pipeline/transform-zalo.mjs; B1="$(mktemp)"; cp "$F1" "$B1"
don() { rm -f "$B1"; rm -rf "$RA"; cay_rieng_go "$CAY"; git worktree remove --force "$WT" >/dev/null 2>&1 || true; for t in $BASE $DA; do node $D xoa --cho 300 $t >/dev/null || true; done; }
trap don EXIT; trap 'exit 130' INT TERM
RC=0; dbu() { DATABASE_URL="$(U "$1")" node $D "${@:2}"; }

SHA="$(git rev-parse origin/main)"; echo "đường chuẩn: origin/main $SHA"
git worktree add --detach "$WT" "$SHA" >/dev/null 2>&1 || { echo "ĐỎ: không dựng được worktree tạm"; exit 2; }
# GT17 AC-10 đổi chính chặng hai tầng (bài đăng lại đúng bộ ảnh cũ là một tin), nên đường chuẩn mang đúng hai tệp ấy của nhánh; phần còn lại là main.
for f in gom-tin-hai-tang.mjs bai-anh-thanh-tin.mjs; do cp "$ROOT/pipeline/lib/$f" "$WT/pipeline/lib/$f" || { echo "ĐỎ: không chép được $f vào đường chuẩn"; exit 2; }; done
echo "  đường chuẩn mang của nhánh: $(git -C "$WT" diff --name-only | tr '\n' ' ')"
ln -s "$(readlink "$ROOT/pipeline/node_modules" 2>/dev/null || echo "$ROOT/pipeline/node_modules")" "$WT/pipeline/node_modules"
dung_thu $BASE || { echo "ĐỎ: không chép được DB thử"; exit 2; }
dbu $BASE ap db/migrations/176_doi_gia_cung_can.sql || exit 2
[ "$(dbu $BASE dem-cong-tac doi-gia)" = 0 ] || { echo "ĐỎ: bản chép đã có dòng gom-tin:doi-gia — ca «vắng» không đo được"; exit 2; }
dbu $BASE cong-tac gom bat "gt6 e1 hai tang bat"
chay_tz $BASE "$WT/pipeline/transform-zalo.mjs" "$RA/log-s1.txt" || exit 1; dbu $BASE chup "$RA/s1.json"
echo "== GT6 vắng"; chay_tz $BASE "$F2" "$RA/log-s2.txt" || exit 1; dbu $BASE chup "$RA/s2.json"; node $D so-sanh "$RA/s1.json" "$RA/s2.json" bang || RC=1
echo "== dòng mới nhất bat=false"
CU="$(dbu $BASE cong-tac doi-gia bat "dong cu")"; MOI="$(dbu $BASE cong-tac doi-gia tat "dong moi nhat")"; echo "  $CU"; echo "  $MOI"
chay_tz $BASE "$F2" "$RA/log-s3.txt" || exit 1; dbu $BASE chup "$RA/s3.json"; node $D so-sanh "$RA/s1.json" "$RA/s3.json" bang || RC=1
echo "== chiều đỏ: đột biến đọc dòng công tắc cũ nhất (bản nhân)"
node $D nhan $BASE $DA >/dev/null || { echo "ĐỎ: không nhân được $DA"; exit 2; }
python3 - "$F1" <<'PY' || { echo "ĐỎ: không cấy được đột biến (neo lệch)"; exit 2; }
import sys; p=sys.argv[1]; L=open(p).read().split("\n")
i=[k for k,l in enumerate(L) if l.startswith("const SQL_DOI_GIA") and "ORDER BY id DESC LIMIT 1" in l]; assert len(i)==1
L[i[0]]=L[i[0]].replace("ORDER BY id DESC LIMIT 1","ORDER BY id ASC LIMIT 1"); open(p,"w").write("\n".join(L))
PY
chay_tz $DA "$F2" "$RA/log-sa.txt" || { cp "$B1" "$F1"; exit 1; }; cp "$B1" "$F1"
dbu $DA chup "$RA/sa.json" || { echo "ĐỎ: chụp bản đột biến lỗi — chiều đỏ không đo được"; exit 2; }
if node $D so-sanh "$RA/s1.json" "$RA/sa.json" bang >"$RA/a.txt"; then cat "$RA/a.txt"; echo "ĐỎ: thước mù — đột biến đọc dòng cũ nhất không bị bắt"; RC=1
elif ! grep -q "^ĐỎ: khác đường chuẩn" "$RA/a.txt" || ! grep -q "^đổi giá (GT6): BẬT" "$RA/log-sa.txt"; then
  cat "$RA/a.txt"; echo "ĐỎ: chiều đỏ thoát khác 0 mà không vì đột biến (thiếu dòng «khác đường chuẩn» hoặc lượt đột biến không bật GT6)"; RC=1
else echo "  lượt đột biến: $(grep "^đổi giá (GT6): BẬT" "$RA/log-sa.txt") — đọc ${CU#*: }, không phải dòng mới nhất ${MOI#*: }"
  grep "^ĐỎ: khác đường chuẩn" "$RA/a.txt" | sed "s/^ĐỎ/đạt (đột biến bị bắt)/"; fi
node $D xoa $DA >/dev/null || { echo "ĐỎ: không xoá được $DA"; exit 2; }
echo "== GT6 bật mà hai tầng tắt"
dbu $BASE cong-tac gom tat "gt6 e1 hai tang tat"; dbu $BASE cong-tac doi-gia bat "bat khi hai tang tat"
chay_tz $BASE "$WT/pipeline/transform-zalo.mjs" "$RA/log-s5.txt" || exit 1; dbu $BASE chup "$RA/s5.json"
chay_tz $BASE "$F2" "$RA/log-s6.txt" || exit 1; dbu $BASE chup "$RA/s6.json"; node $D so-sanh "$RA/s5.json" "$RA/s6.json" bang || RC=1
echo "== cả hai bật (đối chứng dương)"
dbu $BASE cong-tac gom bat "gt6 e1 ca hai bat"
chay_tz $BASE "$F2" "$RA/log-s7.txt" || exit 1; dbu $BASE chup "$RA/s7.json"; node $D so-sanh "$RA/s1.json" "$RA/s7.json" khac || RC=1
N1=$(node -e 'console.log(Object.keys(require(process.argv[1])).length)' "$RA/s1.json"); N7=$(node -e 'console.log(Object.keys(require(process.argv[1])).length)' "$RA/s7.json")
echo "  số tin S03 sống: đường chuẩn GT5 $N1 → cả hai bật $N7"
[ "$N7" -lt "$N1" ] || { echo "ĐỎ: cả hai bật mà số tin không giảm (khoá GT6 không có tác dụng)"; RC=1; }
[ $RC = 0 ] && echo "XANH: cong-tac" || echo "ĐỎ: cong-tac"
exit $RC
