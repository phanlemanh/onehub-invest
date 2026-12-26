#!/usr/bin/env bash
# HT89 (AC-2): chạy các thước của GT5 trên MỘT bản mã sản phẩm, với bộ thước đã sửa của hàng này. Chạy ở M5, DB nguồn oneinvest_may_thu.
#   chay-bo.sh main|gt17 <thước>...     thước: ham-gom cong-tac cong-tac-truoc-gt5 phan-khu duong-noi thuoc dang-bai chay-thu
# main = điểm rẽ của nhánh khỏi origin/main; gt17 = HT89_GT17, vắng thì sha ghi ở rang/gt17.sha (đầu PR 855 ở lượt đo này). Dựng cây tạm ở đúng sha ấy, chép các tệp thước đã sửa
# vào, không đổi tệp nào khác của cây. Hai thước đặt tên DB thử cứng (phan-khu, chay-thu) được thêm hậu tố theo bản mã để hai bản mã chạy song
# song không xoá DB của nhau; đổi đúng tên DB, lệnh in số chỗ đổi. In giờ dựng và mốc dữ liệu của bản chép trước và sau.
# Thoát 0 khi mọi thước xanh; 1 khi có thước đỏ; 2 khi không đo được (thiếu commit thì in sha).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
G=_acceptance/khoa-gom-hai-tang/probes; NGUON=oneinvest_may_thu
TRUOC_GT5=89f0329246ab27ab812dc93074770194aad45461   # main ngay trước khi gộp GT5 (cha thứ nhất của 800f68eab)
BAN="${1:-}"; shift || true
case "$BAN" in main) SHA="$(git merge-base origin/main HEAD)"; H=m;; gt17) SHA="${HT89_GT17:-$(cat _acceptance/sua-thuoc-gt5-gom-tin/rang/gt17.sha)}"; H=g;; *) echo "cách dùng: chay-bo.sh main|gt17 <thước>..."; exit 2;; esac
for s in "$SHA" "$TRUOC_GT5"; do git cat-file -e "$s^{commit}" 2>/dev/null || { echo "KHÔNG ĐO ĐƯỢC: thiếu commit $s trên máy này"; exit 2; }; done
Q() { docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$1" -Atc "$2"; }
moc() { echo "bản chép $NGUON ($1): dựng lúc $(Q postgres "SELECT to_char((pg_stat_file('base/'||oid||'/PG_VERSION')).modification AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') FROM pg_database WHERE datname='$NGUON'"), $(Q $NGUON "SELECT 'bài S03 mới nhất '||to_char(max(captured_at) AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')||', '||count(*)||' dòng bài' FROM stg_zalo_posts")"; }
moc trước || { echo "KHÔNG ĐO ĐƯỢC: không đọc được $NGUON"; exit 2; }
CAY="$(mktemp -d)/$BAN"; trap 'git -C "$ROOT" worktree remove --force "$CAY" >/dev/null 2>&1 || true' EXIT; trap 'exit 130' INT TERM
git worktree add --detach "$CAY" "$SHA" >/dev/null 2>&1 || { echo "KHÔNG ĐO ĐƯỢC: không dựng được cây ở $SHA"; exit 2; }
for t in cong-tac.sh duong-noi.sh phan-khu.sh thuoc.sh gt5-cay-dot-bien.mjs gt5-trung-ma.mjs; do cp "$ROOT/$G/$t" "$CAY/$G/$t" || exit 2; done
NM="$ROOT/pipeline/node_modules"; ln -s "$(readlink "$NM" || echo "$NM")" "$CAY/pipeline/node_modules" 2>/dev/null
for t in phan-khu.sh chay-thu.sh; do
  sed -i '' -E "s/oneinvest_gt5_(pk|ct)([a-z0-9_]*)/oneinvest_gt5_${H}\1\2/g" "$CAY/$G/$t"
  echo "đổi tên DB thử trong $t: $(diff "$ROOT/$G/$t" "$CAY/$G/$t" | /usr/bin/grep -c '^>') dòng"
done
echo "bản mã: $BAN $SHA"; cd "$CAY" || exit 2
RC=0; export GT5_NGUON=$NGUON LC_ALL=en_US.UTF-8  # locale hay dùng của macOS; bash 3.2 ở locale này nuốt byte đầu của «»» vào tên biến
for t in "$@"; do
  s=$SECONDS; echo "===== $BAN · $t · $(date -u +%FT%TZ)"
  case "$t" in cong-tac-truoc-gt5) GT5_CHUAN=$TRUOC_GT5 bash $G/cong-tac.sh;; ham-gom|cong-tac|phan-khu|duong-noi|thuoc|dang-bai|chay-thu) bash "$G/$t.sh";; *) echo "không có thước $t"; false;; esac
  m=$?; [ $m = 0 ] || RC=1; echo "KẾT $BAN · $t: mã $m · $((SECONDS - s))s"
done
cd "$ROOT"; moc sau; exit $RC
