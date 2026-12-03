#!/usr/bin/env bash
# Diễn tập hồ sơ áp DA75 (AC-8) trên bản chép DB máy thu: kiểm hồ sơ đủ năm mục, sao lưu → áp (buocGhepToa) → đo → lùi → so tập.
# DB của lượt: oneinvest_suite_bdtap (bản chép mới của DB nguồn, xem pipeline/scripts/bi-danh-toa/nguon.sh), xoá khi xong. Không ghi DB nguồn.
# Chạy nặng (bản chép ~4 GB): chỉ khi giữ khoá s4.
#   bash _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh
#   HO_SO=<tệp> … kiểm một bản sao hồ sơ (chiều đỏ: xoá mục «Cách lùi» thì thoát 1 «thieu muc: cach lui»)
set -euo pipefail
ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); cd "$ROOT"
HO_SO=${HO_SO:-_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md}
loi(){ echo "✗ $*"; exit 1; }

# 0. Hồ sơ đủ năm mục và đủ bốn rule_id.
for muc in "1. Lệnh áp:lenh ap" "2. Số chạy thử:so chay thu" "3. Sao lưu trước:sao luu" "4. Cách lùi:cach lui" "5. Lệnh kiểm sau:lenh kiem sau"; do
  grep -q "^## ${muc%%:*}" "$HO_SO" || loi "thieu muc: ${muc##*:}"
done
for r in ghep-toa-cot ghep-toa-cot-chuan ghep-toa-chu-model ghep-toa-model; do grep -q "\`$r\`" "$HO_SO" || loi "hồ sơ thiếu rule_id $r"; done
echo "hồ sơ: đủ năm mục, đủ bốn rule_id"
[ "${CHI_HO_SO:-0}" = 1 ] && exit 0

OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
# Chiều đỏ hồ sơ: bản sao bỏ mục «Cách lùi» phải thoát 1 «thieu muc: cach lui».
sed '/^## 4\. Cách lùi/d' "$HO_SO" > "$OUT/thieu.md"
set +e; THIEU=$(CHI_HO_SO=1 HO_SO="$OUT/thieu.md" bash "$0" 2>&1); rc=$?; set -e
[ "$rc" = 1 ] && grep -q 'thieu muc: cach lui' <<< "$THIEU" || loi "hồ sơ thiếu mục «Cách lùi» mà thoát $rc: $THIEU"
echo "chiều đỏ hồ sơ: đỏ đúng «thieu muc: cach lui»"
[ "${CHI_HO_SO:-0}" = 2 ] && exit 0

. pipeline/scripts/bi-danh-toa/nguon.sh
DB=oneinvest_suite_bdtap
NGUON=$(chon_nguon); echo "nguồn chép: $NGUON"
trap 'rm -rf "$OUT"; docker exec -e PGPASSWORD=oneinvest one-invest-db dropdb -U oneinvest -h localhost --if-exists --force "$DB" >/dev/null 2>&1 || true' EXIT
chep_nguon "$NGUON" "$DB" || loi "không chép được $NGUON sang $DB"
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/$DB

node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --sao-luu "$OUT/truoc.json"
node -e 'const s = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  const du = ["ghep-toa-cot", "ghep-toa-cot-chuan", "ghep-toa-chu-model", "ghep-toa-model"].every((r) => s.rule_id.includes(r));
  process.exit(du && s.rule_id.length === 4 && s.dong.length > 0 ? 0 : 1)' "$OUT/truoc.json" || loi "bản sao lưu thiếu rule_id hoặc rỗng"
# Bước áp không bao giờ ném (lỗi thành «JOB WARN [ghep-toa]»): bắt dòng in, đòi dòng «ghep-toa: … chèn N · rút M» với N + M > 0.
AP=$(cd pipeline && node --input-type=module -e "
  import pg from 'pg'; import { buocGhepToa } from './lib/ghep-tin-danh-muc-ghi.mjs';
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
  await buocGhepToa(c, { log: (m) => console.log(m) }); await c.end();" 2>&1)
echo "$AP"
if echo "$AP" | grep -q 'JOB WARN \[ghep-toa\]'; then loi "bước áp không ghi: $(echo "$AP" | grep 'JOB WARN')"; fi
CHEN=$(echo "$AP" | sed -n 's/.*chèn \([0-9]*\) · rút \([0-9]*\).*/\1 \2/p')
[ -n "$CHEN" ] || loi "bước áp không in dòng ghep-toa"
read -r SO_CHEN SO_RUT <<< "$CHEN"; [ $(( SO_CHEN + SO_RUT )) -gt 0 ] || loi "bước áp chèn 0, rút 0"
node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc | tail -4
# Sau áp tập phải khác bản sao lưu, không thì «lùi về 0 lệch» không nói gì.
set +e; node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --so "$OUT/truoc.json" >/dev/null 2>&1; rc=$?; set -e
[ "$rc" = 1 ] || loi "sau áp mà so tập thoát $rc (mong đợi 1)"
node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --lui "$OUT/truoc.json" || loi "lùi không về đúng tập sao lưu"

# Chiều đỏ: cấy một dòng lạ sau lùi thì so tập phải thoát 1.
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$DB" -qAtc \
  "INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
   SELECT 'S03:dien-tap-da75', 'subzone_node_id', id::text, 'inferred', 'e1_rule', 'dien-tap', 'ghep-toa-cot', '{}', now()
     FROM asset_nodes WHERE node_type = 'subzone' ORDER BY id LIMIT 1"
set +e; SO=$(node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --so "$OUT/truoc.json" 2>&1); rc=$?; set -e
echo "$SO"
[ "$rc" = 1 ] || loi "cấy dòng lạ mà so tập thoát $rc (mong đợi 1)"
echo "$SO" | grep -qx 'lech tap sau lui: 1' || loi "cấy một dòng lạ mà so tập không in «lech tap sau lui: 1»"
echo; echo "dien-tap: ĐẠT"
