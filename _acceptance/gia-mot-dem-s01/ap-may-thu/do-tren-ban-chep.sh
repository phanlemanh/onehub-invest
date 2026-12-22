#!/usr/bin/env bash
# do-tren-ban-chep.sh — HT76 E5, E6, E7 (_acceptance/gia-mot-dem-s01): chạy ĐÚNG các khối lệnh của ap.md trên DB của lượt
# (bản chép DB máy thu), không bao giờ trên DB máy thu hay bản chép gốc.
#   bash db/db-thu.sh oneinvest_suite_ht76 --chay bash _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh ap|doc|lui
# ap  — E5: kiểm trước, lệnh áp (khối 1), kiểm sau so mục 2; cột khác của căn, số đêm, tập đêm trống không đổi.
# doc — E6: đọc giá qua hàm thật của app và route /v1/listings của data-api trước và sau lệnh áp.
# lui — E7: sao lưu (khối 3) → áp (khối 1) → kiểm sau → lùi (khối 4); năm bảng về đúng như trước, so bằng băm.
set -euo pipefail
CHE_DO=${1:?dùng: do-tren-ban-chep.sh ap|doc|lui}
GOC=$(cd "$(dirname "$0")/../../.." && pwd)
HS=$GOC/_acceptance/gia-mot-dem-s01
AP=$HS/ap-may-thu/ap.md
DO=$HS/do/do-gia-mot-dem.mjs
: "${DATABASE_URL:?chạy dưới bash db/db-thu.sh oneinvest_suite_ht76 --chay …}"
DB=${DATABASE_URL##*/}; DB=${DB%%\?*}
case $DB in oneinvest|oneinvest_may_thu|"") echo "từ chối: DB «$DB» không phải DB của lượt" >&2; exit 2;; esac
TAM=$(mktemp -d); trap 'rm -rf "$TAM"' EXIT
export PG_TU=$GOC/pipeline/package.json
# node_modules gitignored: mượn của checkout chính khi worktree chưa có
for m in app data-api pipeline; do [ -e "$GOC/$m/node_modules" ] || ln -s "$HOME/dev/onehub-invest/$m/node_modules" "$GOC/$m/node_modules"; done

Q() { docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d "$DB" -v ON_ERROR_STOP=1 -Atc "$1"; }
P() { docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d "$DB" -v ON_ERROR_STOP=1 -q; }

# Khối ```bash đầu tiên sau tiêu đề «## <n>.» của ap.md, đích đổi sang DB của lượt và thư mục tạm.
khoi() {
  awk -v n="$1" 'index($0, "## " n ".") == 1 {f = 1; next} f && /^```bash/ {b = 1; next} b && /^```/ {exit} b {print}' "$AP" \
    | sed -e "s#~/dev/onehub-invest#$GOC#g" -e "s#5433/oneinvest\$#5433/$DB#" -e "s#5433/oneinvest\([^_[:alnum:]]\)#5433/$DB\1#g" \
          -e "s#-d oneinvest #-d $DB #g" -e "s#~/onehub-backups/db#$TAM#g"
}
chay_khoi() { local s; s=$(cat); [ -n "$s" ] || { echo "khối rỗng — ap.md đổi khuôn?" >&2; exit 2; }; bash -euo pipefail -c "$s"; }

# Băm một bảng, bỏ cột giờ tính.
bam() {
  case $1 in
    can)  Q "SELECT md5(COALESCE(string_agg(id || ':' || COALESCE(price_listed::text, '-'), '|' ORDER BY id), '')) FROM listing_records WHERE id LIKE 'abnb\_%'" ;;
    dem)  Q "SELECT md5(COALESCE(string_agg(listing_id || night || ':' || COALESCE(price::text, '-'), '|' ORDER BY listing_id, night), '')) FROM nights WHERE listing_id LIKE 'abnb\_%'" ;;
    mm)   Q "SELECT md5(COALESCE(string_agg(t, '|' ORDER BY t), '')) FROM (SELECT (to_jsonb(x) - 'computed_at' - 'updated_at')::text t FROM market_metrics x) s" ;;
    ab)   Q "SELECT md5(COALESCE(string_agg(t, '|' ORDER BY t), '')) FROM (SELECT (to_jsonb(x) - 'computed_at' - 'updated_at')::text t FROM area_breakdowns x) s" ;;
    ls)   Q "SELECT md5(COALESCE(string_agg(t, '|' ORDER BY t), '')) FROM (SELECT (to_jsonb(x) - 'computed_at' - 'updated_at')::text t FROM listing_stats x) s" ;;
    khac) Q "SELECT md5(COALESCE(string_agg((to_jsonb(l) - 'price_listed')::text, '|' ORDER BY id), '')) FROM listing_records l WHERE id LIKE 'abnb\_%'" ;;
    trong) Q "SELECT count(*) || '/' || md5(COALESCE(string_agg(listing_id || night || available, '|' ORDER BY listing_id, night), '')) FROM nights WHERE listing_id LIKE 'abnb\_%'" ;;
  esac
}
NAM="can dem mm ab ls"
chuan_hoa_chi_so() { for f in 300_metrics 400_breakdowns 410_listing_stats; do P < "$GOC/pipeline/sql/$f.sql"; done; }

