# Hồ sơ áp lên máy thu — thuoc-s09-s07-nguon-kho (migration 149)

Áp SAU khi PR gộp, theo chữ ký Cổng Bằng chứng, từ `origin/main`. Mã đo (`scripts/lib/freshness.mjs`, `app/src/lib/freshness.ts`)
không đổi, nên thứ tự áp và kéo main không quan trọng. Không có bước cloud: `source_registry` không sync lên cloud.
Phụ thuộc: migration 140 đã áp (GS báo 01/12 19:14Z).

Số chạy thử và chạy thử cách lùi đo trên bản chép DB máy thu, dưới khoá s4, bằng một lệnh:
`bash db/db-thu.sh oneinvest_suite_nk5 --chay node _acceptance/thuoc-s09-s07-nguon-kho/probes/may-thu.mjs` (thoát 0 khi áp hai
lần không đổi sổ, lùi về đúng sổ trước áp, DB chung không bị ghi). Probe chỉ in mã và số.

1. **Sao lưu trước** — hai tệp, quyền 600, trong `~/onehub-backups/db/`:
   - `pg_dump -t source_registry --data-only --column-inserts` vào `source_registry-truoc-149-<giờ>.sql` (17 dòng INSERT, đếm sau áp 140).
   - Lệnh lùi sinh từ sổ trước áp vào `lui-149-<giờ>.sql`:
     `psql -At -c "SELECT format('UPDATE source_registry SET status = %L, cadence_hours = %s, source_ids = %L, stg_tables = %L WHERE code = %L;', status, coalesce(cadence_hours::text, 'NULL'), source_ids, stg_tables, code) FROM source_registry WHERE code IN ('S07','S09','S16') ORDER BY code"`.
     Tệp này mang `source_ids` (tầng A): chỉ ở máy thu.
2. **Lệnh áp** — `git -C ~/dev/onehub-invest show origin/main:db/migrations/149_source_registry_khop_ban_thu.sql` vào tệp tạm rồi
   `docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1` hai lần;
   lần hai không đổi ô nào (AC-1). Lần một có thể in một dòng `NOTICE: NK5: nguồn dùng chung ở … — bỏ qua N` (chỉ mã và số).
3. **Số chạy thử** — `probes/may-thu.mjs` trên bản chép, lượt S4 (điền sau lượt chấm):
   - `TRUOC-SO` / `SAU-SO`: S07, S09, S16 — trạng thái, nhịp, số `source_ids`, số bảng nạp.
   - `TRUOC` / `SAU`: hàng S07/S09/S16 của CLI — tuổi, SLO, trạng thái.
   - `AP-HAI-LAN khong-doi=true` · `KHAC 0` · `DB-CHUNG khong doi`.
   - Kỳ vọng theo đo 01/12 ~08:30Z: S09/vn từ quá hạn (~4xx giờ) về tươi (~1xx giờ); S07/vn xuất hiện, ĐỎ (bản thu mới nhất ~4xx giờ >
     48) tới khi làn ZCode nạp S07 — đỏ trung thực thay «chưa thu»; S16 trạng thái không đổi.
4. **Cách lùi** — chạy tệp `lui-149-<giờ>.sql` của bước 1 (UPDATE bốn cột cho S07, S09, S16); mã đo không đổi nên không cần lùi mã.
   **Đã chạy thử** (cùng probe, cùng bản chép, ngay sau áp): `LUI-KHOP so=true dong=<n>=<n>` — sổ sau lùi bằng sổ trước áp từng ô.
5. **Lệnh kiểm sau** — `node scripts/check-freshness.mjs --json` trên DB chung: hàng S09/vn, S07/vn, S16/vn bằng dòng `SAU` của số
   chạy thử (tuổi ± giờ đã trôi); lệch thì dừng và báo. `/ops/sources`: S07 hết nhãn «chưa thu».
