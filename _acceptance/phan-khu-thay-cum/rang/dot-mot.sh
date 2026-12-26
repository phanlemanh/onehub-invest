#!/usr/bin/env bash
# DA83 — lượt kiểm đợt một, chỉ chạy trên M5: ba nhánh app nối tiếp (bốn ca trang · chiều đỏ với hai tệp cũ · bản build), song song
# với hai nửa test pipeline nối tiếp trên cụm dùng một lần. Nhật ký trọn ở .acceptance-runs/phan-khu-thay-cum/dot-mot/.
# Bản build chạy trên bản trích của commit với node_modules thật (cp -c): Turbopack không nhận node_modules là symlink ra ngoài gốc.
#   dot-mot.sh   cả năm phần   ·   dot-mot.sh app   chỉ ba phần app   ·   dot-mot.sh build   chỉ bản build
# Thoát 0 khi: ca trang xanh, chiều đỏ ĐỎ, build đạt, hai nửa pipeline xanh. Thoát 2 khi đứng trên máy thu.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 2
grep -qE '^(export )?VAI="?may-thu' "$HOME/.config/onehub/hai-may.env" 2>/dev/null && { echo "dot-mot: máy thu, không chạy ở đây"; exit 2; }
CU=59682201f980ba7ea44101b7239c91d96e0192ac
TEP="app/src/lib/offers-public.ts app/src/lib/projects-public.ts"
R="$PWD/.acceptance-runs/phan-khu-thay-cum/dot-mot"; rm -rf "$R"; mkdir -p "$R/moi"
for t in $TEP; do cp "$t" "$R/moi/$(basename "$t")"; done
tra() { for t in $TEP; do cp "$R/moi/$(basename "$t")" "$t"; done; }
T=$(mktemp -d "${TMPDIR:-/tmp}/da83-build.XXXXXX")
trap 'tra; rm -rf "$T"' EXIT
mot() { # tên · mã mong (0 hay do) · lệnh
  local ten=$1 mong=$2 lenh=$3 t0=$SECONDS ma kq=DAT
  bash -c "$lenh" >"$R/$ten.log" 2>&1; ma=$?
  if [ "$mong" = 0 ]; then [ "$ma" = 0 ] || kq=HONG; else [ "$ma" != 0 ] || kq=HONG; fi
  echo "=== $ten $kq · mã $ma (mong $mong) · $((SECONDS - t0)) s" | tee -a "$R/tom-tat.txt"
}
CA='cd app && bash ../db/db-thu.sh oneinvest_suite_da83 --chay node --import tsx --test tests/phan-khu-thay-cum.test.tsx'
ca() {
  mot ca_trang 0 "$CA"
  for t in $TEP; do git show "$CU:$t" >"$t" || return 1; done
  mot chieu_do do "$CA"
  tra
}
build() {
  mot build 0 "git archive HEAD | tar -x -C '$T' && ln -s \"\$(readlink pipeline/node_modules)\" '$T/pipeline/node_modules' && cp -Rc \"\$(readlink app/node_modules)\" '$T/app/node_modules' \\
    && bash db/db-thu.sh oneinvest_suite_da83b --chay bash -c \"cd '$T/app' && npx next build\""
}
ong() { mot pipeline_a 0 'cd pipeline && npm run test:a'; mot pipeline_b 0 'cd pipeline && npm run test:b'; }
echo "bắt đầu $(date '+%F %T') · $(git rev-parse HEAD)"
case "${1:-}" in
  build) CAN=1; build ;;
  app) CAN=3; ca; build ;;
  *) CAN=5; { ca; build; } & ong & wait ;;
esac
for f in ca_trang chieu_do; do [ -f "$R/$f.log" ] || continue; echo "--- $f"; grep -E '^(not )?ok |✔|✖|^ℹ (tests|pass|fail|skipped)|Phân khu' "$R/$f.log" | head -40; done
echo "--- build"; tail -45 "$R/build.log"
for f in pipeline_a pipeline_b; do [ -f "$R/$f.log" ] || continue; echo "--- $f"; grep -E '^ℹ (tests|pass|fail|skipped)|^# (tests|pass|fail|skipped)|✖|^not ok' "$R/$f.log" | tail -30; done
cat "$R/tom-tat.txt"; echo "xong $(date '+%F %T')"
[ "$(grep -c ' DAT ' "$R/tom-tat.txt")" = "$CAN" ]
