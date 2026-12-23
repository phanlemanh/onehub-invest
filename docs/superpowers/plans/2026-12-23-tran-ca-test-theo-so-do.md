# HT78 nới trần ca test theo số đo — kế hoạch

Hồ sơ `_acceptance/tran-ca-test-theo-so-do/`, thiết kế `docs/superpowers/specs/2026-12-22-tran-ca-test-theo-so-do-design.md`. Làm tuần tự, một phiên.

1. `pipeline/scripts/test-posts.test.mjs`: AC-2, AC-4, AC-5, AC-6 lên 1.350.000 ms; dòng nguồn số đo cạnh trần (AC-1).
2. `scripts/kiem-tin-rao-gan-khu-vuc.test.mjs`: trần lượt con 2.700.000 ms, trần ca 8.100.000 / 8.100.000 / 2.700.000; `chayLenh` nêu «quá trần» khi `ETIMEDOUT` (AC-2, AC-3).
3. `rang/`: `nap.mjs` nạp đúng tệp test trong cây và thay `test`, `spawnSync`; `kiem-gia.mjs` đứng thay lệnh kiểm; `db/db-thu.sh` chạy thật với docker giả. E1–E4 không chạm Postgres.
4. Commit mã, ghi `rang/moc.json`, thử tay E1–E4 cả hai chiều, chạy bốn bộ quét của luật đợt.
5. Lượt thật trên M5 qua khe phụ bằng `rang/m5-luot.sh`: ba phần song song, ra `evidence/`; E5 đọc.
6. Lượt chấm S4, thẻ Cổng Bằng chứng, PR.
