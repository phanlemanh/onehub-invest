# Kế hoạch thi công — canh-bao-day-kho-rieng-nhan (VH17)

Duyệt kế hoạch (Cổng 1.5): Mạnh, 2026-12-06T09:17Z, «Duyệt kế hoạch».

Hợp đồng: `_acceptance/canh-bao-day-kho-rieng-nhan/contract.md` (duyệt 06/12). Thiết kế:
`docs/superpowers/specs/2026-12-06-canh-bao-day-kho-rieng-nhan-design.md`. Mọi task tuần tự trong vòng chính (`independent: false`
cả sáu: T2 dùng hàm của T1, T3 thử cả hai, T4–T5 theo hằng mới). Kiểm từng task bằng `node --test` đúng tệp — không test nào chạm
DB, không gọi GitHub thật, không đọc token thật.

## T1 — bộ gửi: kho nhận, cấm kho điều phối, phép thử quyền

- Files: `scripts/lib/canh-bao/gui.mjs`
- Việc:
  - `KHO_MAC_DINH = "phanlemanh/onehub-canh-bao"`; `KHO_CAM = "phanlemanh/onehub-coord"`.
  - `laKhoCam(kho)`: so không phân biệt hoa thường, bỏ khoảng trắng hai đầu. `taoBoGui` ném `LoiGui("kho điều phối bị cấm: …")`
    trước khi tạo hàm gọi `gh` nào.
  - `docMaHttp(stdout)`: mã từ dòng đầu `HTTP/<x> <mã> …` của `gh api --include`; không có dòng trạng thái → `null`.
  - `kiemQuyen()`: bốn lời gọi theo bảng §2.1 thiết kế (đọc kho điều phối; dispatch `kiem-quyen` tới kho điều phối; tạo blob
    ở kho điều phối; dispatch `kiem-quyen` tới kho nhận), mỗi lời gọi `--include`, không ném khi `gh` thoát 1 — trả
    `{ket: [{ten, ma, dat, dong}], dat}`. Mã `null` (lỗi kết nối, hết giờ) → «không kiểm được».
  - `kiemThuHoi()`: `gh api --include user`; 401 → đạt «token đã thu hồi»; 2xx → «token cũ còn sống»; `null` → «không kiểm được».
- Kiểm: `node --test --test-name-pattern 'VH17-AC-2 |VH17-AC-3 ' scripts/canh-bao-day/kho-nhan.test.mjs`
- Phục vụ E2, E3.

## T2 — bộ đẩy: khoá kho trong trạng thái, hai cờ kiểm

- Files: `scripts/lib/canh-bao/so-viec.mjs`, `scripts/canh-bao-day.mjs`
- Việc:
  - `docTrangThai` trả thêm `kho` (vắng → `null`); `ghiTrangThai` ghi `kho`.
  - Trong `luot`: sau `docTrangThai`, `trangThai.kho !== kho` (kể cả `null` khi tệp đã có điều kiện) → dòng
    `canh-bao: đổi kho <cũ|chưa ghi> → <mới> — gửi lại mọi điều kiện đang đỏ`, `dieuKien = {}`, giữ `vach`. Tệp trống (lượt đầu)
    không in dòng đổi kho. Ghi trạng thái kèm `kho`.
  - `thamSo`: `--kiem-quyen`, `--kiem-thu-hoi`. `chayLuot` gặp một trong hai → không lấy khoá lượt, không đọc nguồn, không ghi
    trạng thái; in dòng từng phép thử rồi `kiem-quyen: ĐẠT` / `token đã thu hồi` (thoát 0) hoặc dòng lệch (thoát 6,
    `MA_KIEM_LECH`). Kho cấm ở `--kho` → thoát 4 như lượt thường.
  - Đầu tệp: cập nhật dòng dùng và bảng mã thoát (thêm 6).
- Kiểm: `node --test --test-name-pattern 'VH17-AC-1 |VH17-AC-2 |VH17-AC-3 ' scripts/canh-bao-day/kho-nhan.test.mjs` và
  `node --test scripts/canh-bao-day.test.mjs`
- Phục vụ E1, E2, E3.

