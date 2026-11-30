#!/usr/bin/env bash
# Sau lượt dựng đầu căn S09 (mục 2 hồ sơ áp DA43): ghi ra tệp danh sách khoá do CHÍNH lượt dựng tạo. Khuôn ghi-khoa.sh của DA33, đổi
# điểm neo: DA43 không đúc toà, nên mốc T lấy từ bí danh căn S09 `danh-ba-can/…` mới nhất tạo sau T0. Bộ dựng chạy một giao dịch, mọi
# dòng nó chèn mang cùng now() của giao dịch ấy; mỗi bảng chỉ lấy dòng có mốc ĐÚNG bằng T. field_assertions theo run_id `dbv-…` duy nhất
# trong [T0, T1]. Chỉ đọc. In khoá vật thể và id, không in mã căn hay tên.
#   DB=<tên DB, mặc định oneinvest> bash ghi-khoa.sh '<T0>' '<T1>' > ~/onehub-backups/db/khoa-da43-<thời điểm>.tsv
set -euo pipefail
T0=$1; T1=$2; DB=${DB:-oneinvest}
Q(){ docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$DB" -Atc "$1"; }
NEO="source = 'S09' AND kind = 'ma_nguon' AND value LIKE 'danh-ba-can/%' AND first_seen >= '$T0'"
T=$(Q "SELECT max(first_seen) FROM registry_aliases WHERE $NEO")
[ -n "$T" ] || { echo "không có bí danh căn S09 nào tạo sau $T0 — không có gì để ghi" >&2; exit 2; }
n=$(Q "SELECT count(DISTINCT first_seen) FROM registry_aliases WHERE $NEO")
[ "$n" = 1 ] || { echo "bí danh căn S09 tạo sau $T0 mang $n mốc khác nhau — không phải một lượt; DỪNG" >&2; exit 3; }
echo "# db	$DB"
echo "# moc	$T"
Q "SELECT 'buildings', building_key FROM buildings WHERE created_at = '$T' ORDER BY 2" | tr '|' '\t'
Q "SELECT 'stacks', stack_key FROM stacks WHERE created_at = '$T' ORDER BY 2" | tr '|' '\t'
Q "SELECT 'units', unit_key FROM units WHERE created_at = '$T' ORDER BY 2" | tr '|' '\t'
Q "SELECT 'registry_aliases', id FROM registry_aliases WHERE first_seen = '$T' ORDER BY 2" | tr '|' '\t'
Q "SELECT 'review_queue', id FROM review_queue WHERE created_at = '$T' ORDER BY 2" | tr '|' '\t'
Q "SELECT 'asset_nodes', id FROM asset_nodes WHERE created_at = '$T' ORDER BY 2" | tr '|' '\t'
RUN=$(Q "SELECT string_agg(DISTINCT run_id, ',') FROM field_assertions WHERE run_id LIKE 'dbv-%' AND created_at BETWEEN '$T0' AND '$T1'")
case "$RUN" in *,*) echo "field_assertions trong khoảng mang nhiều run_id ($RUN) — DỪNG" >&2; exit 3;; esac
echo "# run_id	${RUN:--}"
[ -z "$RUN" ] || Q "SELECT 'field_assertions', id FROM field_assertions WHERE run_id = '$RUN' ORDER BY 2" | tr '|' '\t'
