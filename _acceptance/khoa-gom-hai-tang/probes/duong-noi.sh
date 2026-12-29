#!/usr/bin/env bash
# GT5 E7 (AC-7): offer_id có đường nối. Dùng lại trạng thái cong-tac.sh (GT5_GIU=1): DB oneinvest_gt5_bat_<hậu tố> đã chạy một lượt bật.
#   lượt bật: mọi offer_id trước lượt còn sống, rời kho, hoặc nghỉ với superseded_by trỏ đúng tin sống nhận nhiều bài nhất; tin
#   sống thừa kế khoá đa số (PL14); bảng đổi theo bài khớp S1 → S4. Tắt lại: lượt tắt đo chặt như trên, chuỗi nối từ đường chuẩn
#   còn nguyên, tập thành phần tin BẰNG đường chuẩn S1 và khác lượt bật. Chiều đỏ trên bản nhân: xoá superseded_by, trỏ tin sống
#   không chung bài, trỏ tin nghỉ → treo thoát 1 ghim offer_id; trạng thái trước lượt có khoá cũ chứa trọn bài của một tin sống
#   mà tin ấy không thừa kế → ghim tin (sửa sau S4 vòng 7: bản trước chỉ đo superseded_by có mặt).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
D=_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs
RA="$(mktemp -d)"; U() { echo "postgres://oneinvest:oneinvest@localhost:5433/$1"; }
export GT5_CHU_PID="${GT5_CHU_PID:-$$}"  # DB thử ghi sổ dưới pid của lượt này, không dưới pid cong-tac.sh đã thoát (bộ quét sẽ xoá nhầm)
export GT5_HAU="${GT5_HAU:-$$}"; BAT=oneinvest_gt5_bat_$GT5_HAU; DO=oneinvest_gt5_do_$GT5_HAU
trap 'for t in $BAT $DO; do node $D xoa --cho 300 $t >/dev/null || true; done' EXIT; trap 'exit 130' INT TERM  # xoá có chờ, sót thì sổ DB thử (dung-thu.sh)
node --test _acceptance/khoa-gom-hai-tang/probes/gt5-duong-noi.test.mjs > "$RA/ca-thuan.txt" 2>&1 || { tail -30 "$RA/ca-thuan.txt"; echo "ĐỎ: ca thuần luật đường nối (gt5-duong-noi.test.mjs) đỏ"; exit 1; }
GT5_GIU=1 GT5_RA="$RA" bash _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh > "$RA/cong-tac.txt" 2>&1 || { tail -20 "$RA/cong-tac.txt"; echo "ĐỎ: cong-tac.sh không xanh, không đo được đường nối"; exit 2; }
RC=0
# S3 = bản chụp ngay trước lượt bật (cong-tac.sh chụp sau lượt tắt cuối trên DB chuẩn, rồi đổi tên DB đó thành $BAT và bật).
echo "== sau lượt bật"
DATABASE_URL="$(U $BAT)" node $D treo "$RA/s3.json" || RC=1
[ -s "$RA/bang-doi.tsv" ] && node $D bang-doi "$RA/bang-doi.tsv" "$RA/s1.json" "$RA/s4.json" || { echo "ĐỎ: không có hoặc lệch bảng đổi theo bài"; RC=1; }
# Chiều đỏ trên bản nhân: một tin nghỉ có đường nối, phá đường nối ba cách — mỗi cách treo phải thoát 1 và ghim đúng offer_id.
echo "== chiều đỏ: phá đường nối của một tin nghỉ (bản nhân)"
node $D nhan $BAT $DO >/dev/null
PHA() {  # PHA <cách> [offer_id]: chon | null | song | nghi — in offer_id được chọn hoặc superseded_by mới
  DATABASE_URL="$(U $DO)" node -e '
const pg=require(process.argv[1]); const [cach,id]=process.argv.slice(3); const c=new pg.Client({connectionString:process.env.DATABASE_URL});
const CAU={
  chon:[`SELECT offer_id AS v FROM sale_offer_records WHERE source=$$S03$$ AND retired_at IS NOT NULL AND superseded_by IS NOT NULL AND offer_id = ANY($1::text[]) ORDER BY offer_id LIMIT 1`,[Object.keys(require(process.argv[2]))]],
  null:[`UPDATE sale_offer_records SET superseded_by=NULL WHERE offer_id=$1 RETURNING $$NULL$$ AS v`,[id]],
  song:[`UPDATE sale_offer_records SET superseded_by=(SELECT l.offer_id FROM sale_offer_records l WHERE l.source=$$S03$$ AND l.retired_at IS NULL AND NOT (l.post_ids && (SELECT post_ids FROM sale_offer_records WHERE offer_id=$1)) ORDER BY l.offer_id LIMIT 1) WHERE offer_id=$1 RETURNING superseded_by AS v`,[id]],
  nghi:[`UPDATE sale_offer_records SET superseded_by=(SELECT l.offer_id FROM sale_offer_records l WHERE l.source=$$S03$$ AND l.retired_at IS NOT NULL AND l.offer_id<>$1 ORDER BY l.offer_id LIMIT 1) WHERE offer_id=$1 RETURNING superseded_by AS v`,[id]],
}[cach];
c.connect().then(async()=>{const r=await c.query(...CAU);console.log(r.rows[0]?.v??"");await c.end()})' "$ROOT/pipeline/node_modules/pg" "$RA/s3.json" "$@"
}
DO_PHAI() {  # DO_PHAI <mô tả> <offer_id> [đối số treo…]: treo trên bản nhân phải thoát 1 và ghim offer_id
  local mt="$1" id="$2"; shift 2
  if DATABASE_URL="$(U ${DB_DO:-$DO})" node $D treo "$@" > "$RA/do.txt"; then cat "$RA/do.txt"; echo "ĐỎ: thước mù — $mt ($id) mà vẫn xanh"; RC=1
  elif grep -qF "$id" "$RA/do.txt"; then echo "đạt: chiều đỏ «${mt}» ghim $id"; else cat "$RA/do.txt"; echo "ĐỎ: chiều đỏ «${mt}» không ghim $id"; RC=1; fi
}
ID="$(PHA chon)"
if [ -z "$ID" ]; then echo "ĐỎ: không có tin nghỉ nào có superseded_by để phá"; RC=1
else
  [ "$(PHA null "$ID")" = NULL ] && DO_PHAI "xoá superseded_by" "$ID" "$RA/s3.json" || { echo "ĐỎ: không cấy được superseded_by rỗng"; RC=1; }
  [ -n "$(PHA song "$ID")" ] && DO_PHAI "superseded_by trỏ tin sống không chung bài nào" "$ID" "$RA/s3.json" || { echo "ĐỎ: không cấy được đích sai (tin sống)"; RC=1; }
  [ -n "$(PHA nghi "$ID")" ] && DO_PHAI "superseded_by trỏ tin đã nghỉ" "$ID" "$RA/s3.json" || { echo "ĐỎ: không cấy được đích sai (tin nghỉ)"; RC=1; }
