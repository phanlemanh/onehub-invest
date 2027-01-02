#!/usr/bin/env bash
# E8 (AC-7): phép đo của GT19 còn đạt với ngưỡng đã ký; hoàn mã về trước GT21 rồi xếp hạng thì nhóm bán như cũ, không tin thuê nào còn mã nhóm.
cd "$(dirname "$0")/../../.." || exit 2
. _acceptance/gia-tot-khong-lap-can/probes/may.sh; may_duoc_chay || exit 2
R=0; chay() { local ten="$1" t0=$SECONDS L; shift; L="$(mktemp)"; "$@" > "$L" 2>&1; local ma=$?; echo "== GT19 $ten: thoát $ma sau $((SECONDS - t0)) giây"; grep -E "^ℹ (tests|pass|fail)|^XANH|%" "$L" | cut -c1-200; [ $ma = 0 ] || { R=1; echo "ĐỎ: GT19 $ten"; grep -E "✖|ĐỎ" "$L" | head -20 | cut -c1-300; }; rm -f "$L"; }
G=_acceptance/gia-tot-khong-lap-can
GOC=$(git rev-parse "$(git log --diff-filter=A --format=%H -- pipeline/scripts/nhom-cung-can-thue.test.mjs | tail -1)^") || exit 2
# Hồ sơ GT19 chỉ được thêm khối GIOI-HAN-0201 (Mạnh «Đồng ý» 2027-01-02T02:14:40Z), và chỉ ở ba tệp: bỏ khối ấy thì phải bằng đúng bản gốc.
bo_khoi() { sed '/<<<GIOI-HAN-0201/,/GIOI-HAN-0201>>>/d'; }
# Hợp đồng GT19 đổi vòng đời khi mở lại và ký lại: chỉ bỏ dòng status ở đầu tệp và các mục «Known limits» trong Notes (Cổng Bằng chứng ghi vào đó). Mọi dòng khác so từng chữ.
than() { bo_khoi | awk 'NR > 1 && /^---$/ { h = 1 } !h && /^status: / { next } /^## / { n = ($0 == "## Notes"); g = 0 } n && /^- / { g = /^- Known limits/ } n && /^[^ -]/ && !/^## / { g = 0 } !g'; }
git show "$GOC:$G/evals.yaml" | cmp -s - <(git show "HEAD:$G/evals.yaml" | bo_khoi) || { echo "ĐỎ: $G/evals.yaml đổi ngoài khối giới hạn đã cho phép"; R=1; }
hop_dong() { cmp -s <(git show "$GOC:$G/contract.md" | than) <(than); }
HD=$(git show "HEAD:$G/contract.md"); hop_dong <<< "$HD" || { echo "ĐỎ: $G/contract.md đổi ngoài dòng status và mục Known limits"; R=1; }
# Chiều đỏ và chiều xanh của chính phép so: đổi ngưỡng, hạng rủi ro hay một ghi chú thì đỏ; ký lại và thêm giới hạn thì không.
thu_hd() { local ten="$1" mong="$2" ban ma=khác; ban=$(perl -0pe "$3" <<< "$HD"); [ "$ban" != "$HD" ] || { echo "ĐỎ: bản thử «$ten» không đổi gì"; R=1; return; }; hop_dong <<< "$ban" && ma=bằng; [ $ma = "$mong" ] && echo "  hợp đồng GT19, $ten: $ma" || { echo "ĐỎ: hợp đồng GT19, $ten: $ma, phải là $mong"; R=1; }; }
thu_hd "nới ngưỡng giá" khác 's/giá lệch không quá 5%/giá lệch không quá 6%/'
thu_hd "đổi hạng rủi ro" khác 's/^risk_tier: T3$/risk_tier: T2/m'
thu_hd "sửa một ghi chú" khác 's/^(- Đứng trên GT17)/$1 x/m'
thu_hd "thêm ghi chú sau Known limits" khác 's/\z/- ghi chú mới\n/'
thu_hd "ký lại" bằng 's/^status: implemented$/status: signed-off/m; s/\z/- Known limits — chọn ở Cổng Bằng chứng 2027-01-02:\n  - AC-4: một giới hạn\n/'
# Test luật GT19 chỉ được đổi đúng một câu kiểm (Mạnh cho phép 02/01/2027): so mọi bản chữ thay vì bốn bản đầu. Thay câu ấy vào bản gốc thì phải bằng đúng bản mới.
TL=pipeline/scripts/nhom-cung-can.test.mjs
CU='nhieu[0].slice(0, 4).flatMap((x) => nhieu[1].slice(0, 4).map((y) => doGiong(x, y)))' MOI='nhieu[0].flatMap((x) => nhieu[1].map((y) => doGiong(x, y)))'
goc_doi=$(git show "$GOC:$TL"); [ "${goc_doi/"$CU"/$MOI}" = "$(git show "HEAD:$TL")" ] && echo "  $TL: chỉ đổi câu kiểm so mọi bản chữ" || { echo "ĐỎ: $TL đổi ngoài câu kiểm đã cho phép"; R=1; }
# Test sheet của GT19 chỉ được đổi đúng câu giải thích mà hai hồ sơ cùng dùng (AC-7).
TS=app/tests/deals-tin-cung-can.test.tsx; CU='const CAU_MAY = "Máy gom theo mã hoặc chữ bài giống nhau";' MOI='const CAU_MAY = "Máy gom theo mã, ảnh hoặc chữ bài giống nhau, chưa ai gọi xác minh.";'
goc_doi=$(git show "$GOC:$TS"); [ "${goc_doi/"$CU"/$MOI}" = "$(git show "HEAD:$TS")" ] && echo "  $TS: chỉ đổi câu giải thích" || { echo "ĐỎ: $TS đổi ngoài câu giải thích đã cho phép"; R=1; }
# Probe GT19 chỉ được thêm điều kiện tin bán: bỏ điều kiện ấy khỏi bản mới thì phải bằng đúng bản gốc.
for f in $(git diff --name-only "$GOC" HEAD -- $G/probes); do
  diff <(git show "$GOC:$f") <(git show "HEAD:$f" | { [ "$f" = $G/probes/doc-tay.mjs ] && bo_khoi || cat; } | sed "s/ AND h\.kind = 'sale' GROUP BY 1\`/ GROUP BY 1\`/; s/ AND h\.kind = 'sale' ORDER BY/ ORDER BY/; s/ AND h\.kind = 'sale'\"}/\"}/") > /dev/null && echo "  $f: chỉ thêm điều kiện tin bán" || { echo "ĐỎ: $f đổi ngoài điều kiện tin bán"; R=1; }
