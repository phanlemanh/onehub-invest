# DA81 ghi thuộc tính S16 còn thiếu — kế hoạch thi công

**Goal:** Lệnh ghi thuộc tính S16 ghi đủ 3.046 căn còn thiếu mà không toà nào rời danh bạ trên cloud, và để trống ô loại hình của shophouse thấp tầng.

**Architecture:** Lõi thuần đánh dấu shophouse thấp tầng. Lệnh ghi thử trong một savepoint, đo toà nào rời `registry_buildings`, lùi savepoint, rồi ghi thật không có các ô loại hình đó và kiểm lại trước khi
COMMIT. Không chép luật L4, nên khi DA12 đổi luật thì chạy lại đúng lệnh là ghi nốt.

**Spec:** `docs/superpowers/specs/2026-12-23-ghi-thuoc-tinh-s16-con-thieu-design.md` · hợp đồng `_acceptance/ghi-thuoc-tinh-s16-con-thieu/contract.md`

## Global Constraints

- Không migration, không sửa `sync-cloud.mjs`, không đổi API.
- Ghi vào DB `oneinvest` đòi `--db-that`; không chạy `--ghi` trên máy thu trước Cổng Bằng chứng và gộp.
- Đầu ra không có mã căn, tên nguồn thật, tên lần thu; khoá căn chỉ ở `--json`.
- Ca chạm DB chạy trên cụm dùng một lần hoặc bản chép ở M5.

## Review Focus

- Toà có cả nhà riêng, shophouse và căn thương mại: mỗi ô một lý do (DA81-AC-3).
- Căn đã có loại hình từ lần thu trước không bị bước rút lấy mất (DA81-AC-4).
- Chỉ xong nửa việc của DA12: vẫn giữ (DA81-AC-6).
- Toà rời vì lý do khác loại hình: huỷ trọn (DA81-AC-7).
- Lần thu mới hơn thiếu căn: trang vẫn nói «Chưa chốt loại hình» (DA81-AC-8).

## Task 1: Lõi thuần
`pipeline/lib/thuoc-tinh-can-s16.mjs` — `SHOPHOUSE_S16` (năm mã); `phatBieuTuDong` trả ô loại hình của chúng ở nhà thấp tầng vào `bo` với `ly_do: "shophouse"`. Test: chín hàng ma trận mới trong `TTC-AC-3`.

## Task 2: Lệnh ghi
`pipeline/scripts/thuoc-tinh-can-s16.mjs` — `ghiChiTiet(c, phat, observedAt, runId, giu)`, `ghiGiuKhu(c, kq, runId)`, `gopGiu`, `inGiu`, `demO`; `ghi` giữ chữ ký cũ. Chạy thử cũng đi trọn đường ghi rồi ROLLBACK.
Test: `pipeline/tests/thuoc-tinh-can-s16-giu.itest.mjs`, ca `DA81-AC-2` tới `DA81-AC-7`, mỗi ca có chiều đỏ trên bản sao lệnh.

## Task 3: Trang Danh bạ
`app/src/lib/ops/thuoc-tinh-can.ts` thêm `loaiHinhCho`; `du-an-toa-grid.tsx` hiện `Badge` «Chưa chốt loại hình». Test: `DA81-AC-8`. `CONTEXT.md` có nhãn.

## Task 4: Probe, tờ áp
`probes/{db,app,may-thu,tai-lieu,khong-cloud}.sh`, `may-thu.mjs`, `dung-db-gia.mjs`, `ap.md`. `may-thu.mjs` so lệnh với `dem-doc-lap.sql`, chạy câu lùi rút nguyên từ `ap.md`.

## Task 5: Đo
Khe M5: đường nền, sáu ca DB, ca app, `may-thu.sh`; đếm lại mọi mốc và cập nhật hợp đồng, bảng phủ ca, `ap.md` trước Cổng Bằng chứng.
