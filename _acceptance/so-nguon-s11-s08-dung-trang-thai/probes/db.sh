#!/usr/bin/env bash
# db.sh <HT11-AC-n> — chạy đúng các ca của một AC trong scripts/so-nguon-s08.test.mjs trên cụm PostGIS dùng một lần (DB trống từ
# migration, không chạm DB :5433). Mã: HT11-AC-1, 2, 6, 9. Mã thoát là mã của test; sai đối
# số thoát 2; lọc không trúng ca nào thoát 1 (không xanh oan).
set -uo pipefail
MA="${1:-}"
[[ "$MA" =~ ^HT11-AC-(1|2|6|9)$ ]] || { echo "cách dùng: db.sh HT11-AC-<1|2|6|9>" >&2; exit 2; }
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$(mktemp)"
trap 'rm -f "$RA"' EXIT
cd "$GOC" || exit 2
# Trần 15 phút: quá thì TERM db-thu.sh (nó tự xoá cụm tạm) và thoát 124, không đứng giữ khe chấm.
TRAN=(perl -e 'my $t = shift; my $p = fork; if (!$p) { exec @ARGV or exit 127 } $SIG{TERM} = sub { kill TERM => $p }; my $qua = 0; $SIG{ALRM} = sub { $qua = 1; kill TERM => $p }; alarm $t; 1 while waitpid($p, 0) != $p; if ($qua) { print STDERR "db.sh: quá trần $t giây\n"; exit 124 } exit($? & 127 ? 128 + ($? & 127) : $? >> 8)' "${HT11_TRAN_GIAY:-900}")
"${TRAN[@]}" bash db/db-thu.sh oneinvest_suite_ht11_db --chay-trong node --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^$MA " scripts/so-nguon-s08.test.mjs 2>&1 | tee "$RA"
MA_THOAT=${PIPESTATUS[0]}
[ "$MA_THOAT" -eq 0 ] || exit "$MA_THOAT"
/usr/bin/grep -Eq 'pass [1-9]' "$RA" || { echo "db.sh: không ca nào khớp $MA" >&2; exit 1; }
# Ca bị bỏ qua không tính là đo được.
/usr/bin/grep -Eq 'skipped 0$' "$RA" || { echo "db.sh: có ca $MA bị bỏ qua" >&2; exit 1; }
