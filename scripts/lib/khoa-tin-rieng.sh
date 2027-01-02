#!/bin/bash
# khoa-tin-rieng.sh — VHZ6: hai phép kiểm cho bộ canh S03 (chỉ đọc cấu hình
# và kho yêu cầu ghép; không tự tắt gì; không in tên/mã tài khoản, mã ghép hay
# danh tính người nhắn).
#   ktr_khoa <openclaw.json>          → 0: "n/n" | "không xét" · 1: lý do · khác: hỏng
#   ktr_ma_ghep <kho> <thư mục mốc>   → 0: "ok" · 1: lý do («ghép»/«mốc») · 2: không đọc được kho
#   ktr_lan_dau <thư mục mốc>         → 0 khi chưa có lần đọc được nào

ktr_khoa() {
  local cfg="${1:-}"
  [ -n "$cfg" ] && [ -f "$cfg" ] && [ -r "$cfg" ] || return 2
  python3 - "$cfg" << 'PY'
import json, sys

try:
    with open(sys.argv[1], encoding="utf-8") as f:
        d = json.load(f)
except Exception:
    sys.exit(2)
if not isinstance(d, dict):
    sys.exit(2)
ch = d.get("channels")
zs = ch.get("zalouser") if isinstance(ch, dict) else None
if not isinstance(zs, dict) or zs.get("enabled") is False:
    print("không xét")
    sys.exit(0)

co_kenh = "dmPolicy" in zs
khoa_kenh = zs.get("dmPolicy")
accs = zs.get("accounts")

# Bố cục cũ hoặc danh sách tài khoản rỗng: gateway vẫn chạy tài khoản mặc định
# theo cấp kênh, nên cấp kênh khai rõ giá trị sai vẫn phải đỏ.
if not isinstance(accs, dict) or len(accs) == 0:
    if co_kenh and khoa_kenh != "disabled":
        print("tài khoản thứ 1: khoá tin nhắn riêng phải là «disabled»")
        sys.exit(1)
    print("không xét")
    sys.exit(0)

# Khoá hiệu lực theo khoá CÓ MẶT: tài khoản có dmPolicy (kể cả null/rỗng) thì
# dùng giá trị ấy, không thừa hưởng cấp kênh; chỉ enabled === false mới là tắt.
bat = 0
for i, acc in enumerate(accs.values(), 1):
    if isinstance(acc, dict) and acc.get("enabled") is False:
        continue
    bat += 1
    if not isinstance(acc, dict):
        print(f"tài khoản thứ {i}: thiếu khoá tin nhắn riêng")
        sys.exit(1)
    if "dmPolicy" in acc:
        hieu_luc, co = acc["dmPolicy"], True
    elif co_kenh:
        hieu_luc, co = khoa_kenh, True
    else:
        hieu_luc, co = None, False
    if not co:
        print(f"tài khoản thứ {i}: thiếu khoá tin nhắn riêng")
        sys.exit(1)
    if hieu_luc != "disabled":
        print(f"tài khoản thứ {i}: khoá tin nhắn riêng phải là «disabled»")
        sys.exit(1)

if bat == 0:
    print("không xét")
    sys.exit(0)
print(f"{bat}/{bat}")
sys.exit(0)
PY
}

# Phải viết ở đầu dòng: phép đo chiều đỏ ghi đè hàm này bằng định nghĩa cuối tệp.
ktr_lan_dau() {
  local dir="${1:-}"
  [ -n "$dir" ] && [ ! -e "$dir/.first-done" ]
}

# Đọc kho chỉ-đọc thích ứng như L4d: mode=ro khi đang mở (-wal/-journal) để tôn
# trọng khoá và thấy dữ liệu mới; immutable=1 khi đóng sạch để không sinh tệp phụ.
ktr_doc_kho() {
  local db="${1:-}" mode i out rc
  [ -n "$db" ] && [ -f "$db" ] && [ -r "$db" ] || return 1
  if [ -e "$db-wal" ] || [ -e "$db-journal" ]; then
    mode="mode=ro"
  else
    mode="immutable=1"
  fi
  for i in 1 2 3; do
    out=$(sqlite3 -cmd '.timeout 5000' "file:$db?$mode" \
      "SELECT created_at FROM channel_pairing_requests WHERE channel_key='zalouser';" 2>/dev/null)
    rc=$?
    if [ "$rc" = "0" ]; then
      printf '%s' "$out"
      return 0
    fi
    sleep 2
  done
  return 1
}

