#!/usr/bin/env bash
# Diễn tập hồ sơ áp DA75 (AC-8) trên bản chép DB máy thu. Lệnh LẤY TỪ hồ sơ (pipeline/scripts/bi-danh-toa/ho-so-ap.mjs), chạy ở ba cây
# riêng, đúng thứ tự thật: main trước khi gộp (sao lưu) → main sau khi gộp (áp, kiểm sau) → main sau khi hoàn lại (lùi).
# DB của lượt: oneinvest_suite_bdtap (bản chép mới của DB nguồn, xem nguon.sh), xoá khi xong. Không ghi DB nguồn, không ghi main.
# Chạy nặng (bản chép ~4 GB): chỉ khi giữ khoá s4.
#   bash _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh
#   CHI_HO_SO=1 … chỉ phần hồ sơ và ba cây, không DB · HO_SO=<tệp> … một bản sao hồ sơ · DA75_MAIN=<ref> … nhánh đích (mặc định origin/main)
set -euo pipefail
ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); cd "$ROOT"
HO_SO=${HO_SO:-_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md}
MAIN=${DA75_MAIN:-origin/main}
HS=(node pipeline/scripts/bi-danh-toa/ho-so-ap.mjs)
loi(){ echo "✗ $*"; exit 1; }
OUT=$(mktemp -d); CAY=(); DB=""
don(){ for t in ${CAY[@]+"${CAY[@]}"}; do git worktree remove --force "$t" >/dev/null 2>&1 || true; done
  [ -z "$DB" ] || docker exec -e PGPASSWORD=oneinvest one-invest-db dropdb -U oneinvest -h localhost --if-exists --force "$DB" >/dev/null 2>&1 || true
  rm -rf "${OUT:?}"; }
trap don EXIT

# 0. Hồ sơ đủ năm mục, thân có lệnh và số. Chiều đỏ: mất mục; còn tiêu đề mà mất thân.
"${HS[@]}" --kiem "$HO_SO" || loi "hồ sơ không đủ"
phai_do(){ # phai_do <nhãn> <câu phải thấy> <lệnh…>: lệnh phải thoát ≠ 0 và in đúng câu
  local nhan=$1 cau=$2 ra rc; shift 2
  set +e; ra=$("$@" 2>&1); rc=$?; set -e
  [ "$rc" != 0 ] && grep -qF -- "$cau" <<< "$ra" || loi "chiều đỏ $nhan: thoát $rc, không thấy «$cau»: $ra"
  echo "chiều đỏ $nhan: đỏ đúng «$cau»"
}
sed '/^## 4\. Cách lùi/d' "$HO_SO" > "$OUT/mat-muc.md"
phai_do "mất mục" "thieu muc: cach lui" "${HS[@]}" --kiem "$OUT/mat-muc.md"
awk '/^## /{bo=($0 ~ /^## 4\. Cách lùi/); print; next} !bo' "$HO_SO" > "$OUT/mat-than.md"
phai_do "mất thân" "muc rong: cach lui" "${HS[@]}" --kiem "$OUT/mat-than.md"

# 1. Ba cây. «Sau gộp» = MAIN cộng nhánh; «sau lùi» = hoàn lại chính commit gộp ấy.
git rev-parse -q --verify "$MAIN^{commit}" >/dev/null || loi "không có nhánh đích $MAIN"
TREE=$(git merge-tree --write-tree "$MAIN" HEAD) || loi "nhánh không gộp sạch vào $MAIN"
GOP=$(git commit-tree "$TREE" -p "$MAIN" -m "diễn tập: gộp DA75")
cay(){ local t="$OUT/$1"; git worktree add -q --detach "$t" "$2"; CAY+=("$t"); ln -s "$(cd pipeline/node_modules && pwd -P)" "$t/pipeline/node_modules"; }
cay truoc "$MAIN"; cay sau "$GOP"; cay lui "$GOP"
git -C "$OUT/lui" revert --no-commit "$GOP" || loi "hoàn lại không sạch"
! grep -rq "DU_AN_GAN" "$OUT/lui/pipeline/lib" || loi "sau khi hoàn lại vẫn còn luật mới (DU_AN_GAN)"
git -C "$OUT/lui" diff --quiet "$MAIN" -- pipeline || loi "cây sau khi hoàn lại khác $MAIN ở pipeline/"
for t in truoc sau lui; do [ -f "$OUT/$t/pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs" ] || loi "Cannot find module: sao-luu-lui.mjs vắng ở cây «$t» (PR sao-luu-lui-gan-toa phải gộp trước)"; done
echo "ba cây: trước $(git rev-parse --short "$MAIN") · sau gộp · sau hoàn lại; sao-luu-lui.mjs có ở cả ba"
[ "${CHI_HO_SO:-0}" = 1 ] && { echo "dien-tap (chỉ hồ sơ): ĐẠT"; exit 0; }

