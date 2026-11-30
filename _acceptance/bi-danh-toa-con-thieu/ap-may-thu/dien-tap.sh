#!/usr/bin/env bash
# Diễn tập hồ sơ áp DA75 (AC-8) trên bản chép DB máy thu: kiểm hồ sơ đủ năm mục, sao lưu → áp (buocGhepToa) → đo → lùi → so tập.
# DB của lượt: oneinvest_suite_bdtap (bản chép mới của oneinvest qua db/db-thu.sh), xoá khi xong. Không chạm DB `oneinvest`.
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

DB=oneinvest_suite_bdtap
OUT=$(mktemp -d)
bash db/db-thu.sh "$DB" >/dev/null
trap 'docker exec -e PGPASSWORD=oneinvest one-invest-db dropdb -U oneinvest -h localhost --if-exists --force "$DB" >/dev/null 2>&1 || true' EXIT
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/$DB

node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --sao-luu "$OUT/truoc.json"
(cd pipeline && node --input-type=module -e "
  import pg from 'pg'; import { buocGhepToa } from './lib/ghep-tin-danh-muc-ghi.mjs';
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect(); await buocGhepToa(c); await c.end();")
node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc | tail -4
node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --lui "$OUT/truoc.json" || loi "lùi không về đúng tập sao lưu"

# Chiều đỏ: cấy một dòng lạ sau lùi thì so tập phải thoát 1.
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$DB" -qAtc \
  "INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence)
   VALUES ('S03:dien-tap-da75', 'subzone_node_id', '1', 'inferred', 'e1_rule', 'dien-tap', 'ghep-toa-cot', '{}')"
set +e; node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --so "$OUT/truoc.json"; rc=$?; set -e
[ "$rc" = 1 ] || loi "cấy dòng lạ mà so tập thoát $rc (mong đợi 1)"
echo; echo "dien-tap: ĐẠT"
