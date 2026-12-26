#!/bin/bash
# thu-duoi-s06.sh — wrapper launchd cho «thu đuôi» S06 (claudedp-2511-29, theo
# đề xuất TRẢ claudedp-2511-24): mỗi nhịp 3–5 phút chạy bộ thu đuôi từng vùng,
# rồi chọn-nạp TỐI ĐA 1 snapshot/vùng — snapshot mới nhất mà stg chưa có
# snapshot_id. Transform lượt nhỏ --phan-moi chạy ở CUỐI lượt (0412-5, ap.md 1c);
# thoát sớm GIỮA vòng khi ĐÃ nạp ít nhất một vùng cũng gọi transform trước khi
# thoát, giữ mã thoát cũ (ZC30, claudedp-0512-14) — tin vùng đã nạp không chờ tới
# lượt đầy đủ; chưa nạp vùng nào thì thoát thẳng như cũ.
#
# Ranh giới (GIAO 2511-29):
#   - snapshot đuôi ghi vào GỐC RIÊNG state/thu-duoi-s06/ — KHÔNG BAO GIỜ ghi
#     vào collector/snapshots (nạp-lấy-tên-mới-nhất của chotot-daily.sh phải
#     không bao giờ thấy snapshot đuôi; hàng rào --goc của ZT trong
#     collect-s06-duoi.mjs là lớp hai độc lập).
#   - KHÔNG tự cài launchd: plist template ở pipeline/cron/, cài bằng
#     scripts/install-cron.sh --chi thu-duoi-s06 — chỉ làm SAU khi Mạnh ký.
#
# Mã thoát: 0 xong hoặc bỏ qua im lặng (khoá bận / nạp ngày đang chạy / cổng
# vòng đời từ chối / không vùng) · 1 lỗi hệ thống/DB/nạp · 3 bị chặn nguồn ·
# 4 cổng vòng đời đóng · 5 vượt trần lỗi (3/4/5 nhiễm nguyên trạng từ bộ thu) ·
# 7 quá hạn chờ bộ thu (đã dừng tiến trình con) · 8 lượt trước còn sống quá ngưỡng (ZC27).
#
# ZC36 (claudedp-2312-4): in giờ từng bước bằng dòng ghim JOB STEP của scripts/lib/job-step.sh; sổ lượt chạy
# (pipeline/so-luot-chay) đọc các dòng ấy. Dòng ghim ghi vào SỔ ĐỆM đúng lúc bước xong, rồi in ra stderr (= log
# launchd) MỘT lần ở lối thoát: nhịp KHÔNG có việc — thoát sớm (khoá bận, nhường lượt, nghỉ, dừng hẳn, cổng đóng,
# không vùng), hoặc thu 0 + không có bản để nạp + transform 0 — không in dòng nào; nhịp có nạp, có bước hỏng hoặc
# thoát ≠ 0 thì in đủ các bước đã chạy. Bộ thu chạy nền dưới hạn chờ cứng nên không bọc bằng job_step được: wrapper
# tự đo giây rồi gọi job_step_ghi. Cổng vòng đời không ghim (như các tệp bọc khác). Thứ tự bước, điều kiện dừng,
# mã thoát và chữ in ra không đổi.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="$HOME/.local/node-v24.21.0/bin:$PATH"
export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
# ZC36: in giờ không được làm hỏng lượt thu: thiếu (hoặc không nạp được) thư viện thì lượt chạy như thường,
# nhịp có việc in một dòng cảnh báo thay cho các dòng ghim (xem xuat_ghim).
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true

