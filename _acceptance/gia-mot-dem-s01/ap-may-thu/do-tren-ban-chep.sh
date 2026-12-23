#!/usr/bin/env bash
# do-tren-ban-chep.sh — HT76 E5, E6, E7 (_acceptance/gia-mot-dem-s01): chạy ĐÚNG các khối lệnh của ap.md trên DB của lượt
# (bản chép DB máy thu), không bao giờ trên DB máy thu hay bản chép gốc.
#   bash db/db-thu.sh oneinvest_suite_ht76 --chay bash _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh ap|doc|lui
# ap  — E5: kiểm trước, lệnh áp (khối 1), kiểm sau so mục 2; cột khác của căn, số đêm, tập đêm trống không đổi.
# doc — E6: đọc giá qua hàm thật của app và route /v1/listings của data-api trước và sau lệnh áp.
# lui — E7: sao lưu (khối 3) → áp (khối 1) → kiểm sau (khối 5) → lùi (khối 4); năm bảng về đúng như trước, so bằng băm. Mỗi lý do dừng
#       của lệnh áp (bước SQL hỏng, CẢNH BÁO, sáu ô số lệch) và của lệnh lùi (SQL hỏng, bản sao lưu dở,
#       bản sao lưu chụp sau khi áp) có một ca đỏ: thoát khác 0, năm bảng không đổi. Chưa có ca cho chờ khoá quá 120 giây.
set -euo pipefail
CHE_DO=${1:?dùng: do-tren-ban-chep.sh ap|doc|lui}
GOC=$(cd "$(dirname "$0")/../../.." && pwd)
HS=$GOC/_acceptance/gia-mot-dem-s01
AP=$HS/ap-may-thu/ap.md
DO=$HS/do/do-gia-mot-dem.mjs
: "${DATABASE_URL:?chạy dưới bash db/db-thu.sh oneinvest_suite_ht76 --chay …}"
DB=${DATABASE_URL%%\?*}; DB=${DB##*/}
[[ $DB =~ ^oneinvest_suite_[a-z0-9_]+$ ]] || { echo "từ chối: DB «${DB}» không phải DB của lượt (oneinvest_suite_*)" >&2; exit 2; }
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
chay_khoi() { local s; s=$(cat); [ -n "$s" ] || { echo "khối rỗng — ap.md đổi khuôn?" >&2; exit 2; }
  # khối sau khi đổi đích mà còn trỏ DB chung thì không chạy
  if printf '%s\n' "$s" | grep -Eq '5433/oneinvest([^_]|$)|-d +oneinvest( |$)|127\.0\.0\.1|--dbname|~/onehub-backups'; then echo "khối của ap.md còn trỏ DB hay thư mục thật — không chạy" >&2; exit 2; fi
  bash -euo pipefail -c "$s"; }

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
  y_nguyen() { local t; for t in $NAM; do [ "$(bam "$t")" = "$(cat "$TAM/$1-$t")" ] || { echo "GHI DO DANG: $2 mà bảng $t đã đổi" >&2; exit 1; }; done; }
  # phai_do <ca> <mẫu grep phải có> <mốc băm h0|h1> — chạy lệnh ở stdin: phải thoát khác 0, vì đúng lý do ấy, và năm bảng y như mốc
  phai_do() {
    if chay_khoi > "$TAM/do.log" 2>&1; then echo "HONG MA THOAT 0: $1 mà lệnh vẫn báo xong" >&2; exit 1; fi
    grep -q "$2" "$TAM/do.log" || { cat "$TAM/do.log" >&2; echo "lệnh đỏ mà không vì $1" >&2; exit 1; }
    y_nguyen "$3" "$1"; echo "chiều đỏ: $1 → thoát khác 0, 5/5 bảng không đổi"
  }
  AP_LENH="node '$HS/ap-may-thu/ap-mot-giao-dich.mjs'"
  # 1. bước SQL cuối (410) hỏng giữa chừng
  Q "ALTER TABLE listing_stats ADD CONSTRAINT ht76_hong CHECK (false) NOT VALID" > /dev/null
  khoi 1 | phai_do "410 hỏng giữa chừng" ht76_hong h0
  Q "ALTER TABLE listing_stats DROP CONSTRAINT ht76_hong" > /dev/null
  # 2. CẢNH BÁO: một căn đang có giá mà bản thu mang nhãn lạ «cho 2 tuần»
  Q "DROP TABLE IF EXISTS ht76_tho; CREATE TABLE ht76_tho AS SELECT s.snapshot_id, s.listing_id, s.payload FROM stg_abnb_listings s
      WHERE s.listing_id = (SELECT s2.listing_id FROM stg_abnb_listings s2 JOIN listings l ON l.id = 'abnb_' || s2.listing_id
        WHERE s2.snapshot_id LIKE 'hanoi\_\_%' AND l.price_listed IS NOT NULL AND s2.payload::text LIKE '%cho 2 đêm%'
          AND s2.snapshot_id = (SELECT max(m.snapshot_id) FROM stg_abnb_listings m WHERE m.listing_id = s2.listing_id AND m.snapshot_id LIKE 'hanoi\_\_%')
        ORDER BY 1 LIMIT 1);
     UPDATE stg_abnb_listings s SET payload = replace(s.payload::text, 'cho 2 đêm', 'cho 2 tuần')::jsonb FROM ht76_tho t WHERE t.snapshot_id = s.snapshot_id AND t.listing_id = s.listing_id" > /dev/null
  khoi 1 | phai_do "một căn có nhãn lạ (CẢNH BÁO)" "DỪNG: có CẢNH BÁO" h0
  grep -q "cho 2 tuần" "$TAM/do.log" || { cat "$TAM/do.log" >&2; echo "CẢNH BÁO không nêu nhãn đã cấy" >&2; exit 1; }
  Q "UPDATE stg_abnb_listings s SET payload = t.payload FROM ht76_tho t WHERE t.snapshot_id = s.snapshot_id AND t.listing_id = s.listing_id" > /dev/null
  # 3. số mục 2 lệch một đồng: cả sáu ô một lượt (phép so phải gọi tên đủ sáu), rồi chỉ ô cuối (một ô lệch cũng đủ dừng)
  lech() { node -e '
    const fs = require("fs"), [vao, ra, chi] = process.argv.slice(1); let n = 0;
    const r = fs.readFileSync(vao, "utf8").split("\n").map((d) => !/^\| (ADR|RevPAR) trước → sau \|/.test(d) ? d
      : d.replace(/→ ([\d.]+)(?= \|)/g, (g, x) => (++n, chi === "het" || n === Number(chi) ? "→ " + (Number(x.replace(/\./g, "")) + 1) : g))).join("\n");
    if (n !== 6) { console.error(`mục 2 có ${n} ô số, cần 6`); process.exit(2); }
    fs.writeFileSync(ra, r)' "$AP" "$TAM/ap-lech.md" "$1"; }
  lech het; echo "$AP_LENH --so-ap '$TAM/ap-lech.md'" | phai_do "sáu ô số mục 2 lệch một đồng" "LECH SO CHAY THU" h0
  for tt in vn-hanoi vn-hcmc vn-hai-phong; do for k in adr revpar; do
    grep -q "LECH SO CHAY THU: $k $tt " "$TAM/do.log" || { echo "SOT O SO: lệnh áp không so $k $tt với mục 2" >&2; exit 1; }
  done; done
  lech 6; echo "$AP_LENH --so-ap '$TAM/ap-lech.md'" | phai_do "chỉ ô RevPAR Hải Phòng lệch một đồng" "LECH SO CHAY THU: revpar vn-hai-phong" h0
  # đường xanh: từng khối của ap.md chạy ở một shell riêng, không bơm biến — khối nào thiếu biến thì đỏ ở đây
  khoi 3 | chay_khoi > "$TAM/k3"; cat "$TAM/k3"; grep -q "SAO LƯU ĐỦ" "$TAM/k3"
  khoi 1 | chay_khoi
  khoi 5 > "$TAM/k5"; grep -q -- '--kiem-sau --so-ap' "$TAM/k5" || { echo "khối 5 của ap.md không còn lệnh kiểm sau kèm --so-ap" >&2; exit 2; }
  grep -v '^tail ' "$TAM/k5" | chay_khoi   # bỏ dòng xem nhật ký đồng bộ: bản chép không có lượt đẩy cloud
  for t in $NAM; do [ "$(bam "$t")" != "$(cat "$TAM/h0-$t")" ] || { echo "bảng $t không đổi sau áp — so hai trạng thái giống nhau" >&2; exit 1; }; done
  for t in $NAM; do bam "$t" > "$TAM/h1-$t"; done
  # 4. lệnh lùi hỏng giữa chừng: năm bảng y như ngay sau áp
  Q "ALTER TABLE listing_stats ADD CONSTRAINT ht76_hong CHECK (false) NOT VALID" > /dev/null
  khoi 4 | phai_do "lệnh lùi hỏng giữa chừng" ht76_hong h1
  Q "ALTER TABLE listing_stats DROP CONSTRAINT ht76_hong" > /dev/null
  # 5. bản sao lưu dở: tệp giá đêm cụt một dòng
  read -r B _ < "$TAM/truoc-ht76.du"; cp "$B-dem.tsv" "$TAM/dem-du"; sed '$d' "$TAM/dem-du" > "$B-dem.tsv"
  khoi 4 | phai_do "bản sao lưu cụt một dòng" "SAO LƯU DỞ" h1
  cp "$TAM/dem-du" "$B-dem.tsv"
  # 6. sao lưu lần nữa SAU khi áp rồi lùi: bản ấy mang giá mới, phải từ chối chứ không báo đã lùi
  cp "$TAM/truoc-ht76.du" "$TAM/du-dung"; khoi 3 | chay_khoi > /dev/null
  [ "$(cat "$TAM/truoc-ht76.du")" != "$(cat "$TAM/du-dung")" ] || { echo "bản sao lưu thứ hai trùng tên bản đầu — ca đỏ 6 rỗng" >&2; exit 1; }
  khoi 4 | phai_do "bản sao lưu chụp sau khi áp" "KHONG CO GI DE LUI" h1
  cp "$TAM/du-dung" "$TAM/truoc-ht76.du"
  # chiều đỏ: lùi thiếu câu giá đêm thì giá đêm không về như trước
  khoi 4 | grep -v '^UPDATE nights' | chay_khoi
  [ "$(bam dem)" != "$(cat "$TAM/h0-dem")" ] || { echo "LUI THIEU GIA DEM: thước không bắt được lùi thiếu bước giá đêm" >&2; exit 1; }
  echo "chiều đỏ: lùi thiếu câu giá đêm → giá đêm khác trước áp (LUI THIEU GIA DEM bắt được)"
  khoi 4 | chay_khoi
  n=0; for t in $NAM; do if [ "$(bam "$t")" = "$(cat "$TAM/h0-$t")" ]; then n=$((n + 1)); else echo "bảng $t sau lùi khác trước áp" >&2; fi; done
  echo "E7 lùi: $n/5 bảng về đúng như trước áp"
  [ "$n" = 5 ]
  ;;
*) echo "chế độ lạ: $CHE_DO (ap|doc|lui)" >&2; exit 2 ;;
esac
