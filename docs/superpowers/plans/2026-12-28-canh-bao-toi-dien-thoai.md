# HT111 cảnh báo tới điện thoại — kế hoạch thi công

> Làm tại chỗ theo superpowers:executing-plans, test viết trước. Hạng T2: không có cổng duyệt kế hoạch.

**Đích:** S03 mất phiên thì người nhận được gán vào issue lúc mở, được nhắc tên ở mọi lượt nhắc; đo được số phút từ lúc hỏng tới lúc người biết.

**Spec:** `docs/superpowers/specs/2026-12-28-canh-bao-toi-dien-thoai-design.md`; hợp đồng và phép đo ở `_acceptance/canh-bao-toi-dien-thoai/`.

## Ràng buộc chung

- Không sửa `scripts/canh-bao-day.test.mjs`, `doc-nguon.mjs`, `dieu-kien.mjs`. Không thêm khoá vào `_acceptance/config.yaml`.
- Không đẩy gì sang kho cảnh báo, không gửi gói thật, không gọi launchctl, không chạm DB, không đọc tệp token.
- Phiên bản gói giữ 1. `cai-xu-ly.mjs` tự chứa, không import. Không tên tài khoản nào trong bộ xử lý, workflow, `can-nguoi.mjs`.
- Loại cảnh báo khác: chuỗi lời gọi y như commit `da9a72909`; khác biệt duy nhất là dòng `Đỏ từ` ở issue S03.
- Test ở `scripts/canh-bao-dien-thoai.test.mjs`, tên ca `HT111-AC-<n> …`, chiều đỏ `chiều đỏ HT111-AC-<n> …`.

## Chỗ dễ hỏng cần test

1. Gửi hỏng ở lượt gọi ngay khi tệp trạng thái không có S03 (chỉ còn issue mở): lượt sau phải gọi lại, không chờ 6 giờ → Việc 1.
2. `gh api` không nhận `-R`; `gh issue` thì cần → Việc 2, chạy qua đường vào thật.
3. GitHub trả tên khác hoa thường với tên cấu hình: vẫn là gán được → Việc 2.
4. Tên sai khuôn không được in vào lời gọi `gh` hay lọt vào đường API → Việc 2.
5. 👍 của người nhận cũ sau khi đổi người nhận vẫn tính cho issue cũ → Việc 4.

## Việc 1 — bộ đẩy biết loại nào cần người

Tệp: tạo `scripts/lib/canh-bao/can-nguoi.mjs`; sửa `so-viec.mjs`, `soan.mjs`, `gui.mjs`, `canh-bao-day.mjs`.

- `BANG_CAN_NGUOI` (đóng, một dòng `s03` + `session`), `laCanNguoi(khoa, reason) → boolean`, `ganCanNguoi(doMap, heartbeat)` thêm `canNguoi: true` và `tu: <ISO dòng DOWN đầu>` cho `s03`.
- `lapViec`: dấu `canNguoi` dính trong trạng thái tới khi đóng; vừa thành cần người thì `nhac` ngay một lần; việc `mo`, `nhac` mang `can_nguoi: true`; `dong` không mang.
- `soan`: S03 ở `mo`, `nhac` có dòng `Đỏ từ` khuôn đang dùng của job.
- `dongGoi` thêm `can_nguoi: true` chỉ khi cần; `docGoiTin` ném `goi-tin: can_nguoi lệch khuôn` khi trường có mà không phải boolean.
- Gửi hỏng ở lượt gọi ngay mà trạng thái cũ không có khoá: bỏ khoá khỏi trạng thái mới.
- Ca: HT111-AC-2 (năm kịch bản, tệp trạng thái bản cũ, gửi hỏng), HT111-AC-3 (39 ô và lượt 13 giờ so với `da9a72909`).

## Việc 2 — bộ xử lý gọi người

Tệp: `scripts/canh-bao-day/cai-xu-ly.mjs`, `cai-workflow.yml`.

- `xuLy(goi, { gh, kho, nguoiNhan })`. Tạo issue rồi `GET repos/<kho>/assignees/<tên>`, `POST repos/<kho>/issues/<số>/assignees`, đọc `assignees` trong trả lời. Nhắc: hỏi tên trước, bình luận kèm `Gọi @<tên>: …`.
- Hỏng: issue hay bình luận vẫn vào, rồi ném `không gọi được người nhận: <kiểu>`; đường vào thoát 2.
- `ghThat` không thêm `-R` cho `gh api`. Workflow thêm `NGUOI_NHAN: ${{ vars.NGUOI_NHAN || github.repository_owner }}`.
- Ca: HT111-AC-1, HT111-AC-4 (chín ô hỏng, hai cặp bản lệch, trường lệch kiểu ở hai bộ đọc).

## Việc 3 — lượt thử điện thoại

Tệp: `canh-bao-day.mjs`, `soan.mjs`, ba danh sách khoá (`gui.mjs`, `soan.mjs`, `cai-xu-ly.mjs`) thêm `thu-dien-thoai`.

- `--thu-dien-thoai <mo|nhac|dong>`: một gói, không khoá lượt, không đọc hay ghi trạng thái; vẫn soát tầng A và kiểm kho riêng tư. Đối số khác → thoát 4, 0 lời gọi.
- Ca: HT111-AC-5.

## Việc 4 — lệnh đo

Tệp: tạo `scripts/canh-bao-day/do-nguoi-biet.mjs`, mẫu ở `scripts/canh-bao-day/fixtures/kho-nhan/`.

- `doNguoiBiet({ issues, binhLuan, dau, nguoiCauHinh, bayGio, khoa }) → { dong, trungVi, khongCanNguoi }` thuần; phần CLI đọc bằng `gh api` không có phương thức ghi; `gh` lỗi thoát 2.
- `--thu-dien-thoai` đo issue thử thay cho S03.
- Mẫu chụp từ issue 4 và 7, lọc còn trường dùng tới, soát tầng A trước khi commit. Mẫu của lời gọi gán và của 👍 viết theo tài liệu, ghi rõ trong tệp.
- Ca: HT111-AC-6, mười ô.

## Việc 5 — sổ tay, hồ sơ áp, khuôn chạy ca

- `docs/ops/canh-bao-day.md` mục «Cảnh báo tới điện thoại»; `_acceptance/canh-bao-toi-dien-thoai/ap.md` đủ năm thứ; `rang/ca.sh` với sáu đối số `mo nhac yen hong thu thuoc`.
- Kiểm: bốn bộ quét CI, trọn `scripts/*.test.mjs` của nhóm cảnh báo, soát nhánh độc lập, rồi mới xin khe chấm.