GOC="${THU_DUOI_S06_GOC:-$ROOT/state/thu-duoi-s06}"
# ZC27 (thu-duoi-s06-wrapper-mot-phien, sự cố 28/11: bộ thu chạy mặc định 1440 phút, vòng đứng ở bước thu 24 giờ):
# hạn chờ cứng cho MỘT lần gọi bộ thu — dưới nhịp 300 s của plist (phiên thật 6–10 s); quá hạn → dừng con, thoát 7.
HAN_THU_GIAY="${THU_DUOI_S06_HAN_THU_GIAY:-240}"
# lượt trước còn giữ khoá quá ngần này phút (hai nhịp) → báo đỏ, thoát 8 — không nhường im lặng mãi.
# Mở từ ba vùng trở lên thì nâng: trần một vòng ≈ số vùng × (HAN_THU_GIAY + 5) giây + chọn-nạp.
CU_TREO_PHUT="${THU_DUOI_S06_CU_TREO_PHUT:-10}"
KHOA="$GOC.lock"
MUC="${THU_DUOI_S06_MUC:-1000/u}"
MOC_TOIDA="${THU_DUOI_S06_MOC_TOIDA:-200000}" # trần số id giữ lại trong moc.json
# 2611-27 (1): tập vùng được thu — MẶC ĐỊNH bằng đúng phạm vi phép đo 24 giờ (2411-6):
# MỘT vùng × một mục — đây là giá trị «MỘT vùng (vùng đã đo)» Mạnh duyệt ở Cổng Phạm vi
# ZC18 sáng 27/11, test khóa. Mở thêm bằng THU_DUOI_S06_VUNG="vùng1 vùng2 …" (dấu cách).
VUNG_MAC_DINH="hcmc"
VUNG_CHAY="${THU_DUOI_S06_VUNG:-$VUNG_MAC_DINH}"
# 2611-27 (2): nghỉ có hạn sau khi nguồn trả 403/429 (bộ thu thoát 3) — các vòng kế trong
# khoảng này KHÔNG gọi nguồn; hết nghỉ xoá mốc và chạy lại.
# MẶC ĐỊNH 60 PHÚT là giá trị Mạnh duyệt ở Cổng Phạm vi ZC18 (sáng 27/11) — test khóa
# (scripts/thu-duoi-s06.test.mjs ca «mặc định ZC18»); đổi mặc định phải qua cổng.
NGHI_SAU_CHAN_PHUT="${THU_DUOI_S06_NGHI_SAU_CHAN_PHUT:-60}"
BI_CHAN="$GOC/bi-chan.json"
# 2611-27 (3, ZC18 — khuyến nghị Cổng Phạm vi, Mạnh duyệt sáng 27/11, khớp chính sách
# «chỗ chặn thì dừng» 14/11): nguồn chặn LẦN HAI trong 24 giờ kể từ lần chặn trước →
# DỪNG HẲN: không gọi nguồn ở các lượt sau cho tới khi NGƯỜI gỡ dấu bằng tay (rm tệp dấu).
# Tắt bằng THU_DUOI_S06_DUNG_LAN_HAI=0 — tắt thì chặn lần hai chỉ nghỉ như lần đầu,
# đúng hành vi fc3fa4a7a. Giờ chặn gần nhất vẫn ghi mọi khi (forensic).
DUNG_LAN_HAI="${THU_DUOI_S06_DUNG_LAN_HAI:-1}"
dung_lan_hai_tat() {
  case "$DUNG_LAN_HAI" in 0|false|FALSE|False|off|OFF|Off|tat|TAT|Tat) return 0 ;; *) return 1 ;; esac
}
LAN_CHAN="$GOC/lan-chan.json"  # giờ chặn gần nhất — mọi lần chặn đều cập nhật
DUNG_HAN="$GOC/dung-han.json" # dấu dừng hẳn — CHỈ người gỡ bằng tay: rm tệp này

# Giờ ISO UTC cột giây từ epoch — GNU (-d @) trước, BSD (-r) sau; lỗi thì thoát 1
# (MỞ LẠI 2611-27: wrapper phải chạy đúng cả Linux CI lẫn macOS máy thu)
iso_tu_epoch() {
  local s="$1" kq=""
  case "$s" in ''|*[!0-9]*) return 1 ;; esac # GNU date -d "" không lỗi mà trả 0h hôm nay — chặn đầu vào trước
  kq="$(date -u -d "@${s}" '+%Y-%m-%dT%H:%M:%SZ' 2>/dev/null)" && [ -n "$kq" ] && { printf '%s' "$kq"; return 0; }
  kq="$(date -u -r "${s}" '+%Y-%m-%dT%H:%M:%SZ' 2>/dev/null)" && [ -n "$kq" ] && { printf '%s' "$kq"; return 0; }
  return 1
}
# epoch từ ISO (chấp nhận có/không mili-giây và Z) — GNU (-d) trước, BSD (-j -f) sau;
# không parse được thì in rỗng (gọi bên phải tự coi là mốc hỏng)
epoch_tu_iso() {
  local v="$1" kq=""
  [ -n "$v" ] || return 1 # GNU date -d "" trả 0h hôm nay, không lỗi — đầu vào rỗng phải dừng trước
  kq="$(date -u -d "${v}" '+%s' 2>/dev/null)" && [ -n "$kq" ] && { printf '%s' "$kq"; return 0; }
  kq="$(date -ju -f '%Y-%m-%dT%H:%M:%S' "${v%%.*}" '+%s' 2>/dev/null)" && [ -n "$kq" ] && { printf '%s' "$kq"; return 0; }
  return 1
}