# 2. DB của lượt.
. pipeline/scripts/bi-danh-toa/nguon.sh
NGUON=$(chon_nguon); echo "nguồn chép: $NGUON"; DB=oneinvest_suite_bdtap
chep_nguon "$NGUON" "$DB" || loi "không chép được $NGUON sang $DB"
SL="$OUT/truoc.json"
chay(){ # chay <mục> <thứ tự> <cây>: lấy lệnh từ hồ sơ rồi chạy; đầu ra ở $RA, mã ở $RC
  local l; l=$("${HS[@]}" --lenh "$1" "$2" "$HO_SO" --cay "$OUT/$3" --db "$DB" --sao-luu "$SL") || loi "mục «$1» lệnh $2: không lấy được lệnh"
  set +e; RA=$(bash -c "set -euo pipefail; $l" 2>&1); RC=$?; set -e; echo "── $1 · lệnh $2 · cây $3 (thoát $RC)"; echo "$RA"
}

# 3. Sao lưu, từ main TRƯỚC khi gộp.
chay "sao luu" 0 truoc; [ "$RC" = 0 ] || loi "lệnh sao lưu thoát $RC"
grep -qE '^sao-luu: [1-9][0-9]* dòng' <<< "$RA" || loi "lệnh sao lưu không in số dòng > 0"
# 4. Số chạy thử của hồ sơ so với số vừa đo, trước khi áp. Chiều đỏ: sửa một số trong bản sao hồ sơ.
chay "lenh kiem sau" 0 sau; [ "$RC" = 0 ] || loi "do-that trước áp thoát $RC"
printf '%s\n' "$RA" > "$OUT/do.txt"
"${HS[@]}" --so "$HO_SO" "$OUT/do.txt" || loi "số chạy thử trong hồ sơ lệch số vừa đo"
sed -E 's/("h2\.gan": )([0-9]+)/\19\2/' "$HO_SO" > "$OUT/sua-so.md"
phai_do "sửa một số" "so chay thu lech: h2.gan" "${HS[@]}" --so "$OUT/sua-so.md" "$OUT/do.txt"
# 5. Áp, từ main SAU khi gộp. Bước áp không bao giờ ném: đòi dòng «ghep-toa: … chèn N · rút M» với N + M > 0.
chay "lenh ap" 0 sau; [ "$RC" = 0 ] || loi "lệnh áp thoát $RC"
! grep -q 'JOB WARN \[ghep-toa\]' <<< "$RA" || loi "bước áp không ghi"
read -r SO_CHEN SO_RUT <<< "$(sed -n 's/^ghep-toa: .*chèn \([0-9]*\) · rút \([0-9]*\)$/\1 \2/p' <<< "$RA")" || true
[ -n "${SO_CHEN:-}" ] && [ $(( SO_CHEN + SO_RUT )) -gt 0 ] || loi "bước áp không in dòng ghep-toa hoặc chèn 0, rút 0"
chay "lenh kiem sau" 0 sau; [ "$RC" = 0 ] || loi "lệnh kiểm sau thoát $RC"
# 6. Sau áp tập phải khác bản sao lưu: ghim số lệch > 0, không chỉ mã thoát. Chiều đỏ: tệp sao lưu không tồn tại phải là lỗi, không là «khác».
so_tap(){ set +e; RA=$(DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/$DB" node "$OUT/lui/pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs" --so "$1" 2>&1); RC=$?; set -e; }
kiem_khac(){ so_tap "$1"; [ "$RC" = 1 ] && grep -qxE 'lech tap sau lui: [1-9][0-9]*' <<< "$RA" || { echo "khong phai tap da khac: thoát $RC · $RA"; return 1; }; }
kiem_khac "$SL" || loi "sau áp mà tập không khác bản sao lưu"
phai_do "tệp sao lưu không có" "khong phai tap da khac" kiem_khac "$OUT/khong-co.json"
# 7. Lùi, từ main SAU khi hoàn lại: lệnh 0 kiểm mã đã hoàn lại, lệnh 1 lùi dữ liệu.
chay "cach lui" 0 lui; [ "$RC" = 0 ] || loi "bước lùi 1 thoát $RC"
chay "cach lui" 1 lui; [ "$RC" = 0 ] || loi "bước lùi 2 thoát $RC"
grep -qx 'lech tap sau lui: 0' <<< "$RA" || loi "lùi không về đúng tập sao lưu"
# 8. Chiều đỏ: cấy một dòng lạ sau lùi.
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$DB" -qAtc \
  "INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
   SELECT 'S03:dien-tap-da75', 'subzone_node_id', id::text, 'inferred', 'e1_rule', 'dien-tap', 'ghep-toa-cot', '{}', now()
     FROM asset_nodes WHERE node_type = 'subzone' ORDER BY id LIMIT 1"
so_tap "$SL"; [ "$RC" = 1 ] && grep -qx 'lech tap sau lui: 1' <<< "$RA" || loi "cấy một dòng lạ mà so tập ra: thoát $RC · $RA"
echo "chiều đỏ dòng lạ: đỏ đúng «lech tap sau lui: 1»"
echo; echo "dien-tap: ĐẠT"