done
(cd pipeline && chay E1 node --test --test-name-pattern=GT19-AC-1 scripts/nhom-cung-can.test.mjs; exit $R) || R=1
(cd pipeline && chay E2 node --test --test-name-pattern=GT19-AC-2 scripts/nhom-cung-can.test.mjs; exit $R) || R=1
# E4: đúng bảng vòng 2 thì nói giới hạn, không nói đạt; bản sao đổi một nhãn thì đỏ.
L4=$(node $G/probes/doc-tay.mjs --kiem); M4=$?; echo "== GT19 E4: thoát $M4"; grep -E "^  người đọc|^GIỚI HẠN ĐÃ BIẾT" <<< "$L4" || true
{ grep -q "^GIỚI HẠN ĐÃ BIẾT, không phải đạt: 6 trên 115" <<< "$L4" && ! grep -qE "^(ĐỎ|XANH)" <<< "$L4"; } || { echo "ĐỎ: GT19 E4 không phải giới hạn đã biết"; R=1; }
T4=$(mktemp -d) && mkdir -p "$T4/_acceptance" "$T4/pipeline" && cp -R $G "$T4/_acceptance/" && cp -R pipeline/lib "$T4/pipeline/" && perl -0pi -e 's/chưa chắc/khác căn/' "$T4/$G/doc-tay.tsv"
L4=$(cd "$T4" && node $G/probes/doc-tay.mjs --kiem); M4=$?; [ $M4 = 1 ] && grep -q "^ĐỎ: cận trên 10.9% quá 10%" <<< "$L4" && echo "  chiều đỏ «đổi một nhãn»: thoát 1, cận trên 10.9% quá 10%" || { echo "ĐỎ: bảng đổi một nhãn mà thoát $M4"; R=1; }; rm -rf "$T4"
chay E3 bash $G/probes/dem-that.sh
chay E5 bash $G/probes/ghi-hai-lan.sh
(cd app && chay E8 bash ../db/db-thu.sh oneinvest_suite_gt19_sheet --chay node --import tsx --test tests/deals-tin-cung-can.test.tsx; exit $R) || R=1
bash _acceptance/gom-tin-thue-cung-can/probes/lui.sh || R=1
[ $R = 0 ] && echo "XANH: gt19-va-lui" || echo "ĐỎ: gt19-va-lui"; exit $R