# Rào trước mọi thao tác: goc cấm nằm trong collector/ của checkout nào
# (chặn 2511-26 — lượt nạp ngày lấy tên mới nhất sẽ nhận nhầm).
case "$GOC" in */collector|*/collector/*)
  echo "❌ THU_DUOI_S06_GOC cấm trỏ vào collector/ — snapshot đuôi phải ở kho riêng"; exit 1 ;;
esac

mkdir -p "$GOC"

# 1) khoá một lượt — mkdir nguyên tử + pid: lượt trước chưa xong → thoát 0 im
#    lặng. Chọn mkdir thay flock (macOS không có flock hệ thống); khoá sót sau
#    kill -9 được nhận lại qua pid đã chết.
if ! mkdir "$KHOA" 2>/dev/null; then
  PID_CU="$(cat "$KHOA/pid" 2>/dev/null)"
  if [ -n "$PID_CU" ] && kill -0 "$PID_CU" 2>/dev/null; then
    # ZC27: tuổi khoá theo mtime tệp pid — GNU `stat -c %Y` TRƯỚC (BSD stat từ chối -c, thoát ≠0 rồi rơi về -f);
    # thứ tự ngược sai trên Linux: GNU `stat -f` là «trạng thái hệ tệp», thoát 0 với chữ không phải số (soát M5 29/11).
    # Không đọc được số → coi như mới, nhường im lặng.
    MT="$(stat -c %Y "$KHOA/pid" 2>/dev/null || stat -f %m "$KHOA/pid" 2>/dev/null)"
    case "$MT" in ''|*[!0-9]*) MT="$(date +%s)" ;; esac
    TUOI_PHUT=$(( ($(date +%s) - MT) / 60 ))
    if [ "$TUOI_PHUT" -ge "$CU_TREO_PHUT" ]; then
      echo "$(date -u +%FT%TZ) lượt trước (pid $PID_CU) còn sống $TUOI_PHUT phút — quá $CU_TREO_PHUT phút; kiểm tiến trình ấy, không chạy chồng"
      exit 8
    fi
    exit 0 # lượt trước còn sống — im lặng nhường
  fi
  rm -rf "$KHOA"
  mkdir "$KHOA" 2>/dev/null || exit 0
fi
echo "$$" > "$KHOA/pid"
# ZC36: sổ đệm dòng ghim + ba hàm ghi. Đặt trước trap EXIT vì trap gọi xuat_ghim. Ghi vào BIẾN chứ không ghi tệp,
# và mọi lệnh ghi đều chạy ở shell chính (hai bước trong $(…) tự đo giây ở ngoài), nên không cần tệp đệm.
TAC_VU=thu-duoi-s06 # tên tác vụ trong dòng ghim — không tên nguồn thật
GHIM=""              # các dòng JOB STEP / JOB FAIL của lượt này, theo thứ tự bước chạy
CO_LOI=0             # 1 khi có một bước mã ≠ 0
buoc_ghi() { # <nhãn> <mã> <giây> — một dòng JOB STEP qua job_step_ghi của thư viện, thêm JOB FAIL khi mã ≠ 0 (như job_step), vào sổ đệm
  GHIM="$GHIM$(job_step_ghi "$TAC_VU" "$1" "$2" "$3" 2>&1)"$'\n' # vắng thư viện: chữ rác ở đây không bao giờ in ra
  [ "$2" -eq 0 ] || { GHIM="$GHIM"'JOB FAIL ['"$TAC_VU"'] bước '"$1"' mã '"$2"$'\n'; CO_LOI=1; }
  return 0
}
buoc() { # <nhãn> <lệnh…> — như job_step: chạy lệnh, ghi dòng ghim vào sổ đệm, trả ĐÚNG mã của lệnh; đầu ra của lệnh không đổi
  local nhan="$1" t0 rc giay; shift
  t0=$(date +%s)
  "$@"; rc=$?
  giay=$(( $(date +%s) - t0 )); [ "$giay" -ge 0 ] || giay=0 # đồng hồ lùi giữa bước → báo 0, không báo âm (như job_step)
  buoc_ghi "$nhan" "$rc" "$giay"
  return "$rc"
}
do_giay() { # <giây bắt đầu (epoch)> → số giây đã trôi, không âm — cho bước chạy trong $(…) hoặc chạy nền, nơi không bọc bằng buoc được
  local g=$(( $(date +%s) - $1 )); [ "$g" -ge 0 ] || g=0; printf '%s' "$g"
}
# Hai khối gọi transform (cuối lượt và lúc thoát sớm) giữ nguyên chữ «node …», vì phép đo đã ký của các hồ sơ S03, S06 tìm đúng hai khối
# ấy; «if !» và «||» nuốt mã thoát nên từ lúc gọi hàm này, node cất lại mã vào MA_NODE. Chỉ gọi sau bước thu: bộ thu chạy nền cần pid thật.
giu_ma_node() { node() { command node "$@"; MA_NODE=$?; return "$MA_NODE"; }; }
xuat_ghim() { # <mã thoát của lượt> — in sổ đệm ra stderr khi nhịp CÓ VIỆC: đã nạp, có bước hỏng, hoặc thoát ≠ 0
  [ "${DA_NAP:-0}" = "1" ] || [ "${CO_LOI:-0}" = "1" ] || [ "$1" -ne 0 ] || return 0
  declare -F job_step_ghi >/dev/null && { printf '%s' "$GHIM" >&2; return 0; }
  echo "⚠️ không nạp được scripts/lib/job-step.sh — lượt vẫn chạy, không in giờ từng bước" >&2
}
trap 'xuat_ghim "$?"; rm -rf "$KHOA"' EXIT
# ZC27: bộ thu chạy nền dưới hạn chờ — dừng nó: TERM, chờ tối đa 5 giây, rồi KILL (bộ thu lờ TERM vẫn dừng được)
PID_THU=""
dung_thu() {
  [ -n "$PID_THU" ] && kill -0 "$PID_THU" 2>/dev/null || return 0
  kill -TERM "$PID_THU" 2>/dev/null
  for _ in 1 2 3 4 5; do kill -0 "$PID_THU" 2>/dev/null || return 0; sleep 1; done
  kill -KILL "$PID_THU" 2>/dev/null
}
trap 'dung_thu; exit 1' TERM INT

# ZC30 (claudedp-0512-14, Ngoài-1 hồ sơ s03-liet-ke): các lối thoát GIỮA vòng vùng
# (quá hạn chờ, bị chặn nguồn, tra stg lỗi) từng nhảy qua khối transform ở cuối —
# tin của vùng đã nạp phải chờ tới lượt đầy đủ. thoat_som <mã>: ĐÃ nạp ít nhất một
# vùng (DA_NAP=1) → chạy transform lượt nhỏ trước rồi thoát với MÃ CŨ (transform
# hỏng không đè mã khác 0); chưa nạp vùng nào → thoát thẳng như cũ.
thoat_som() {
  MA_NODE=0; BD_BUOC=$(date +%s); giu_ma_node
  if [ "${DA_NAP:-0}" = "1" ]; then
    node "$ROOT/pipeline/transform-chotot.mjs" --phan-moi \
      || echo "$(date -u +%FT%TZ) transform khi thoát sớm lỗi — giữ mã thoát gốc"
  fi
  [ "${DA_NAP:-0}" != "1" ] || buoc_ghi transform "$MA_NODE" "$(do_giay "$BD_BUOC")"
  exit "$1"
}

# 1a) 2611-27 (3): dấu dừng hẳn còn nguyên → không gọi nguồn lượt này, chỉ in dòng gỡ dấu;
#     dấu chỉ NGƯỜI gỡ bằng tay (rm) — hết hạn nghỉ cũng không tự chạy lại.
if [ -f "$DUNG_HAN" ]; then
  echo "$(date -u +%FT%TZ) DỪNG HẲN: nguồn chặn lần hai trong 24 giờ — không gọi nguồn lượt này; gỡ dấu bằng tay để chạy lại: rm $DUNG_HAN"
  exit 0
fi

# 1b) 2611-27 (2): còn trong khoảng nghỉ sau bị chặn → thoát 0 kèm dòng nhật ký,
#     KHÔNG gọi node nào (kể cả thu); mốc hỏng/xong thì xoá và đi tiếp.
#     Thuần bash + date hai chuẩn (GNU Linux CI / BSD macOS) — không gọi node,
#     để môi trường shim test không xuyên lời gọi thật.
if [ -f "$BI_CHAN" ]; then
  HET="$(sed -E 's/.*"hetLuc":"([^"]*)".*/\1/' "$BI_CHAN" 2>/dev/null)"
  HET_S="$(epoch_tu_iso "$HET")"
  case "$HET_S" in ''|*[!0-9]*) HET_S=0 ;; esac # mốc hỏng/mốc rỗng → coi như hết nghỉ, xoá dưới đây
  CON_LAI=$(( (HET_S - $(date -u +%s) + 59) / 60 ))
  if [ "$CON_LAI" -le 0 ]; then rm -f "$BI_CHAN"; fi # hết nghỉ / mốc hỏng — chạy lại
  if [ "$CON_LAI" -gt 0 ]; then
    echo "$(date -u +%FT%TZ) nghỉ sau bị chặn nguồn — còn $CON_LAI phút, không gọi nguồn vòng này"
    exit 0
  fi
