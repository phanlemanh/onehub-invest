#!/usr/bin/env bash
# GT5 E10 (AC-10): không phá lượt nạp. Bản chép DB máy thu, công tắc bật:
#   hai lượt nạp → lượt hai 0 tin đổi thành phần; in số tin trước/sau theo khu, số tin chạm lát hai-khu-ghep-b, thời gian bước gom;
#   snapshot: mọi tệp có trước lượt đo còn nguyên tên và cỡ (bộ thu máy thu vẫn ghi bản mới trong lúc đo — tệp mới đếm riêng); số post thử bị gạt bằng nhau và > 0.
#   Phát lại theo lát ngày (7 ngày cuối của captured_at, mỗi ngày một lượt) → thành phần cuối bằng một lượt toàn bộ; mọi offer_id đổi
#   giữa lát có đường nối; in số lần lật.
# Chiều đỏ: đột biến khoá không tất định (độ giống chữ ngẫu nhiên) → lượt hai đổi tin, thoát 1 ghim offer_id.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
D=_acceptance/khoa-gom-hai-tang/probes/gt5-db.mjs; H=_acceptance/khoa-gom-hai-tang/probes/gt5-chay-thu.mjs
. _acceptance/khoa-gom-hai-tang/probes/dung-thu.sh  # dung_thu: nguồn chép theo GT5_NGUON (M5: oneinvest_may_thu)
U() { echo "postgres://oneinvest:oneinvest@localhost:5433/$1"; }
SNAP="${GT5_SNAP:-$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/collector/snapshots}"
. _acceptance/khoa-gom-hai-tang/probes/cay-rieng.sh  # chiều đỏ cấy đột biến trong cây riêng (S4 vòng 4)
cay_rieng CAY || exit 2
F=$CAY/pipeline/lib/gom-tin-hai-tang.mjs; RA="$(mktemp -d)"; cp "$F" "$RA/goc.mjs"
tra_lai() { cay_rieng_go "$CAY"; for t in oneinvest_gt5_ct1 oneinvest_gt5_ct2 oneinvest_gt5_ct3 oneinvest_gt5_ct4; do node $D xoa $t >/dev/null 2>&1 || true; done; }
trap tra_lai EXIT
RC=0
ke_snap() { [ -d "$SNAP" ] || return 0; find "$SNAP" -type f -print0 | xargs -0 stat -f '%N %z' | sort; }
# Chốt chặn bàn đo: một lượt nạp quá GT5_TRAN_LAT giây (mặc định 900 = 15′) → in câu đang chạy lâu nhất trên DB đó kèm
# EXPLAIN (GENERIC_PLAN), dừng transform, thoát 2 (bàn đo, không phải kết luận về vật). Trap tra_lai xoá DB WITH (FORCE).
TRAN_LAT="${GT5_TRAN_LAT:-900}"
PSQ() { docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -At "$@"; }
ke_hoach() {
  local q; q="$(PSQ -d postgres -c "SELECT query FROM pg_stat_activity WHERE datname = '$1' AND state = 'active' AND pid <> pg_backend_pid() ORDER BY query_start LIMIT 1")"
  echo "  câu đang chạy: $(printf '%s' "$q" | tr -s ' \n' ' ' | cut -c1-400)"
  [ -n "$q" ] && printf 'EXPLAIN (GENERIC_PLAN) %s' "$q" | PSQ -d "$1" 2>&1 | head -80
}
nap() { local db=$1 nhan=$2 tz=${3:-pipeline/transform-zalo.mjs}; local t0=$SECONDS p
  DATABASE_URL="$(U "$db")" node "$tz" > "$RA/$nhan.txt" 2>&1 & p=$!
  while kill -0 "$p" 2>/dev/null; do
    if [ $((SECONDS - t0)) -ge "$TRAN_LAT" ]; then
      echo "ĐỎ: $nhan quá ${TRAN_LAT}s trên $db (bàn đo) — kế hoạch câu đang chạy:"; ke_hoach "$db"; kill -TERM "$p" 2>/dev/null; wait "$p" 2>/dev/null; exit 2
    fi
    sleep 5
  done
  wait "$p" || { tail -5 "$RA/$nhan.txt"; echo "ĐỎ: transform lỗi ($nhan)"; exit 1; }; echo "  $nhan: $((SECONDS - t0))s · $(grep -o 'gom hai tầng: BẬT[^·]*' "$RA/$nhan.txt") · $(grep -o 'gạt [0-9]* post thử' "$RA/$nhan.txt")"; }
