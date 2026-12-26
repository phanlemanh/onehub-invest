#!/usr/bin/env bash
# E3, E4, E5: ca thử của trang Thu thập, đúng lệnh đã duyệt ở Cổng Phạm vi. Bọc thành tệp vì bộ kiểm bằng chứng của kit
# chỉ nhận lệnh trỏ tới một tệp .sh, .js, .mjs hoặc .py, không nhận .tsx. DATABASE_URL trỏ cổng chết: không chạm DB nào.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)/app"
exec env -u VERCEL DATABASE_URL=postgres://127.0.0.1:1/khong node --import tsx --test tests/pheu-s03-nhip-do.test.tsx