fi

# 2) nhường lượt quét đủ (05:30 + 14:00) — script nạp ngày đang chạy → thoát 0
if pgrep -f "scripts/chotot-daily.sh" >/dev/null 2>&1; then
  echo "$(date -u +%FT%TZ) nhường lượt — script nạp ngày đang chạy"
  exit 0
fi

# BT12 nấc 1 (claudedp-2612-4): cổng quyền thu qua tệp — NGƯỜI ĐỌC
# collector/contract/quyen-thu.mjs (thay cổng đọc DB của đường ống).
# Từ chối (exit 3) → 0 lời gọi, thoát 0, một dòng mã + lý do; không đọc được
# quyền (exit 2) → dừng fail-closed; bản quyền trên 10 phút → một dòng «quyền cũ».
QT_RC=0
QT_KQ="$(node "$ROOT"/collector/contract/quyen-thu.mjs S06)" || QT_RC=$?
if [ "$QT_RC" -eq 3 ]; then echo "$QT_KQ — bỏ qua lượt thu đuôi S06"; exit 0; fi
if [ "$QT_RC" -ne 0 ]; then echo "❌ quyen-thu S06 lỗi — dừng (fail-closed): $QT_KQ"; exit 1; fi


# 4) cắt mốc theo trần số id (an toàn: phần cắt là id cũ nhất — đã nằm trong
#    stg; tin lọt kềnh chỉ bị thu lại, tốn lời gọi chứ không mất dữ liệu).
buoc cat-moc node "$ROOT/pipeline/lib/thu-duoi-moc.mjs" "$GOC" "$MOC_TOIDA" \
  || echo "⚠️ cắt mốc lỗi — bỏ qua, vòng thu vẫn chạy"