case $CHE_DO in
ap)
  # căn cứ dương: chưa áp thì kiểm sau phải đỏ «CON TONG KY»
  if node "$DO" --kiem-sau > "$TAM/truoc.json" 2> "$TAM/truoc.err"; then echo "CON TONG KY: kiểm sau xanh khi chưa áp — thước không phân biệt" >&2; exit 1; fi
  grep -q "CON TONG KY" "$TAM/truoc.err" || { cat "$TAM/truoc.err" >&2; echo "kiểm sau trước áp đỏ mà không vì CON TONG KY" >&2; exit 1; }
  node "$DO" --kiem-truoc > /dev/null
  K0=$(bam khac); T0=$(bam trong)
  # bản chụp căn S01 trước áp (bảng trong DB của lượt, xoá cùng DB) — để gọi tên cột đổi khi băm lệch
  Q "DROP TABLE IF EXISTS ht76_can_truoc; CREATE TABLE ht76_can_truoc AS SELECT * FROM listing_records WHERE id LIKE 'abnb\_%'" > /dev/null
  khoi 1 | chay_khoi
  node "$DO" --kiem-sau --so-ap "$AP" > "$TAM/sau.json"
  K1=$(bam khac); T1=$(bam trong)
  if [ "$K0" != "$K1" ]; then
    echo "SUA COT KHAC: cột khác giá của căn S01 đổi sau lệnh áp — số căn đổi theo cột:" >&2
    Q "SELECT k || ': ' || count(*) || ' căn (vd ' || min(t.id) || ')' FROM ht76_can_truoc t JOIN listing_records l USING (id),
         LATERAL jsonb_object_keys(to_jsonb(l) - 'price_listed') k
        WHERE to_jsonb(l) -> k IS DISTINCT FROM to_jsonb(t) -> k GROUP BY k ORDER BY k" >&2
    Q "SELECT 'căn mới sau áp: ' || count(*) FROM listing_records l WHERE id LIKE 'abnb\_%' AND NOT EXISTS (SELECT 1 FROM ht76_can_truoc t WHERE t.id = l.id)" >&2
    Q "SELECT 'mẫu: ' || t.id || ' area ' || t.area_id || '→' || l.area_id || ' · last_seen ' || t.last_seen || '→' || l.last_seen || ' · nghỉ ' || COALESCE(t.retired_reason,'-') || '→' || COALESCE(l.retired_reason,'-')
         FROM ht76_can_truoc t JOIN listing_records l USING (id) WHERE (to_jsonb(l) - 'price_listed') IS DISTINCT FROM (to_jsonb(t) - 'price_listed') ORDER BY t.id LIMIT 8" >&2
    exit 1
  fi
  [ "$T0" = "$T1" ] || { echo "DOI TAP DEM: số đêm hay tập đêm còn trống đổi sau lệnh áp ($T0 → $T1)" >&2; exit 1; }
  node -e 'const k=JSON.parse(require("fs").readFileSync(process.argv[1])).kiem; for (const r of k.theo) console.log(`${r.tt} ${r.tp}: ${r.co_gia}/${r.can} căn có giá · lệch ${r.lech} · còn tổng ${r.con_tong_ky}`); console.log("so mục 2: " + JSON.stringify(JSON.parse(require("fs").readFileSync(process.argv[1])).dang_hien))' "$TAM/sau.json"
  echo "E5 xanh: lệch 0, còn tổng của kỳ 0, đêm khác giá căn 0, cột khác bằng, tập đêm bằng, ADR RevPAR bằng mục 2"
  ;;
