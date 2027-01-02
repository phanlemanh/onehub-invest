#!/usr/bin/env bash
# zc20-con-lai.sh — ZC25 AC-10: những gì ZC20 (s03-tai-bu-anh-bai-cu) và hợp đồng thu hứa mà vòng này không thay vẫn đúng; bảy ô phép đo
# của ZC20 trỏ đúng chỗ thay. DB dùng một lần, không mạng ngoài, không chạm ~/.openclaw. Thoát 0 đạt · 1 đỏ.
set -uo pipefail
source "$(dirname "$0")/chung.sh"
lay_cay_cu
(cd collector && npm run build) > "$T/dung" 2>&1 || { tail -20 "$T/dung"; echo "không dựng được collector/dist"; exit 2; }
mkdir -p "$T/h"

# (1) bộ thử lệnh tải bù và bộ đo hợp đồng thu, trên cùng một cụm
bash db/db-thu.sh oneinvest_suite_zc25_cu --chay-trong bash -c '
  node --test --test-reporter=spec pipeline/backfill-s03-media-2511.test.mjs > "$0/bu" 2>&1; echo $? > "$0/bu.ma"
  node --test --test-reporter=spec pipeline/tests/hop-dong-thu-loi.test.mjs pipeline/tests/hop-dong-thu-nap.test.mjs > "$0/hd" 2>&1; echo $? > "$0/hd.ma"' "$T" &
CUM=$!
# (2) họ tệp bọc, mỗi tệp một tiến trình, bốn tệp cùng lúc; HOME và thư mục tạm riêng
cat > "$T/mot.sh" <<'M'
n=$(basename "$1" .test.mjs); mkdir -p "$TT/h/$n"; HOME="$TT/h/$n" TMPDIR="$TT/h/$n" GIT_CONFIG_NOSYSTEM=1 node --test --test-reporter=spec "$1" > "$TT/ho-$n" 2>&1; echo $? > "$TT/ho-$n.ma"
M
CHIA=scripts/zalo-import-chia-tran-zcode.test.mjs # so thứ tự hai đồng hồ ghi tệp: máy bận thì lẫn thứ tự, nên chạy riêng ở cuối
TT="$T" xargs -P 4 -n 1 bash "$T/mot.sh" < <(ls scripts/zalo-import-*.test.mjs scripts/nap-argmax.test.mjs pipeline/scripts/entrypoint-symlink.test.mjs | /usr/bin/grep -vx "$CHIA")
wait $CUM || hong "(1) cụm DB dùng một lần không chạy trọn"
TT="$T" bash "$T/mot.sh" "$CHIA"
xanh() { [ "$(cat "$T/$1.ma" 2>/dev/null)" = 0 ] && [ "$(dem "$T/$1" fail)" = 0 ] && [ "$(dem "$T/$1" skipped)" = 0 ] && [ "$(dem "$T/$1" pass)" -ge 1 ]; }
xanh bu && dat "(1) bộ thử lệnh tải bù $(dem "$T/bu" pass) ca, 0 bỏ qua" || { hong "(1) bộ thử lệnh tải bù"; /usr/bin/grep -E '^ *✖|^ℹ' "$T/bu" | head -20; }
xanh hd && dat "(1) bộ đo hợp đồng thu $(dem "$T/hd" pass) ca, 0 bỏ qua" || { hong "(1) bộ đo hợp đồng thu"; /usr/bin/grep -E '^ *✖|^ℹ' "$T/hd" | head -20; }
for f in "$T"/ho-*.ma; do n=$(basename "$f" .ma); xanh "$n" && dat "(2) ${n#ho-}: $(dem "$T/$n" pass) ca" || { hong "(2) ${n#ho-}"; /usr/bin/grep -E '^ *✖|^ℹ' "$T/$n" | head -20; }; done
co_ca() { /usr/bin/grep -qF "✔ $2" "$T/$1" || hong "ca nêu tên không chạy xanh: «$2»"; }
co_ca bu "(2) raw bất biến: snapshot gốc (tệp + manifest) giữ nguyên băm"
co_ca bu "ghiSnapshotBuu: gặp http-403 dừng HẲN"
co_ca bu "(3) trần lời gọi chặn TRƯỚC khi phát"
co_ca bu "(c) dừng mềm giữa bài: bài chưa xong bị BỎ"
co_ca bu "ghiSnapshotBuu: ảnh sống chép từ snapshot gốc"
co_ca ho-nap-argmax "nap-argmax: khối liệt kê hai bản GIỐNG HỆT nhau"
co_ca ho-entrypoint-symlink "AC-3 không còn khuôn cũ"

