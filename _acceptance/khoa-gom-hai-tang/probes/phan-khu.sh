#!/usr/bin/env bash
# GT5 E5 (AC-5): bản chép DB, công tắc bật, một lượt nạp, kiểm từng tin của danh sách đóng băng (gt5-phan-khu.mjs).
# Chiều đỏ: bản nhân, cấy bài của một tin mới sang tin mới khác của cùng tin đóng băng (một tin hai phân khu) → thoát 1 ghim offer_id.
# Chiều đỏ 2 (sửa vòng 1, soát vòng 2): bản nhân khác, cho nghỉ đúng các tin mới chứa bài của một khoá phân khu của một tin đóng băng
# (trọn nhóm bài một phân khu rơi khỏi tin sống) → thoát 1 ghim offer_id đóng băng; bản cũ đếm bài mất là «tin mới» riêng nên báo tách đúng.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
D=_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs; K=_acceptance/khoa-gom-hai-tang/probes/gt5-phan-khu.mjs
. _acceptance/khoa-gom-hai-tang/probes/dung-thu.sh  # dung_thu: nguồn chép theo GT5_NGUON (M5: oneinvest_may_thu)
DB_=_acceptance/khoa-gom-hai-tang/dong-bang/phan-khu.json; U() { echo "postgres://oneinvest:oneinvest@localhost:5433/$1"; }
RA="$(mktemp -d)"; trap 'for t in oneinvest_gt5_pk oneinvest_gt5_pk_do oneinvest_gt5_pk_mat; do node $D xoa $t >/dev/null 2>&1 || true; done' EXIT
dung_thu oneinvest_gt5_pk || { echo "ĐỎ: không chép được DB thử"; exit 2; }
# Bài của danh sách đóng băng còn trong tin S03 sống sau một lượt nạp KHOÁ CŨ trên chính bản chép (công tắc phải đang tắt) — tách «mất vì
# dữ liệu» khỏi «mất vì khoá mới» (soát vòng 2 lượt 3: không dựa vào trạng thái cũ của nguồn).
CT="$(DATABASE_URL="$(U oneinvest_gt5_pk)" node --input-type=module -e '
import pg from "'"$ROOT"'/pipeline/node_modules/pg/lib/index.js"; import { congTacGom } from "'"$ROOT"'/pipeline/lib/gom-tin.mjs";
const c=new pg.Client({connectionString:process.env.DATABASE_URL}); await c.connect(); console.log(await congTacGom(c)); await c.end();')"
[ "$CT" = tat ] || { echo "ĐỎ: công tắc của bản chép không tắt («${CT}») — không dựng được lượt khoá cũ"; exit 2; }
DATABASE_URL="$(U oneinvest_gt5_pk)" node pipeline/transform-zalo.mjs > "$RA/log-tat.txt" 2>&1 || { tail -5 "$RA/log-tat.txt"; echo "ĐỎ: transform khoá cũ lỗi"; exit 1; }
DATABASE_URL="$(U oneinvest_gt5_pk)" node -e '
const pg=require(process.argv[1]); const db=require(process.argv[2]); const c=new pg.Client({connectionString:process.env.DATABASE_URL});
c.connect().then(async()=>{ const ids=db.tin.flatMap(t=>t.bai.map(b=>b.post_id));
 const r=await c.query(`SELECT DISTINCT unnest(post_ids) AS p FROM sale_offer_records WHERE source=$$S03$$ AND retired_at IS NULL AND post_ids && $1::text[]`,[ids]);
 await c.end(); console.log(JSON.stringify(r.rows.map(x=>x.p).filter(p=>ids.includes(p)))); }).catch(e=>{console.error(e.message);process.exit(1)})' \
  "$ROOT/pipeline/node_modules/pg" "$ROOT/$DB_" > "$RA/song-truoc.json" || { echo "ĐỎ: không đọc được tin sống trước lượt nạp"; exit 2; }
