#!/usr/bin/env bash
# GT5 E1 (AC-1): công tắc mặc định tắt. Trên BẢN CHÉP DB máy thu:
#   đường chuẩn = transform-zalo chạy từ sha origin/main (worktree tạm) → chụp S1;
#   nhánh, công tắc vắng → S2 = S1; thêm dòng bat=true rồi dòng bat=false (mới nhất) → S3 = S1;
#   bản nhân + dòng bat=true mới nhất → khác S1 (đối chứng dương, in số tin trước/sau);
#   hai đột biến trên bản nhân (đọc dòng công tắc cũ nhất · bộ tìm mã mới chạy cả khi tắt) → phải khác S1 (bắt được), ghim offer_id.
# Đầu ra trạng thái để duong-noi.sh dùng tiếp: GT5_GIU=1 thì giữ DB oneinvest_gt5_bat_<hậu tố> và bản chụp ở $GT5_RA.
# Tên DB thử mang hậu tố GT5_HAU (vắng thì mã tiến trình): kit chạy E1, E7, E9 song song, mỗi eval gọi lại tệp này (S4 vòng 3:
# hai lượt cùng tên oneinvest_gt5_ct xoá DB của nhau).
# Sự cố 18/12 (E9 vòng 4 trên Mac mini): bản cũ nhân $BASE thành ba bản cùng lúc (_a, _b, bat) — bốn bản 7G, ổ DB đầy, DB máy thu
# sập, bước dọn không chạy vì mất kết nối. Nay: $BASE là bản mẫu; mỗi ca nhân MỘT bản làm việc, chạy, xoá xong mới tới ca kế
# (đỉnh hai bản: mẫu + một bản làm việc); ca đối chứng dương dùng chính $BASE đổi tên thành $BAT, không nhân thêm. Mỗi lần chép
# kiểm ổ còn ≥ 2 lần cỡ DB nguồn (gt5-db.mjs du-cho). Dọn: trap EXIT (kể cả INT/TERM) xoá có chờ tới 5 phút khi DB không nhận
# kết nối; còn sót thì DB nằm trong sổ ~/.local/share/onehub/gt5-db-thu và lượt probe kế quét xoá (dung-thu.sh).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
D=_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs; DB_CAY=_acceptance/khoa-gom-hai-tang/probes/gt5-cay-dot-bien.mjs  # HT89: neo khớp đúng một chỗ, không neo vào dòng import
. _acceptance/khoa-gom-hai-tang/probes/dung-thu.sh  # dung_thu: nguồn chép theo GT5_NGUON (M5: oneinvest_may_thu)
. _acceptance/khoa-gom-hai-tang/probes/cay-rieng.sh  # mã nhánh chạy và bị cấy đột biến trong cây riêng (S4 vòng 4: E1, E7, E9 song song)
RA="${GT5_RA:-$(mktemp -d)}"; WT="$(mktemp -d)/main"; HAU="${GT5_HAU:-$$}"; BASE=oneinvest_gt5_ct_$HAU; BAT=oneinvest_gt5_bat_$HAU
U() { echo "postgres://oneinvest:oneinvest@localhost:5433/$1"; }
cay_rieng CAY || exit 2
F1=$CAY/pipeline/lib/gom-tin.mjs; F2=$CAY/pipeline/transform-zalo.mjs; B1="$(mktemp)"; B2="$(mktemp)"; cp "$F1" "$B1"; cp "$F2" "$B2"
don() {
  rm -f "$B1" "$B2"; cay_rieng_go "$CAY"
  git worktree remove --force "$WT" >/dev/null 2>&1 || true
  for t in $BASE ${BASE}_a ${BASE}_b; do node $D xoa --cho 300 $t >/dev/null || true; done
  [ "${GT5_GIU:-}" = 1 ] || node $D xoa --cho 300 $BAT >/dev/null || true
}
trap don EXIT
trap 'exit 130' INT TERM
RC=0
chay() { local db=$1 tep=$2; local t0=$SECONDS; DATABASE_URL="$(U $db)" node "$tep" > "$RA/log-$db-$(basename "$(dirname "$(dirname "$tep")")").txt" 2>&1 || { echo "ĐỎ: transform lỗi trên $db"; tail -5 "$RA"/log-$db-*.txt; exit 1; }; echo "  transform $db: $((SECONDS - t0))s"; }

