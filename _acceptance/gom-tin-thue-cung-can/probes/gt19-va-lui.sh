#!/usr/bin/env bash
# E8 (AC-7): phép đo của GT19 còn đạt với ngưỡng đã ký; hoàn mã về trước GT21 rồi xếp hạng thì nhóm bán như cũ, không tin thuê nào còn mã nhóm.
cd "$(dirname "$0")/../../.." || exit 2
. _acceptance/gia-tot-khong-lap-can/probes/may.sh; may_duoc_chay || exit 2
R=0; chay() { local ten="$1" t0=$SECONDS L; shift; L="$(mktemp)"; "$@" > "$L" 2>&1; local ma=$?; echo "== GT19 $ten: thoát $ma sau $((SECONDS - t0)) giây"; grep -E "^ℹ (tests|pass|fail)|^XANH|%" "$L" | cut -c1-200; [ $ma = 0 ] || { R=1; echo "ĐỎ: GT19 $ten"; grep -E "✖|ĐỎ" "$L" | head -20 | cut -c1-300; }; rm -f "$L"; }
G=_acceptance/gia-tot-khong-lap-can
GOC=$(git rev-parse "$(git log --diff-filter=A --format=%H -- pipeline/scripts/nhom-cung-can-thue.test.mjs | tail -1)^") || exit 2
git diff --quiet "$GOC" HEAD -- $G/contract.md $G/evals.yaml || { echo "ĐỎ: hợp đồng hay ngưỡng của GT19 đã đổi"; R=1; }
# Test luật GT19 chỉ được đổi đúng một câu kiểm (Mạnh cho phép 02/01/2027): so mọi bản chữ thay vì bốn bản đầu. Thay câu ấy vào bản gốc thì phải bằng đúng bản mới.
TL=pipeline/scripts/nhom-cung-can.test.mjs
CU='nhieu[0].slice(0, 4).flatMap((x) => nhieu[1].slice(0, 4).map((y) => doGiong(x, y)))' MOI='nhieu[0].flatMap((x) => nhieu[1].map((y) => doGiong(x, y)))'
goc_doi=$(git show "$GOC:$TL"); [ "${goc_doi/"$CU"/$MOI}" = "$(git show "HEAD:$TL")" ] && echo "  $TL: chỉ đổi câu kiểm so mọi bản chữ" || { echo "ĐỎ: $TL đổi ngoài câu kiểm đã cho phép"; R=1; }
# Probe GT19 chỉ được thêm điều kiện tin bán: bỏ điều kiện ấy khỏi bản mới thì phải bằng đúng bản gốc.
for f in $(git diff --name-only "$GOC" HEAD -- $G/probes); do
  diff <(git show "$GOC:$f") <(git show "HEAD:$f" | sed "s/ AND h\.kind = 'sale' GROUP BY 1\`/ GROUP BY 1\`/; s/ AND h\.kind = 'sale' ORDER BY/ ORDER BY/; s/ AND h\.kind = 'sale'\"}/\"}/") > /dev/null && echo "  $f: chỉ thêm điều kiện tin bán" || { echo "ĐỎ: $f đổi ngoài điều kiện tin bán"; R=1; }
done
(cd pipeline && chay E1 node --test --test-name-pattern=GT19-AC-1 scripts/nhom-cung-can.test.mjs; exit $R) || R=1
(cd pipeline && chay E2 node --test --test-name-pattern=GT19-AC-2 scripts/nhom-cung-can.test.mjs; exit $R) || R=1
chay E3 bash $G/probes/dem-that.sh
chay E5 bash $G/probes/ghi-hai-lan.sh
(cd app && chay E8 bash ../db/db-thu.sh oneinvest_suite_gt19_sheet --chay node --import tsx --test tests/deals-tin-cung-can.test.tsx; exit $R) || R=1
bash _acceptance/gom-tin-thue-cung-can/probes/lui.sh || R=1
[ $R = 0 ] && echo "XANH: gt19-va-lui" || echo "ĐỎ: gt19-va-lui"; exit $R
