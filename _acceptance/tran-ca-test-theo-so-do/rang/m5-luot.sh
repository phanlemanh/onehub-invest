#!/usr/bin/env bash
# m5-luot.sh — lượt đo thật AC-5, CHỈ chạy trên máy phát triển (M5) trong khe đã cấp. Ba phần độc lập chạy song song, mỗi phần trên DB lượt riêng:
#   that  đúng lệnh của cổng (npm run test:that)
#   ac2   ca AC-2 của test-posts (pipeline_that không chạy ca này)
#   kdm   cả tệp KDM, có ghi giờ từng lượt con
# Chạy cùng lúc thì máy nặng hơn chạy lần lượt, nên giờ đo được chỉ có thể cao hơn. Ra evidence/m5-pipeline-that.txt và evidence/m5-kdm.txt.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$GOC"
EV="$GOC/_acceptance/tran-ca-test-theo-so-do/evidence"; mkdir -p "$EV"
VAI=$(sed -nE 's/^(export[[:space:]]+)?VAI=//p' "${ONEHUB_HAI_MAY_TEP:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null | tail -1 | tr -d "\"' \r")
[ "$VAI" = may-phat-trien ] || { echo "m5-luot: vai «${VAI}» — lượt này chỉ chạy trên máy phát triển" >&2; exit 3; }
unset NODE_TEST_CONTEXT DATABASE_URL TEST_DATABASE_URL_ADMIN DB_THU_DB CI
T="$(mktemp -d "${TMPDIR:-/tmp}/ht78-m5.XXXXXX")"
bam() { shasum -a 256 "$1" | cut -d' ' -f1; }
tai() { sysctl -n vm.loadavg | tr -d '{}' | awk '{print $1, $2, $3}'; }
dau() { echo "bam pipeline/scripts/test-posts.test.mjs $(bam pipeline/scripts/test-posts.test.mjs)"; echo "bam scripts/kiem-tin-rao-gan-khu-vuc.test.mjs $(bam scripts/kiem-tin-rao-gan-khu-vuc.test.mjs)"; echo "vai $VAI"; echo "tai_truoc $(tai)"; echo "bat_dau $(date -u +%FT%TZ)"; }
dau > "$T/dau"
that() { ( cd pipeline && npm run test:that ); }
ac2() { bash db/db-thu.sh oneinvest_suite_ht78ac2 --chay node --test --test-name-pattern='^AC-2 transform S03' pipeline/scripts/test-posts.test.mjs; }
kdm() { LUOT_CON_TEP="$T/luot-con" node --import "$GOC/_acceptance/tran-ca-test-theo-so-do/rang/ghi-luot-con.mjs" --test scripts/kiem-tin-rao-gan-khu-vuc.test.mjs; }
phan() { local t0=$SECONDS ma=0; "$1" > "$T/$1.out" 2>&1 || ma=$?; { echo "ma $ma"; echo "giay $((SECONDS - t0))"; } > "$T/$1.ma"; echo "m5-luot: $1 mã $ma, $((SECONDS - t0)) giây, tải $(tai)"; }
( while sleep 60; do echo "tai_phut $(date -u +%FT%TZ) $(tai)"; done > "$T/tai" ) & NHIP=$!
P=(); for x in that ac2 kdm; do phan "$x" & P+=($!); done
wait "${P[@]}"; kill "$NHIP" 2>/dev/null
# Tên người bán ở dòng «broker:» của transform không vào bằng chứng (kho công khai).
che() { sed -E 's/(broker: ).*( — [0-9]+ tin)/\1(che tên)\2/'; }
khoi() { echo "=== phần $1 ==="; che < "$T/$1.out"; echo "--- hết ---"; cat "$T/$1.ma"; }
{ cat "$T/dau"; khoi that; khoi ac2; echo "=== tải ==="; cat "$T/tai"; echo "ket_thuc $(date -u +%FT%TZ)"; } > "$EV/m5-pipeline-that.txt"
{ cat "$T/dau"; khoi kdm; cat "$T/luot-con" 2>/dev/null; echo "ket_thuc $(date -u +%FT%TZ)"; } > "$EV/m5-kdm.txt"
! cat "$T"/*.ma | grep -q '^ma [1-9]'; KQ=$?
rm -rf "$T"
exit "$KQ"