CHUAN="${GT5_CHUAN:-origin/main}"  # HT89: GT5_CHUAN=<sha main trước GT5> đo vế «tắt thì như cũ» với mã chưa có GT5
SHA="$(git rev-parse "$CHUAN^{commit}")" || { echo "ĐỎ: không có commit đường chuẩn $CHUAN"; exit 2; }
echo "đường chuẩn: $CHUAN $SHA"; echo "mã đang đo: $(git rev-parse HEAD), $(git status --porcelain -- pipeline | wc -l | tr -d ' ') tệp pipeline/ sửa dở"
git worktree add --detach "$WT" "$SHA" >/dev/null 2>&1 || { echo "ĐỎ: không dựng được worktree tạm"; exit 2; }
ln -s "$ROOT/pipeline/node_modules" "$WT/pipeline/node_modules" 2>/dev/null || ln -s "$(readlink "$ROOT/pipeline/node_modules")" "$WT/pipeline/node_modules"
GIA="$(node _acceptance/khoa-gom-hai-tang/probes/gt5-trung-ma.mjs "$WT/pipeline/transform-zalo.mjs" "$F2")"; case $? in 0|3) echo "$GIA";; *) exit 2;; esac
dung_thu $BASE || { echo "ĐỎ: không chép được DB thử"; exit 2; }
chay $BASE "$WT/pipeline/transform-zalo.mjs"; DATABASE_URL="$(U $BASE)" node $D chup "$RA/s1.json"
echo "== công tắc vắng"; chay $BASE "$F2"; DATABASE_URL="$(U $BASE)" node $D chup "$RA/s2.json"; node $D so-sanh "$RA/s1.json" "$RA/s2.json" bang || RC=1
echo "== dòng mới nhất bat=false"
DATABASE_URL="$(U $BASE)" node $D cong-tac bat "dong cu"; DATABASE_URL="$(U $BASE)" node $D cong-tac tat "dong moi nhat"
chay $BASE "$F2"; DATABASE_URL="$(U $BASE)" node $D chup "$RA/s3.json"; node $D so-sanh "$RA/s1.json" "$RA/s3.json" bang || RC=1
echo "== đột biến A: đọc dòng công tắc cũ nhất"
node $D nhan $BASE ${BASE}_a >/dev/null || { echo "ĐỎ: không nhân được bản làm việc ${BASE}_a"; exit 2; }
node $DB_CAY A "$F1" || { echo "ĐỎ: không cấy được đột biến A (neo lệch)"; exit 2; }
chay ${BASE}_a "$F2"; cp "$B1" "$F1"; DATABASE_URL="$(U ${BASE}_a)" node $D chup "$RA/sa.json"
if node $D so-sanh "$RA/s1.json" "$RA/sa.json" bang >"$RA/a.txt"; then cat "$RA/a.txt"; echo "ĐỎ: thước mù — đột biến đọc dòng cũ nhất không bị bắt"; RC=1
else grep -E "ĐỎ" "$RA/a.txt" | sed 's/^ĐỎ/đạt (đột biến A bị bắt)/'; fi
node $D xoa ${BASE}_a >/dev/null || { echo "ĐỎ: không xoá được ${BASE}_a"; exit 2; }
echo "== đột biến B: bộ tìm mã mới chạy cả khi tắt"
node $D nhan $BASE ${BASE}_b >/dev/null || { echo "ĐỎ: không nhân được bản làm việc ${BASE}_b"; exit 2; }
node $DB_CAY B "$F2" || { echo "ĐỎ: không cấy được đột biến B (neo lệch)"; exit 2; }
chay ${BASE}_b "$F2"; cp "$B2" "$F2"; DATABASE_URL="$(U ${BASE}_b)" node $D chup "$RA/sb.json"
if node $D so-sanh "$RA/s1.json" "$RA/sb.json" bang >"$RA/b.txt"; then cat "$RA/b.txt"; echo "ĐỎ: thước mù — đột biến bộ tìm mã khi tắt không bị bắt"; RC=1
else grep -E "ĐỎ" "$RA/b.txt" | sed 's/^ĐỎ/đạt (đột biến B bị bắt)/'; fi
node $D xoa ${BASE}_b >/dev/null || { echo "ĐỎ: không xoá được ${BASE}_b"; exit 2; }
echo "== dòng mới nhất bat=true (đối chứng dương)"
node $D doi-ten $BASE $BAT >/dev/null || { echo "ĐỎ: không đổi tên $BASE thành $BAT"; exit 2; }
DATABASE_URL="$(U $BAT)" node $D cong-tac bat "doi chung duong"
DATABASE_URL="$(U $BAT)" node "$F2" >"$RA/log-bat.txt" 2>&1 || { tail -5 "$RA/log-bat.txt"; echo "ĐỎ: transform bật lỗi"; exit 1; }
grep -E "gom hai tầng|dedup:" "$RA/log-bat.txt"
DATABASE_URL="$(U $BAT)" node $D chup "$RA/s4.json"; node $D so-sanh "$RA/s1.json" "$RA/s4.json" khac || RC=1
cp "$(grep -o '→ .*\.tsv' "$RA/log-bat.txt" | sed 's/^→ //')" "$RA/bang-doi.tsv" 2>/dev/null || true
echo "$GIA"
[ $RC = 0 ] && echo "XANH: cong-tac" || echo "ĐỎ: cong-tac"
exit $RC