fi
# Chiều đỏ thừa kế đa số: trạng thái trước lượt (bản chép của tệp bản ghi) có thêm một khoá cũ chứa trọn bài của tin sống T và T
# không còn khoá của chính nó — T lẽ ra thừa kế khoá ấy, treo phải ghim T. Đo trên $BAT, chỉ đọc.
cp "$RA/s3.json" "$RA/s3x.json"
T="$(node -e '
const fs=require("fs"); const {createHash}=require("crypto"); const [s4,bg,ra]=process.argv.slice(1);
const song=JSON.parse(fs.readFileSync(s4,"utf8")); const b=JSON.parse(fs.readFileSync(bg,"utf8"));
const t=Object.keys(song).sort().find((k)=>song[k].length>0); if(!t){process.exit(0)}
delete b[t]; const osk="gt5-dot-bien-thua-ke"; b["offer_"+createHash("sha256").update("S03|"+osk).digest("hex").slice(0,16)]=[osk,1,song[t].map(String)];
fs.writeFileSync(ra,JSON.stringify(b)); console.log(t)' "$RA/s4.json" "$RA/s3.json.ban-ghi.json" "$RA/s3x.json.ban-ghi.json")"
if [ -z "$T" ]; then echo "ĐỎ: không có tin sống để cấy đột biến thừa kế"; RC=1
else DB_DO=$BAT DO_PHAI "tin sống không thừa kế khoá cũ chứa trọn bài của nó" "$T" "$RA/s3x.json"; fi
echo "== tắt lại"
DATABASE_URL="$(U $BAT)" node $D cong-tac tat "tat lai"
DATABASE_URL="$(U $BAT)" node pipeline/transform-zalo.mjs > "$RA/log-tat.txt" 2>&1 || { tail -5 "$RA/log-tat.txt"; echo "ĐỎ: transform tắt lại lỗi"; RC=1; }
DATABASE_URL="$(U $BAT)" node $D treo "$RA/s4.json" || RC=1  # s4 = ngay trước lượt tắt, kèm tệp bản ghi
DATABASE_URL="$(U $BAT)" node $D treo --chuoi "$RA/s3.json" || RC=1
DATABASE_URL="$(U $BAT)" node $D chup "$RA/s5.json"
# AC-7 «tắt lại thì tin quay về khoá cũ» (khoá = khoá gom; thiết kế: «Tắt: khoá cũ, thành phần tin không đổi»): tập thành phần tin
# sau tắt BẰNG đường chuẩn, và khác lượt bật. Mã tin không bắt buộc về mã S1 — luật thừa kế đa số chọn theo bản ghi lúc tắt; mã cũ
# không mất đường nối đã đo bằng treo ở trên. Dòng «so sánh:» in số offer_id lệch để người đọc thấy.
node $D so-sanh "$RA/s1.json" "$RA/s5.json" thanh-phan || { echo "ĐỎ: tắt lại mà thành phần tin không quay về đường chuẩn"; RC=1; }
node $D so-sanh "$RA/s4.json" "$RA/s5.json" khac || { echo "ĐỎ: tắt lại mà thành phần tin vẫn như lượt bật"; RC=1; }
[ $RC = 0 ] && echo "XANH: duong-noi" || echo "ĐỎ: duong-noi"
exit $RC