# Ghi cờ nguyên tử bằng tệp tạm mở đầu bằng dấu chấm (không lẫn vào tệp mốc).
ktr_ghi_co() {
  local tmp="$1.tmp.$$"
  printf '%s\n' "$2" > "$tmp" && mv -f "$tmp" "$1"
}

ktr_ma_ghep() {
  local db="${1:-}" dir="${2:-}" rows rc lan_dau dem
  [ -n "$db" ] && [ -n "$dir" ] || return 2
  mkdir -p "$dir" 2>/dev/null || return 2

  # Nhịp đầu ghi giờ bắt đầu canh: lần đọc được đầu tiên thấy yêu cầu MỚI hơn
  # giờ này thì đỏ (không nuốt yêu cầu phát sinh lúc kho đang bận vào mốc).
  if [ ! -e "$dir/.started" ]; then
    ktr_ghi_co "$dir/.started" "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" || return 2
  fi

  rows=$(ktr_doc_kho "$db")
  rc=$?
  if [ "$rc" != "0" ]; then
    dem=0
    if [ -f "$dir/.unread-count" ]; then
      dem=$(cat "$dir/.unread-count" 2>/dev/null || echo 0)
      [[ "$dem" =~ ^[0-9]+$ ]] || dem=0
    fi
    dem=$((dem + 1))
    ktr_ghi_co "$dir/.unread-count" "$dem" 2>/dev/null || true
    if [ "$dem" = "3" ] && [ -n "${ALERT_LOG:-}" ]; then
      echo "$(date -Iseconds) WARN: L3c không đọc được kho yêu cầu ghép 3 nhịp liền — kiểm tra kho trạng thái (không tắt gì)" >> "$ALERT_LOG"
      osascript -e "display notification \"Không đọc được kho yêu cầu ghép 3 nhịp liền\" with title \"Zalo Watchdog L3c\"" 2>/dev/null || true
    fi
    printf 'không đọc được kho yêu cầu ghép\n'
    return 2
  fi
  rm -f "$dir/.unread-count" 2>/dev/null || true

  if ktr_lan_dau "$dir"; then
    lan_dau=1
  else
    lan_dau=0
  fi

  KTR_ROWS="$rows" python3 - "$dir" "$lan_dau" << 'PY'
import datetime
import os
import re
import sys

ISO = re.compile(
    r'^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})$'
)


def parse_iso(s):
    m = ISO.match(s)
    if not m:
        return None
    y, mo, d, h, mi, se, frac, tz = m.groups()
    micro = int((frac or "0")[:6].ljust(6, "0"))
    if tz == "Z":
        tzinfo = datetime.timezone.utc
    else:
        sign = 1 if tz[0] == "+" else -1
        tzinfo = datetime.timezone(
            sign * datetime.timedelta(hours=int(tz[1:3]), minutes=int(tz[4:6]))
        )
    try:
        return datetime.datetime(
            int(y), int(mo), int(d), int(h), int(mi), int(se), micro, tzinfo
        )
    except ValueError:
        return None


def main():
    dir_path = sys.argv[1]
    lan_dau = sys.argv[2] == "1"
    rows = [l for l in os.environ.get("KTR_ROWS", "").splitlines() if l.strip()]

    def ghi_nguyen_tu(path, content):
        tmp = os.path.join(dir_path, "." + os.path.basename(path) + ".tmp.%d" % os.getpid())
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                f.write(content + "\n")
            os.replace(tmp, path)
        except Exception:
            try:
                os.unlink(tmp)
            except Exception:
                pass
            raise

    # Tính giờ tạo lớn nhất và số dòng ở đúng giờ ấy (so theo thời điểm, không
    # sót dòng cùng mili giây). Chỉ đọc created_at — không chạm mã hay danh tính.
    max_dt = None
    max_str = None
    cnt = 0
    for s in rows:
        dt = parse_iso(s)
        if dt is None:
            sys.exit(3)
        if max_dt is None or dt > max_dt:
            max_dt, max_str, cnt = dt, s, 1
        elif dt == max_dt:
            cnt += 1
    hien_str = ("%s|%d" % (max_str, cnt)) if max_dt is not None else "NONE|0"

    moc_path = os.path.join(dir_path, "moc")
    first_path = os.path.join(dir_path, ".first-done")
    started_path = os.path.join(dir_path, ".started")

    if lan_dau:
        if max_dt is not None:
            started_dt = None
            try:
                with open(started_path, encoding="utf-8") as f:
                    started_dt = parse_iso(f.read().strip())
            except Exception:
                started_dt = None
            if started_dt is not None and max_dt > started_dt:
                print("có yêu cầu ghép mới sau lúc bắt đầu canh — kiểm tra rồi xử mốc")
                sys.exit(1)
        ghi_nguyen_tu(moc_path, hien_str)
        ghi_nguyen_tu(first_path, "")
        print("ok")
        sys.exit(0)

    # Đã qua lần đọc đầu: thư mục phải có đúng một tệp mốc không mở đầu bằng dấu
    # chấm. Mốc không tự tiến và cũng không tụt khi yêu cầu cũ hết hạn bị xoá.
    mocs = [n for n in sorted(os.listdir(dir_path)) if not n.startswith(".")]
    if len(mocs) == 0:
        print("mốc yêu cầu ghép bị mất — giữ nguyên thư mục mốc, kiểm tra rồi xử tay")
        sys.exit(1)
    if len(mocs) > 1:
        print("thư mục mốc yêu cầu ghép có nhiều tệp bất thường — giữ nguyên, kiểm tra rồi xử tay")
        sys.exit(1)
    if mocs[0] != "moc" or not os.path.isfile(moc_path):
        print("tệp mốc yêu cầu ghép bất thường — giữ nguyên, kiểm tra rồi xử tay")
        sys.exit(1)

    try:
        with open(moc_path, "rb") as f:
            raw = f.read().decode("utf-8")
    except Exception:
        print("mốc yêu cầu ghép không đọc được — giữ nguyên tệp mốc")
        sys.exit(1)
    if raw.endswith("\n"):
        raw = raw[:-1]

    prev_dt = None
    prev_cnt = 0
    if raw != "NONE|0":
        parts = raw.split("|")
        if len(parts) != 2 or not re.match(r'^[0-9]+$', parts[1]):
            print("mốc yêu cầu ghép hỏng định dạng — giữ nguyên tệp mốc")
            sys.exit(1)
        prev_dt = parse_iso(parts[0])
        prev_cnt = int(parts[1])
        if prev_dt is None or prev_cnt < 1:
            print("mốc yêu cầu ghép hỏng định dạng — giữ nguyên tệp mốc")
            sys.exit(1)

    if prev_dt is None:
        # Mốc là bảng rỗng: bất kỳ dòng nào xuất hiện đều là mã ghép mới.
        if max_dt is not None:
            print("có yêu cầu ghép mới — kiểm tra rồi xử mốc")
            sys.exit(1)
    else:
        if max_dt is not None and (max_dt > prev_dt or (max_dt == prev_dt and cnt > prev_cnt)):
            print("có yêu cầu ghép mới — kiểm tra rồi xử mốc")
            sys.exit(1)

    print("ok")
    sys.exit(0)


try:
    main()
except SystemExit:
    raise
except Exception:
    # Ngoại lệ kỹ thuật (đĩa đầy, quyền ghi…): thoát mã khác 1 để bộ canh
    # coi là phép kiểm hỏng, không tắt gateway không lý do.
    sys.exit(3)
PY
}