doc)
  ID2=$(Q "SELECT l.id FROM listings l JOIN stg_abnb_listings s ON 'abnb_' || s.listing_id = l.id
           WHERE s.snapshot_id LIKE 'hanoi\_\_%' AND l.price_listed IS NOT NULL AND s.payload::text LIKE '%cho 2 đêm%' ORDER BY l.id LIMIT 1")
  ID1=$(Q "SELECT l.id FROM listings l JOIN stg_abnb_listings s ON 'abnb_' || s.listing_id = l.id
           WHERE s.snapshot_id LIKE 'hanoi\_\_%' AND l.price_listed IS NOT NULL AND s.payload::text LIKE '%cho 1 đêm%'
             AND s.payload::text NOT LIKE '%cho 2 đêm%' ORDER BY l.id LIMIT 1")
  [ -n "$ID2" ] && [ -n "$ID1" ] || { echo "không tìm được căn 2 đêm và căn 1 đêm trên bản chép" >&2; exit 2; }
  DOC() { (cd "$GOC/app" && node --import tsx "$HS/ap-may-thu/doc-duong-doc.mts" "$ID2" "$ID1"); }
  DOC > "$TAM/doc-truoc.json"
  khoi 1 | chay_khoi
  DOC > "$TAM/doc-sau.json"
  node "$HS/ap-may-thu/so-doc.mjs" "$TAM/doc-truoc.json" "$TAM/doc-sau.json" "$AP" "$ID2" "$ID1"
  ;;
lui)
  chuan_hoa_chi_so   # ba bảng chỉ số của bản chép có thể cũ hơn giá đêm: tính lại một lần để «trước» là trạng thái nhất quán
  for t in $NAM; do bam "$t" > "$TAM/h0-$t"; done
  # chiều đỏ: bước cuối (410) hỏng giữa chừng → lệnh áp phải thoát khác 0 và cả năm bảng y như trước, không để số dở cho lượt đẩy cloud
  Q "ALTER TABLE listing_stats ADD CONSTRAINT ht76_hong CHECK (false) NOT VALID" > /dev/null
  if khoi 1 | chay_khoi > "$TAM/hong.log" 2>&1; then echo "AP HONG MA THOAT 0: 410 hỏng mà lệnh áp vẫn báo xong" >&2; exit 1; fi
  grep -q ht76_hong "$TAM/hong.log" || { cat "$TAM/hong.log" >&2; echo "lệnh áp đỏ mà không vì bước 410 cấy hỏng" >&2; exit 1; }
  Q "ALTER TABLE listing_stats DROP CONSTRAINT ht76_hong" > /dev/null
  for t in $NAM; do [ "$(bam "$t")" = "$(cat "$TAM/h0-$t")" ] || { echo "AP DO DANG: 410 hỏng mà bảng $t đã đổi" >&2; exit 1; }; done
  echo "chiều đỏ: 410 hỏng giữa chừng → lệnh áp thoát khác 0, 5/5 bảng y như trước"
  # chiều đỏ: ADR Hà Nội ở mục 2 lệch một đồng → lệnh áp phải lùi hết
  node -e 'const fs=require("fs");const s=fs.readFileSync(process.argv[1],"utf8");const r=s.replace(/^(\| ADR trước → sau \| [\d.]+ → )([\d.]+)/m,(_,a,b)=>a+(Number(b.replace(/\./g,""))+1));if(r===s)process.exit(2);fs.writeFileSync(process.argv[2],r)' "$AP" "$TAM/ap-lech.md"
  if node "$HS/ap-may-thu/ap-mot-giao-dich.mjs" --so-ap "$TAM/ap-lech.md" > "$TAM/lech.log" 2>&1; then echo "AP LECH SO MA THOAT 0: mục 2 lệch một đồng mà lệnh áp vẫn ghi" >&2; exit 1; fi
  grep -q "LECH SO CHAY THU: adr vn-hanoi" "$TAM/lech.log" || { cat "$TAM/lech.log" >&2; echo "lệnh áp đỏ mà không vì số lệch" >&2; exit 1; }
  for t in $NAM; do [ "$(bam "$t")" = "$(cat "$TAM/h0-$t")" ] || { echo "AP DO DANG: số lệch mà bảng $t đã đổi" >&2; exit 1; }; done
  echo "chiều đỏ: mục 2 lệch một đồng → lệnh áp thoát khác 0, 5/5 bảng y như trước"
  { khoi 3; khoi 1; echo "node '$DO' --kiem-sau"; echo "echo \"\$B\" > '$TAM/B'"; } | chay_khoi
  for t in $NAM; do [ "$(bam "$t")" != "$(cat "$TAM/h0-$t")" ] || { echo "bảng $t không đổi sau áp — so hai trạng thái giống nhau" >&2; exit 1; }; done
  B=$(cat "$TAM/B")
  dau_lui() { echo "B='$B'"; khoi 1 | grep '^P()'; echo "cd '$GOC/pipeline'"; }
  # chiều đỏ: lùi thiếu câu giá đêm thì giá đêm không về như trước
  { dau_lui; khoi 4 | grep -v '^UPDATE nights'; } | chay_khoi
  [ "$(bam dem)" != "$(cat "$TAM/h0-dem")" ] || { echo "LUI THIEU GIA DEM: thước không bắt được lùi thiếu bước giá đêm" >&2; exit 1; }
  echo "chiều đỏ: lùi thiếu câu giá đêm → giá đêm khác trước áp (LUI THIEU GIA DEM bắt được)"
  { dau_lui; khoi 4; } | chay_khoi
  n=0; for t in $NAM; do if [ "$(bam "$t")" = "$(cat "$TAM/h0-$t")" ]; then n=$((n + 1)); else echo "bảng $t sau lùi khác trước áp" >&2; fi; done
  echo "E7 lùi: $n/5 bảng về đúng như trước áp"
  [ "$n" = 5 ]
  ;;
*) echo "chế độ lạ: $CHE_DO (ap|doc|lui)" >&2; exit 2 ;;
esac