export GT5_SONG_TRUOC="$RA/song-truoc.json"
DATABASE_URL="$(U oneinvest_gt5_pk)" node $D cong-tac bat "phan-khu probe" >/dev/null || { echo "ĐỎ: không bật được công tắc trên bản chép"; exit 2; }
DATABASE_URL="$(U oneinvest_gt5_pk)" node pipeline/transform-zalo.mjs > "$RA/log.txt" 2>&1 || { tail -5 "$RA/log.txt"; echo "ĐỎ: transform bật lỗi"; exit 1; }
DATABASE_URL="$(U oneinvest_gt5_pk)" node $K $DB_; RC=$?
echo "== chiều đỏ: cấy một tin hai phân khu"
node $D nhan oneinvest_gt5_pk oneinvest_gt5_pk_do >/dev/null || { echo "ĐỎ: không nhân được bản chép cho chiều đỏ"; exit 2; }
CAY="$(DATABASE_URL="$(U oneinvest_gt5_pk_do)" node -e '
const pg=require(process.argv[1]); const db=require(process.argv[2]); const c=new pg.Client({connectionString:process.env.DATABASE_URL});
c.connect().then(async()=>{
 for (const t of db.tin) { const k=new Map(); for (const b of t.bai) k.set(b.khoa.join("+"), [...(k.get(b.khoa.join("+"))??[]), b.post_id]);
  if (k.size<2) continue; const [[,a],[,b]]=[...k];
  const r=await c.query(`SELECT offer_id, post_ids FROM sale_offer_records WHERE source=$$S03$$ AND retired_at IS NULL AND post_ids && $1::text[]`,[[a[0],b[0]]]);
  if (r.rows.length<2) continue; const [x,y]=r.rows; const p=y.post_ids.find(q=>b.includes(q)||a.includes(q));
  await c.query(`UPDATE sale_offer_records SET post_ids = array_append(array_remove(post_ids,$2), $2) WHERE offer_id=$1`,[x.offer_id,p]);
  await c.query(`UPDATE sale_offer_records SET post_ids = array_remove(post_ids,$2) WHERE offer_id=$1`,[y.offer_id,p]);
  console.log(x.offer_id); break; }
 await c.end(); })' "$ROOT/pipeline/node_modules/pg" "$ROOT/$DB_")"
if [ -z "$CAY" ]; then echo "ĐỎ: không cấy được (không tin đóng băng nào đã tách)"; RC=1
elif DATABASE_URL="$(U oneinvest_gt5_pk_do)" node $K $DB_ > "$RA/do.txt"; then cat "$RA/do.txt"; echo "ĐỎ: thước mù — cấy hai phân khu vào $CAY mà vẫn xanh"; RC=1
else grep -qF "$CAY" "$RA/do.txt" && echo "đạt: chiều đỏ ghim $CAY" || { tail -3 "$RA/do.txt"; echo "ĐỎ: chiều đỏ không ghim $CAY"; RC=1; }; fi
echo "== chiều đỏ 2: bài rơi khỏi tin sống không được tính là tin"
node $D nhan oneinvest_gt5_pk oneinvest_gt5_pk_mat >/dev/null || { echo "ĐỎ: không nhân được bản chép cho chiều đỏ 2"; exit 2; }
MAT="$(DATABASE_URL="$(U oneinvest_gt5_pk_mat)" node -e '
const pg=require(process.argv[1]); const db=require(process.argv[2]); const song=new Set(require(process.argv[3])); const c=new pg.Client({connectionString:process.env.DATABASE_URL});
c.connect().then(async()=>{
 for (const t of db.tin) { const k=new Map(); for (const b of t.bai) k.set(b.khoa.join("+"), [...(k.get(b.khoa.join("+"))??[]), b.post_id]);
  if (k.size!==2) continue; const [,mot]=[...k][1]; if (!mot.every(p=>song.has(p))) continue;
  // cho nghỉ đúng các tin sống chứa bài của MỘT khoá phân khu → bài còn sống chỉ phủ một khoá
  const r=await c.query(`SELECT offer_id FROM sale_offer_records WHERE source=$$S03$$ AND retired_at IS NULL AND post_ids && $1::text[]`,[mot]);
  if (!r.rows.length) continue;
  await c.query(`UPDATE sale_offer_records SET retired_at=now() WHERE offer_id = ANY($1::text[])`,[r.rows.map(x=>x.offer_id)]);
  console.log(t.offer_id); break; }
 await c.end(); })' "$ROOT/pipeline/node_modules/pg" "$ROOT/$DB_" "$GT5_SONG_TRUOC")"
if [ -z "$MAT" ]; then echo "ĐỎ: chiều đỏ 2 không dựng được (không tin đóng băng nào đã tách)"; RC=1
elif DATABASE_URL="$(U oneinvest_gt5_pk_mat)" node $K $DB_ > "$RA/mat.txt"; then cat "$RA/mat.txt"; echo "ĐỎ: thước mù — bài của $MAT rơi khỏi tin sống mà vẫn xanh"; RC=1
else grep -F "$MAT" "$RA/mat.txt" | grep -qF "không còn trong tin sống" && echo "đạt: chiều đỏ 2 ghim $MAT" || { tail -3 "$RA/mat.txt"; echo "ĐỎ: chiều đỏ 2 không ghim $MAT"; RC=1; }; fi
[ $RC = 0 ] && echo "XANH: phan-khu" || echo "ĐỎ: phan-khu"
exit $RC
