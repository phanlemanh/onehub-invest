# HT97 phép đo cũ theo sổ tiền mới — kế hoạch thi công

Hồ sơ `_acceptance/phep-do-cu-theo-so-tien-moi/`, thiết kế `docs/superpowers/specs/2026-12-26-phep-do-cu-theo-so-tien-moi-design.md`. Chỉ sửa phép đo.

1. **HT68, E5:** `pipeline/lib/ops-facts-moc.test.mjs` áp 183 sau 052; chốt `chotDbThu` chỉ nhận DB của lượt.
2. **PL29, E7 và E8:** `_db.mjs` thêm `them183(c)`, `mauDay(n)` và một hàm chặn tên DB dùng chung cho `dbRong`, `xoaDb`, `them183`; `trang.mjs`, `facts.mjs`,
   `seed.mjs` gọi `them183`; `facts.mjs` mồi thêm 500 nhóm và đòi đầu ra của trang vượt 65.536 byte; `_render.mts` in xong hẳn rồi mới thoát.
3. **PL29, E12:** `pham-vi.sh` so hai commit cố định, thiếu commit thì thoát 2.
4. **Phép đo của hàng:** `rang/do.mjs` (E1 đến E6), `rang/moc.json`.
5. **Chạy trên M5:** E1, E2, E3; ghim lại `so-cuoc-goi-ai`; ghi `chot`, `run_id`, `chot_ghim` vào `moc.json`; E6; lượt chấm của hàng.
