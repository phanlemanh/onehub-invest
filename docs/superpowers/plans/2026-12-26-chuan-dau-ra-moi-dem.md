# C2 ghi chỉ số thu thập mỗi đêm — kế hoạch thi công

> Làm tại chỗ, tuần tự, trong phiên API3 (superpowers:executing-plans); hạng T2 nên không có cổng duyệt kế hoạch.

**Goal:** mỗi ngày từ 11:00 giờ VN máy tự lưu số đo, mức, kết luận bốn ô của từng nguồn đang thu, và một lệnh đếm số ngày liền đạt.

**Architecture:** lệnh BT21 thêm `measures` vào từng ô; `moi-dem.mjs` gọi nó như tiến trình con, soát rồi ghi `dq_check_results` trong một
giao dịch; `do-lam-giau.mjs` gọi `moi-dem.mjs` ở cuối chuỗi 15 phút.

**Spec:** `docs/superpowers/specs/2026-12-26-chuan-dau-ra-moi-dem-design.md` · **Hợp đồng:** `_acceptance/chuan-dau-ra-moi-dem/`

## Ràng buộc chung

- Không sửa `scripts/cloud-sync.sh`, `pipeline/sync-cloud.mjs`, `db/migrations/`, launchd.
- Chữ, kết luận, mã thoát của lệnh BT21 không đổi byte nào; JSON bỏ `measures` cũng không đổi. Vì vậy số thu của ngày trước chỉ có khi truyền
  cờ mới `--so-thu`.
- Không số thì `null`, không bao giờ 0. Đầu ra chỉ mang mã S0x.
- `pipeline/` không nhập mã của `scripts/`: gọi bằng tiến trình con.
- Không ca nào chạm DB :5433 chạy trên Mac mini khi không giữ khoá; bàn thử DB chạy ở khe M5.

## Quyết định thêm khi đọc mã

1. Hạn vòng quay (S02) đọc từ `source_registry.slo_hours` ở câu đọc sổ của lệnh BT21, không thêm trường vào `freshness.mjs`: tệp ấy nằm trong
   `paths` của nhiều hồ sơ đã ký.
2. Thước có câu đếm mà chưa có mức: `measure` là `completeness.limit`, `key` là tên thước.
3. `checked_at` của dòng là giờ mốc, để dòng đo lại không che dòng mới hơn ở báo cáo buổi sáng.
4. Ghi với `--now` chỉ được trên DB thử: ghi lùi ngày trên máy thu là số sai (mục Out of scope).
5. Trong chuỗi 15 phút, bước bỏ qua khi DB là DB thử mà không đặt `C2_NOW`: test sẵn có của DO3, NK2 chạy cả tệp ấy, không được đổi kết quả theo
   giờ trong ngày.
6. Xong một lượt thì bộ đếm lần thử về 0 (nguồn bật lại trong ngày vẫn được đo); dấu «đã cảnh báo hôm nay» thì giữ.
7. Dòng `scorecard:*` không vào câu đếm chung của Q1; báo cáo đọc riêng theo từng nguồn đang thu, nên thấy được cả nguồn thiếu dòng.

## Việc

- [ ] **1. `measures` ở lệnh BT21** — `scripts/chuan-dau-ra/xet.mjs`, `ban-thu.mjs` (`docSoThu`), `chuan-dau-ra.mjs` (cờ `--so-thu`).
  Mỗi phần của ô mang `measures: Đo[]`; `gop()` nối lại. Kiểm: bộ test BT21 cũ xanh nguyên; E2.
- [ ] **2. `scripts/chuan-dau-ra/dong-ngay.mjs`** (thuần + SQL dòng): `TEN_KIEM`, `GIO_MOC = 11`, `ngayCua(ms)`, `docDong(client)` trả
  `[{ id, code, day, measuredAt, status, detail }]`, `soatKetQua(json, maDangThu)`, `chuoiNgay(dong, ma, homNay)`.
- [ ] **3. `moi-dem.mjs`**: `--now --goc --goc-so --muc-chuan --thu --ghi-lai`; cổng giờ, tệp đếm lần thử, gọi lệnh trần 120 giây (dừng cả nhóm
  tiến trình), soát tên nguồn, ghi. Kiểm: E1, E3, E5, E6, E8, E9.
- [ ] **4. Gắn vào `pipeline/do-lam-giau.mjs`** `buocChuanDauRa()`, trần 180 giây, không đổi mã thoát. Kiểm: E6, E11.
- [ ] **5. `chuoi-dat.mjs`** chỉ đọc. Kiểm: E7, E8.
- [ ] **6. Báo cáo buổi sáng**: `dongChuanDauRa()` ở `scripts/lib/bao-cao-ngay.mjs`, câu đọc riêng ở `scripts/bao-cao-ngay.mjs`, hai dòng «đã biết»
  S02, S09 ở `muc-tieu.json`. Kiểm: E4, E5.
- [ ] **7. Nhãn Ops**: `app/src/lib/dq-labels.ts`, thuật ngữ ở `CONTEXT.md`. Kiểm: E10.
- [ ] **8. Bàn thử**: `scripts/chuan-dau-ra-moi-dem.test.mjs`, `scripts/lib/the-gioi-chuan-dau-ra.mjs` (dời phần dựng thế giới khỏi test BT21, không đổi ca nào),
  `_acceptance/chuan-dau-ra-moi-dem/rang/`.
- [ ] **9. Chạy thử ở M5, sửa, rồi E12 dưới khoá `s4`, hồ sơ áp máy thu, chấm.**

## Review Focus

- Nguồn đổi trạng thái giữa lúc lệnh chạy và lúc ghi → ghi theo sổ lúc ghi, không ghi nguồn vừa tạm dừng.
- `detail` của dòng cũ hỏng JSON → bước và lệnh đếm bỏ qua dòng ấy, coi như thiếu ngày, không vỡ.
- Tiến trình cha bị dừng giữa lượt → bộ kiểm khuôn con không để lại mồ côi.
- Trần 60 kết nối hay bảng bị khoá → bước thôi chờ sau 10 giây, chuỗi gửi cloud chạy tiếp.
- Ngày đầu sau khi gộp → báo cáo 07:00 nêu thiếu số nếu gộp sau nửa đêm; đúng sự thật, ghi trong hồ sơ áp.
