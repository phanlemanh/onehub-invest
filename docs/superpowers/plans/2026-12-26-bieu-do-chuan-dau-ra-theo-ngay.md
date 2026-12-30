# BT34 biểu đồ số thu theo ngày: kế hoạch thi công

**Đích:** Ops hiện số thu theo ngày của 7 trên 7 nguồn đang thu, kèm mức và bốn chuẩn từng ngày.
**Thiết kế:** `docs/superpowers/specs/2026-12-26-bieu-do-chuan-dau-ra-theo-ngay-design.md`. **Hợp đồng:** `_acceptance/bieu-do-chuan-dau-ra-theo-ngay/`.
**Nền:** nhánh trộn sẵn C2 (`feat/chuan-dau-ra-moi-dem`) để ca thử sinh dòng bằng chính `dungDong` của C2. Chỉ gộp sau C2.

## Ràng buộc chung

- Không migration, không đổi đường gửi cloud, không sửa khuôn dòng C2, không sửa tệp nào trong `scripts/chuan-dau-ra/`.
- Số S02 không rời máy chủ ở trang Thu thập: loại ngay trong câu SQL.
- React chỉ đọc: mọi phép gộp và mọi câu chữ của một ngày dựng ở máy chủ, trong `so-thu-theo-ngay.ts`.
- Test chạm DB chỉ chạy ở khe chấm.

## Việc 1. Đọc và gộp dòng: `app/src/lib/so-thu-theo-ngay.ts`, test `app/tests/so-thu-theo-ngay.test.tsx`

`gomSoThu(rows, nowMs)` thuần, trả `{ ngayDo, chuaDoTu, nguon: [{ code, nhip, tran, du, phu, nhan, ngay[] }] }`; `docSoThuAnToan(db, nowMs, "S02" | "khac-S02")` bọc lỗi.
Trục ngày kết ở ngày đo mới nhất, dài 60 ngày. Ca: AC-1 đến AC-4, AC-7 (E1–E4, E7), viết bảng tám trạng thái trước.

## Việc 2. Hình: `components/ops/collections/so-thu-{theo-ngay,nguon,hinh,dau}.tsx`

Cột và đường bằng recharts; bốn hàng dấu vẽ ở nhãn trục ngày của hình cột nên luôn thẳng cột với ngày. Nhãn ngày dùng chung hai hình. Mỗi hình một bảng số
cho trình đọc màn hình, số thô ở `<data value>` để phép đo đọc lại.

## Việc 3. Gắn vào hai trang

`collections-content.tsx`, `collections-view.tsx` (máy thu và máy chủ), `ops/quality/page.tsx` (khối riêng, tự báo lỗi); `DQ_SHARED_TABLE_FILTER_SQL` bỏ `scorecard:so-thu-cu`;
nhãn trong `dq-labels.ts`; `CONTEXT.md`, `catalog.md`. Ca E6, E8.

## Việc 4. Số thu cũ: `scripts/so-thu-cu.mjs`, test `scripts/so-thu-cu.test.mjs`

`--thu` chỉ in; mặc định ghi mỗi nguồn đang thu một dòng `scorecard:so-thu-cu`, xoá và chèn trong một giao dịch. Ngày trước bản đầu tiên của nguồn thì không ghi. Ca E5.

## Việc 5. Bộ đo và hồ sơ áp

`rang/chay.sh E1..E10`, `rang/do-that.mjs` (E10), `ap.md` đủ năm mục. Dữ liệu giả cho ui-check (E9). ROADMAP §2 sau khi có số thật.

## Chỗ dễ vấp (mỗi chỗ có một ca)

- Bỏ một ngày đo: cột ngày trước và dấu ngày ấy cùng hở, không thành 0.
- Dòng hỏng JSON đúng ngày đo mới nhất: nguồn vẫn còn hình, nhãn nói không đọc được dòng đo.
- Nguồn mới: không có «0» cho những ngày trước bản thu đầu tiên.
- Mức đổi giữa chừng: đường kẻ theo dòng mới nhất, nhãn ngày cũ giữ mức cũ.
- Điểm lẻ giữa hai ngày trống: vẫn thấy một chấm.
