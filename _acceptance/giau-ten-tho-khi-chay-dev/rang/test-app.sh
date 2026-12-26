#!/usr/bin/env bash
# test-app.sh: bộ test app của HT94 (E5, E6, E8), không chạm DB. Bọc trong một tệp của kho để dòng verifier của báo cáo trỏ đúng tệp có thật.
cd "$(dirname "$0")/../../../app" || exit 2
exec node --import tsx --test tests/giau-ten-tho-dev.test.tsx