# (3) bản vàng S03 bằng commit gốc
so_vang() { local f n=0; for f in "$GOC_CU"/pipeline/lib/hop-dong-thu/vang/S03@*.json; do cmp -s "$f" "$1/$(basename "$f")" || { echo "bản vàng đổi: $(basename "$f")"; return 1; }; n=$((n + 1)); done
  [ "$n" -ge 1 ] && [ "$(ls "$1"/S03@*.json | wc -l)" -eq "$n" ] || { echo "số bản vàng S03 khác commit gốc"; return 1; }; echo "$n bản vàng S03"; }
r=$(so_vang pipeline/lib/hop-dong-thu/vang) && dat "(3) $r bằng commit gốc" || hong "(3) $r"
cp -R pipeline/lib/hop-dong-thu/vang "$T/vang"; printf ' ' >> "$T/vang/S03@6.json"
r=$(so_vang "$T/vang") && hong "(3) chiều đỏ: đổi một bản vàng mà vẫn xanh" || dat "(3) chiều đỏ: $r"

# (4) bảy ô của ZC20
cat > "$T/thay.py" <<'PY'
import re, sys
MAP = {"E1": "AC-1", "E2": "AC-9", "E3": "AC-3", "E4": "AC-10", "E5": "AC-10", "E6": "AC-10", "E7": "AC-10"}
nay, cu, hop_dong = (open(p, encoding="utf-8").read() for p in sys.argv[1:4])
loi = []
for e, ac in MAP.items():
    o = re.search(rf"  - id: {e}\n(?:    .*\n|\n)*", nay)
    if not o or f"    status: not-run\n    superseded_by: nap-lai-raw-s03-chiu-ngat#{ac}\n" not in o[0]: loi.append(f"{e} chưa trỏ về {ac}")
    if f"**{ac}**" not in hop_dong: loi.append(f"{ac} không có trong hợp đồng")
bo = re.sub(r"    status: not-run\n    superseded_by: nap-lai-raw-s03-chiu-ngat#AC-\d+\n", "", nay)
if bo != cu: loi.append("chữ khác của evals.yaml ZC20 đã đổi")
print("; ".join(loi)); sys.exit(1 if loi else 0)
PY
E20=_acceptance/s03-tai-bu-anh-bai-cu/evals.yaml; HD=_acceptance/nap-lai-raw-s03-chiu-ngat/contract.md
r=$(python3 "$T/thay.py" "$E20" "$GOC_CU/$E20" "$HD") && dat "(4) bảy ô E1 tới E7 của ZC20 trỏ đúng chỗ thay, chữ khác giữ nguyên" || hong "(4) $r"
cp "$E20" "$T/e20"; python3 - "$T/e20" <<'PY'
import sys; p = sys.argv[1]; s = open(p, encoding="utf-8").read(); a = "    status: not-run\n    superseded_by: nap-lai-raw-s03-chiu-ngat#AC-3\n"; assert s.count(a) == 1; open(p, "w", encoding="utf-8").write(s.replace(a, ""))
PY
r=$(python3 "$T/thay.py" "$T/e20" "$GOC_CU/$E20" "$HD") && hong "(4) chiều đỏ: thiếu một con trỏ mà vẫn xanh" || { [[ "$r" == *"E3 chưa trỏ về AC-3"* ]] && dat "(4) chiều đỏ: $r" || hong "(4) chiều đỏ sai câu: $r"; }

# (5) bản phá của mã
chep_cay "$T/pha"; ln -s "$R/collector/dist" "$T/pha/collector/dist"; ln -s "$R/pipeline/node_modules" "$T/pha/pipeline/node_modules"
thay "$T/pha/scripts/zalo-import-daily.sh" 'print "bỏ qua thư mục TS không phải mốc thời gian: " d' 'print "bỏ qua thư mục TS sai mốc: " d' || exit 2
thay "$T/pha/pipeline/backfill-s03-media-2511.mjs" 'if (/http-(403|429)/.test(loi)) maChan =' 'if (false) maChan =' || exit 2
(cd "$T/pha" && node --test --test-reporter=spec scripts/nap-argmax.test.mjs) > "$T/p1" 2>&1
/usr/bin/grep -qE '^ *✖ nap-argmax: khối liệt kê hai bản GIỐNG HỆT nhau' "$T/p1" && dat "(5) chiều đỏ: lệch khối liệt kê → đỏ đúng ca" || hong "(5) lệch khối liệt kê không làm đỏ nap-argmax"
(cd "$T/pha" && node --test --test-reporter=spec --test-name-pattern="http-403" pipeline/backfill-s03-media-2511.test.mjs) > "$T/p2" 2>&1
/usr/bin/grep -qE '^ *✖ ghiSnapshotBuu: gặp http-403 dừng HẲN' "$T/p2" && dat "(5) chiều đỏ: không nhận 403 → đỏ đúng ca" || hong "(5) không nhận 403 không làm đỏ ca 403"
exit $FAIL