## T3 — tệp test VH17

- Files: `scripts/canh-bao-day/kho-nhan.test.mjs` (mới), `scripts/canh-bao-day/fixtures/gh-include/` (mới: `401.txt`,
  `ket-noi.txt` chép từ `gh` 2.97.0 thật với `GH_TOKEN` giả, bỏ dòng mã yêu cầu; các mã 200, 201, 204, 403, 404 dựng cùng khuôn
  dòng trạng thái + header + thân)
- Việc — ca tên `VH17-AC-n …`, mỗi phép đo có cặp hai chiều trên cùng fixture:
  - AC-1: gốc kho tạm chép bộ đẩy thật (khuôn diễn tập VH1b-AC-6), `gh` giả ghi sổ + nối dispatch vào `cai-xu-ly.mjs`, chạy qua
    bọc theo nhịp 300 giây. Ca đổi kho: bản mới cấm kho điều phối nên không sinh được trạng thái «đã gửi tới kho cũ»; trạng thái
    ấy sinh bằng bộ đẩy đời VH1b (`git show d7bbf8ab7:<tệp>` vào gốc tạm thứ hai), rồi chép tệp trạng thái sang gốc chạy bản mới.
    Chiều đỏ hằng cũ, chiều đỏ bỏ nhánh lệch kho.
  - AC-2: ma trận năm tên (hai tên cấm, hai tên được, khoảng trắng) × hai đường (`--kho`, `taoBoGui`); băm trạng thái; chiều đỏ.
  - AC-3: ma trận `kiem-quyen` và `kiem-thu-hoi` viết trước, `gh` giả phát fixture; chiều đỏ đọc stderr, chiều đỏ lỗi kết nối.
  - AC-4: bọc thật với tệp token sentinel 0600, `gh` giả ghi `GH_TOKEN` nó nhận; quét sentinel; đọc YAML workflow; chiều đỏ.
  - AC-5: quét chuỗi `onehub-coord` trên danh sách tệp theo glob, bảng chỗ được phép; chiều đỏ trên bản sao cây.
- Kiểm: `node --test scripts/canh-bao-day/kho-nhan.test.mjs`
- Phục vụ E1–E5.

## T4 — test VH1 và VH1b theo đích mới

- Files: `scripts/canh-bao-day.test.mjs` (assert đích dòng 289 → kho nhận); `scripts/canh-bao-day/cai.test.mjs` chỉ khi ca
  VH1b-AC-6 đỏ vì tên kho (gh giả của nó khớp `dispatches$`, dự kiến không cần sửa — nếu phải sửa, báo GS vì VH15 cùng sửa tệp này).
- Kiểm: `node --test scripts/canh-bao-day.test.mjs scripts/canh-bao-day/cai.test.mjs`
- Phục vụ E1 (không để hồi quy ở VH1, VH1b).

## T5 — runbook

- Files: `docs/ops/canh-bao-day.md`
- Việc: đích gửi là kho nhận; mục Token chỉ kho nhận, ba quyền, ghi số kho bằng 1; thêm `--kiem-quyen`, `--kiem-thu-hoi`, mã
  thoát 6 vào «Đọc log»; mục «Workflow ở kho riêng tư» trỏ bản sao kho nhận; mục mới «Đổi kho (VH17)» tóm thứ tự hồ sơ áp, thu
  hồi token cũ, gỡ workflow cũ ở kho điều phối (chỗ duy nhất của runbook được nhắc `onehub-coord`). Không câu nào giao token cho
  agent.
- Kiểm: ca `VH17-AC-5` (quét chuỗi) xanh.
- Phục vụ E5, E6.

## T6 — đóng S3

- `/verify` phạm vi `scripts`: `node --test scripts/*.test.mjs` CHẠM DB qua vài ca (luật kho: không chạy trên Mac mini khi không giữ
  khoá) → chỉ chạy đích danh `scripts/canh-bao-day.test.mjs`, `scripts/canh-bao-day/*.test.mjs`, `node --check` các `.mjs` đổi.
- Contract `status: implemented`, commit, đẩy, báo GS xin khe chấm M5.