ke_snap > "$RA/snap0.txt"; echo "snapshot trước: $(wc -l < "$RA/snap0.txt" | tr -d " ") tệp"
dung_thu oneinvest_gt5_ct1 || { echo "ĐỎ: không chép được DB thử"; exit 2; }
DATABASE_URL="$(U oneinvest_gt5_ct1)" node $D chup "$RA/s0.json"
node $D nhan oneinvest_gt5_ct1 oneinvest_gt5_ct3 >/dev/null; node $D nhan oneinvest_gt5_ct1 oneinvest_gt5_ct4 >/dev/null
DATABASE_URL="$(U oneinvest_gt5_ct1)" node $D cong-tac bat "chay-thu"
echo "== hai lượt nạp, công tắc bật"
nap oneinvest_gt5_ct1 luot1; DATABASE_URL="$(U oneinvest_gt5_ct1)" node $D chup "$RA/s1.json"
nap oneinvest_gt5_ct1 luot2; DATABASE_URL="$(U oneinvest_gt5_ct1)" node $D chup "$RA/s2.json"
node $D so-sanh "$RA/s1.json" "$RA/s2.json" bang || RC=1
DATABASE_URL="$(U oneinvest_gt5_ct1)" node $H thong-ke "$RA/s0.json" "$RA/s1.json"
T1="$(grep -o 'gạt [0-9]*' "$RA/luot1.txt")"; T2="$(grep -o 'gạt [0-9]*' "$RA/luot2.txt")"
if [ -n "$T1" ] && [ "$T1" = "$T2" ] && [ "${T1#gạt }" -gt 0 ]; then echo "đạt: post thử bị gạt như nhau ($T1)"; else echo "ĐỎ: post thử gạt lệch ($T1 / $T2)"; RC=1; fi
echo "== phát lại theo lát ngày (7 ngày cuối)"
DATABASE_URL="$(U oneinvest_gt5_ct3)" node $D cong-tac bat "phat lai"; DATABASE_URL="$(U oneinvest_gt5_ct4)" node $D cong-tac bat "toan bo"
NGAY="$(DATABASE_URL="$(U oneinvest_gt5_ct3)" node $H cat-lat 7)"; echo "  ngày: $NGAY"
# cat-lat chuyển bảy ngày bài khỏi stg_zalo_posts: phân tích lại rồi in kế hoạch câu đọc offer_building từng kẹt ở lát 0 (04/12).
phan_tich oneinvest_gt5_ct3 || exit 2
echo "  kế hoạch câu đọc tin chưa gắn (nguyen-van-theo-tin-ghi.mjs) trên oneinvest_gt5_ct3:"
PSQ -d oneinvest_gt5_ct3 -c "EXPLAIN (GENERIC_PLAN) SELECT o.offer_id, o.post_ids FROM sale_offers o LEFT JOIN offer_building ob USING (offer_id)
  WHERE o.source = 'S03' AND o.property_type = 'apartment' AND ob.status IS DISTINCT FROM 'gan' AND (\$1::text[] IS NULL OR o.offer_id = ANY (\$1))" 2>&1 | head -60
LAT=0; nap oneinvest_gt5_ct3 lat0; DATABASE_URL="$(U oneinvest_gt5_ct3)" node $D chup "$RA/l0.json"
for d in $NGAY; do
  LAT=$((LAT+1))
  DATABASE_URL="$(U oneinvest_gt5_ct3)" node $H tra-lat "$d"
  nap oneinvest_gt5_ct3 "lat$LAT"; DATABASE_URL="$(U oneinvest_gt5_ct3)" node $D chup "$RA/l$LAT.json"
  DATABASE_URL="$(U oneinvest_gt5_ct3)" node $D treo "$RA/l$((LAT-1)).json" > "$RA/treo$LAT.txt" || { cat "$RA/treo$LAT.txt"; RC=1; }
  grep -E "^(đường nối|thừa kế đa số):" "$RA/treo$LAT.txt" | sed "s/^/  lát $LAT · /"  # số đo của mỗi lát lên đầu ra cả khi xanh
done
nap oneinvest_gt5_ct4 toanbo; DATABASE_URL="$(U oneinvest_gt5_ct4)" node $D chup "$RA/tb.json"
node $H thanh-phan "$RA/l$LAT.json" "$RA/tb.json" || RC=1
echo "  số tin nghỉ do lật offer_id giữa lát: $(cat "$RA"/treo*.txt 2>/dev/null | grep -o '[0-9]* nghỉ' | awk '{s+=$1} END {print s+0}')"
echo "== chiều đỏ: khoá không tất định"
python3 - "$F" <<'PY' || { echo "ĐỎ: không cấy được đột biến khoá không tất định (neo lệch)"; exit 2; }
import sys; p=sys.argv[1]; t=open(p).read(); a="doGiong(x.chu, y.chu)"; assert a in t; open(p,"w").write(t.replace(a,"Math.random()",1))
PY
node $D nhan oneinvest_gt5_ct1 oneinvest_gt5_ct2 >/dev/null
nap oneinvest_gt5_ct2 dot1 "$CAY/pipeline/transform-zalo.mjs"; DATABASE_URL="$(U oneinvest_gt5_ct2)" node $D chup "$RA/d1.json"
nap oneinvest_gt5_ct2 dot2 "$CAY/pipeline/transform-zalo.mjs"; DATABASE_URL="$(U oneinvest_gt5_ct2)" node $D chup "$RA/d2.json"; cp "$RA/goc.mjs" "$F"
if node $D so-sanh "$RA/d1.json" "$RA/d2.json" bang > "$RA/do.txt"; then cat "$RA/do.txt"; echo "ĐỎ: thước mù — khoá không tất định mà lượt hai không đổi"; RC=1
else grep ĐỎ "$RA/do.txt" | sed 's/^ĐỎ/đạt (đột biến bị bắt)/'; fi
ke_snap > "$RA/snap1.txt"
N0="$(wc -l < "$RA/snap0.txt" | tr -d ' ')"; MAT="$(comm -23 "$RA/snap0.txt" "$RA/snap1.txt" | wc -l | tr -d ' ')"; MOI="$(comm -13 "$RA/snap0.txt" "$RA/snap1.txt" | wc -l | tr -d ' ')"
echo "snapshot sau: tệp cũ đổi hoặc mất $MAT · tệp mới (bộ thu ghi trong lúc đo) $MOI"
if [ "$N0" -gt 0 ] && [ "$MAT" = 0 ]; then echo "đạt: không tệp snapshot cũ nào đổi ($N0 tệp)"; else echo "ĐỎ: snapshot cũ đổi hoặc mất ($MAT), hoặc thư mục rỗng"; comm -23 "$RA/snap0.txt" "$RA/snap1.txt" | head -3; RC=1; fi
[ $RC = 0 ] && echo "XANH: chay-thu" || echo "ĐỎ: chay-thu"
exit $RC