# 5) BT12 nấc 1 (claudedp-2612-4): vùng chạy được từ TỆP QUYỀN qua --don-vi-chay
# của NGƯỜI ĐỌC — không còn đọc source_registry/source_groups (AC-9); đầu ra của
# --don-vi-chay không in ra log.
# ZC36: bước chạy trong $(…) → tự đo giây ở ngoài; điều kiện dừng và mã thoát 1 như cũ.
BD_BUOC=$(date +%s)
# Người đọc --don-vi-chay in JSON [{"khoa","tham_so"}] — đổi thành danh sách khoá
# chữ trơn để vòng for đọc; JSON hỏng → thoát 1 (fail-closed); rỗng → thoát 0 như cũ.
CITIES="$(node "$ROOT/collector/contract/quyen-thu.mjs" S06 --don-vi-chay)" && BUOC_RC=0 || BUOC_RC=$?
if [ "$BUOC_RC" -eq 0 ]; then
CITIES="$(printf '%s' "$CITIES" | node -e '
  let s = "";
  process.stdin.on("data", (c) => (s += c));
  process.stdin.on("end", () => {
    try {
      const ds = JSON.parse(s);
      if (!Array.isArray(ds)) process.exit(1);
      // LL 2612-17 (2): phần tử sai khuôn thì thoát 1 — không filter(Boolean) bỏ lặng
      // (phần tử sai bị quét sạch, danh sách thành rỗng, thoát 0 mà nguồn ngừng thu).
      if (!ds.every((d) => d && typeof d === "object" && typeof d.khoa === "string" && d.khoa)) process.exit(1);
      console.log(ds.map((d) => d.khoa).join(" "));
    } catch { process.exit(1); }
  });
')" && BUOC_RC=0 || BUOC_RC=$?
  [ "$BUOC_RC" -eq 0 ] || echo "❌ JSON vùng S06 từ người đọc hỏng — dừng (fail-closed)"
else
  echo "❌ đọc vùng S06 từ tệp quyền fail — dừng (fail-closed): $CITIES"
fi
# LL 2612-15c: doc-vung ghi MÃ CHUNG của hai việc (hỏi --don-vi-chay + đổi JSON) —
# JSON hỏng thoát 1 vẫn có dòng ghim mã ≠0 trong sổ giờ bước.
buoc_ghi doc-vung "$BUOC_RC" "$(do_giay "$BD_BUOC")"
[ "$BUOC_RC" -eq 0 ] || exit 1
[ -z "$CITIES" ] && { echo "$(date -u +%FT%TZ) không có đơn vị S06 nào được thu — bỏ lượt"; exit 0; }
# 5b) 2611-27 (1): lọc tập vùng — mặc định chỉ vùng đã đo; vùng ngoài tập bị bỏ
#     CÓ DÒNG NHẬT KÝ, 0 lời gọi tới nguồn cho vùng đó.
CHAY=""
for v in $CITIES; do
  case " $VUNG_CHAY " in
    *" $v "*) CHAY="$CHAY $v" ;;
    *) echo "$(date -u +%FT%TZ) bỏ vùng $v: ngoài tập đã cấu hình (THU_DUOI_S06_VUNG)" ;;
  esac
done
CITIES="$CHAY"
[ -z "$CITIES" ] && exit 0

RC=0
DA_NAP=0 # ZC30: đã nạp thành công ít nhất một vùng trong vòng này → thoát sớm vẫn gọi transform
for CITY in $CITIES; do
  # 6) thu đuôi vùng này — mã thoát giữ nguyên trạng của bộ thu; mã ≠0 dừng
  #    cả vòng, snapshot đã thu để cho vòng nạp sau (5 phút nữa)
  #    ZC27: đúng MỘT phiên (--mot-lan; --thoi-gian 5 là chặn thứ hai), chạy nền dưới hạn chờ cứng HAN_THU_GIAY
  node "$ROOT/pipeline/collect-s06-duoi.mjs" --vung "$CITY" --muc "$MUC" --goc "$GOC" --mot-lan --thoi-gian 5 &
  PID_THU=$!
  BD_THU="$(date +%s)"
  while kill -0 "$PID_THU" 2>/dev/null; do
    if [ $(( $(date +%s) - BD_THU )) -ge "$HAN_THU_GIAY" ]; then
      PID_DUNG="$PID_THU"; dung_thu; wait "$PID_DUNG" 2>/dev/null; PID_THU=""
      buoc_ghi thu 7 "$(do_giay "$BD_THU")" # ZC36: ghi mã 7 của wrapper (quá hạn), không ghi mã của tiến trình bị dừng
      echo "$(date -u +%FT%TZ) quá hạn chờ bộ thu vùng $CITY sau $HAN_THU_GIAY giây — đã dừng tiến trình $PID_DUNG"
      thoat_som 7
    fi
    sleep 1
  done
  wait "$PID_THU"; RC_THU=$?; PID_THU=""
  buoc_ghi thu "$RC_THU" "$(do_giay "$BD_THU")" # ZC36: bộ thu chạy nền — tự đo giây, giữ nguyên trạng mã của nó
  [ "$RC_THU" -eq 0 ] \
    || { RC=$RC_THU
         echo "❌ thu đuôi vùng $CITY thoát $RC — dừng vòng, nạp để vòng sau"
         if [ "$RC" = "3" ]; then
           # 2611-27 (2): bị chặn nguồn → nghỉ NGHI_SAU_CHAN_PHUT phút. (3): chặn LẦN HAI trong
           # 24 giờ kể từ lần trước → DỪNG HẲN (dấu chỉ người gỡ). Giờ hết tính hai chuẩn
           # GNU/BSD (MỞ LẠI 2611-27); KHÔNG tính được thì KHÔNG ghi mốc rỗng/sai.
           BAY="$(date -u +%s)"
           CU_S="$(epoch_tu_iso "$(sed -E 's/.*"lanCuoi":"([^"]*)".*/\1/' "$LAN_CHAN" 2>/dev/null)")"
           case "$CU_S" in ''|*[!0-9]*) CU_S=0 ;; esac
           GIO_CHAN="$(iso_tu_epoch "$BAY")"
           [ -n "$GIO_CHAN" ] && printf '{"lanCuoi":"%s"}' "$GIO_CHAN" > "$LAN_CHAN"
           if ! dung_lan_hai_tat && [ "$CU_S" -gt 0 ] && [ $(( BAY - CU_S )) -lt 86400 ]; then
             printf '{"lanTruoc":"%s","lanHai":"%s"}' "$(iso_tu_epoch "$CU_S")" "$GIO_CHAN" > "$DUNG_HAN"
             echo "$(date -u +%FT%TZ) DỪNG HẲN: nguồn chặn lần hai trong 24 giờ — không gọi nguồn ở các lượt sau; gỡ dấu bằng tay để chạy lại: rm $DUNG_HAN"
             thoat_som "$RC" # lượt này bị chặn thật — giữ mã 3
           fi
           HET_MOI="$(iso_tu_epoch "$(( BAY + NGHI_SAU_CHAN_PHUT * 60 ))")" \
             && printf '{"hetLuc":"%s"}' "$HET_MOI" > "$BI_CHAN" \
             || echo "⚠️ không tính được giờ hết nghỉ trên date của máy này — không ghi mốc nghỉ, vòng kế chạy lại như thường" >&2
         fi
         thoat_som "$RC"; }

  # 7) chọn-nạp: duyệt snapshot mới nhất → cũ, nạp TỐI ĐA 1 snapshot/vùng/vòng
  #    — snapshot đầu tiên (tính từ mới nhất) mà sổ nạp CHƯA có snapshot_id VÀ đọc được.
  #    ZC26 (s06-thu-duoi-snapshot-hong-khong-chan): bản đọc không được (readSnapshot của bộ nạp từ
  #    chối, hoặc source khác) được ghi dấu vào $GOC/bo-qua-hong.json, in MỘT dòng log, rồi xét bản
  #    cũ hơn trong cùng vòng — thư mục snapshot KHÔNG bị xoá, KHÔNG bị sửa (raw bất biến). Dòng cờ
  #    BO-QUA-MOI trên stdout → vòng thoát 1 để người vận hành thấy; vòng kế bản đã đánh dấu bị lọc.
  # ZC36: bước chạy trong $(…) → tự đo giây ở ngoài; điều kiện dừng (thoat_som 1) như cũ.
  BD_BUOC=$(date +%s)
  KQ="$(cd "$ROOT/pipeline" && node --input-type=module -e '
    import pg from "pg";
    import { readdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
    import { pathToFileURL } from "node:url";
    const [city, goc] = process.argv.slice(1); // với -e: argv = [node, <đối số>…] — slice(2) mất đối số đầu
    const muc = `${goc}/snapshots/${city}`;
    let tatCa;
    try { tatCa = readdirSync(muc).filter((n) => n.startsWith(`${city}__chotot-ads__`)).sort().reverse(); }
    catch { process.exit(0); } // chưa có snapshot nào — không nạp gì
    if (tatCa.length === 0) process.exit(0);
    let daCo;
    const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
    try {
      await c.connect();
      // SỔ NẠP BỀN (2611-21): import ghi airbnb_snapshots cho MỌI snapshot đã nạp và KHÔNG bao giờ
      // bị lượt sau đè (upsert stg theo list_id ghi đè snapshot_id về bản mới hơn) — soát theo stg thì
      // snapshot đuôi sau lượt quét đủ trông như chưa nạp và bị nạp lại mỗi vòng.
      const co = await c.query("SELECT snapshot_id FROM airbnb_snapshots WHERE snapshot_id = ANY($1)", [tatCa]);
      await c.end();
      daCo = new Set(co.rows.map((r) => r.snapshot_id));
    } catch (e) { console.error("S06 tra-stg-loi: " + e.message); process.exit(1); }

    // ZC26: tệp đánh dấu { <tên thư mục>: { lyDo, luc } } — tên mang tiền tố vùng nên hai vùng không
    // trùng khoá; vắng hay hỏng → coi như chưa đánh dấu bản nào (kiểm lại, ghi lại tệp hợp lệ).
    const tepDau = `${goc}/bo-qua-hong.json`;
    let dau = {};
    try { const x = JSON.parse(readFileSync(tepDau, "utf8")); if (x && typeof x === "object" && !Array.isArray(x)) dau = x; } catch {}
    const gio = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
    const ungVien = tatCa.filter((id) => !daCo.has(id) && !Object.hasOwn(dau, id));
    if (ungVien.length === 0) process.exit(0);

    // Bước kiểm dùng CHÍNH readSnapshot của bộ nạp (cùng luật schema, finishedAt, sha256, parse items —
    // không chép luật sang đây). Mô-đun bộ nạp không nạp được (hỏng, thoát lúc nạp) là lỗi của BỘ KIỂM,
    // không phải của bản thu → không đánh dấu bản nào; bản ấy đi tiếp tới bộ nạp, nạp lỗi thì vòng sau thử lại.
    const thoatGoc = process.exit;
    process.exit = (m) => { throw new Error(`thoát ${m}`); }; // readSnapshot thoát tiến trình ở nhánh source khác
    // import-chotot.mjs dò «chạy trực tiếp» bằng realpathSync(process.argv[1]) — với -e, argv[1] là tên vùng →
    // ENOENT. Ẩn đối số trong lúc nạp mô-đun rồi trả lại.
    const argvGoc = process.argv;
    process.argv = [argvGoc[0]];
    let readSnapshot = null;
    try { ({ readSnapshot } = await import(pathToFileURL(`${process.cwd()}/import-chotot.mjs`).href)); }
    catch (e) { console.error(`${gio()} không nạp được bộ kiểm snapshot (${e.message}) — vòng này không đánh dấu bản nào`); }
    finally { process.argv = argvGoc; }
    let hongVi = async (dir) => {
      let m;
      try { m = JSON.parse(readFileSync(`${dir}/manifest.json`, "utf8")); }
      catch (e) { return "manifest không đọc được: " + e.message; }
      // kiểm source TRƯỚC: readSnapshot gọi process.exit(0) ở nhánh này (bộ nạp thoát 0 trong im lặng)
      if (!m || m.source !== "chotot-ads") return `source khác chotot-ads (${JSON.stringify(m?.source)})`;
      if (typeof readSnapshot !== "function") return null;
      try { await readSnapshot(dir); return null; } catch (e) { return String(e?.message || e) || "readSnapshot từ chối"; }
    };
    /* ZC26-KIEM */

    let chon = null, boQuaMoi = false;
    try {
      for (const id of ungVien) {
        const lyDo = await hongVi(`${muc}/${id}`);
        if (lyDo == null) { chon = id; break; }
        dau[id] = { lyDo: String(lyDo), luc: gio() };
        writeFileSync(tepDau + ".tmp", JSON.stringify(dau, null, 2) + "\n");
        renameSync(tepDau + ".tmp", tepDau);
        console.error(`${gio()} bỏ qua snapshot hỏng ${id}: ${lyDo} — không xoá, không sửa`);
        boQuaMoi = true;
      }
    } catch (e) { console.error("S06 chon-nap-loi: " + e.message); thoatGoc(1); }
    process.exit = thoatGoc;
    if (boQuaMoi) console.log("BO-QUA-MOI");
    if (chon) console.log(`${muc}/${chon}`);
  ' "$CITY" "$GOC")" && BUOC_RC=0 || BUOC_RC=$?
  # ZC36: có bản hỏng bị bỏ qua thì vòng thoát 1 dù bản khác vẫn nạp lành — ghim bước này mã 1, không thì sổ ghi lượt «xong»
  MA_GHIM="$BUOC_RC"; case "$KQ" in BO-QUA-MOI*) [ "$MA_GHIM" -ne 0 ] || MA_GHIM=1 ;; esac
  buoc_ghi chon-nap "$MA_GHIM" "$(do_giay "$BD_BUOC")"
  [ "$BUOC_RC" -eq 0 ] || { echo "❌ tra stg vùng $CITY lỗi — dừng (fail-closed)"; thoat_som 1; }

  # tách kết quả: dòng cờ → thoát 1 cuối vòng; dòng đường dẫn (nếu có) → nạp; không có → không gọi bộ nạp
  SNAP=""
  while IFS= read -r DONG; do
    case "$DONG" in
      BO-QUA-MOI) RC=1 ;;
      "") ;;
      *) SNAP="$DONG" ;;
    esac
  done <<EOF_KQ
$KQ
EOF_KQ

  if [ -n "$SNAP" ]; then
    echo "$(date -u +%FT%TZ) nạp snapshot đuôi $SNAP"
    if buoc nap node "$ROOT/pipeline/import-chotot.mjs" "$SNAP"; then
      DA_NAP=1 # ZC30: vùng này đã có tin lên stg — thoát sớm sau đó vẫn gọi transform
    else
      RC=1; echo "❌ nạp $SNAP lỗi — vùng khác vẫn thử, thoát 1 cuối vòng"
    fi
  fi
done
# 0412-5 (PL38, ap.md mục 1c): tin đuôi lên canonical trong cùng nhịp — bộ transform
# lượt nhỏ --phan-moi. Hỏng: RC 0 → 1, RC khác 0 giữ nguyên (lượt vẫn báo lỗi gốc).
MA_NODE=0; BD_BUOC=$(date +%s); giu_ma_node
if ! node "$ROOT/pipeline/transform-chotot.mjs" --phan-moi; then
  [ "$RC" = "0" ] && RC=1
fi
buoc_ghi transform "$MA_NODE" "$(do_giay "$BD_BUOC")"
exit "$RC"
