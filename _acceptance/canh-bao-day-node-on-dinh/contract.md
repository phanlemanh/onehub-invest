---
schema_version: 1
feature: "Job cảnh báo đẩy trên máy thu vẫn chạy theo nhịp 5′ sau khi nâng node rồi xoá bản cũ: plist trỏ đường node ổn định, không đường mang số phiên bản"
slug: canh-bao-day-node-on-dinh
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-08
design_doc: docs/superpowers/specs/2026-12-06-canh-bao-day-node-on-dinh-design.md
---

# Acceptance Contract: canh-bao-day-node-on-dinh

## Context

Hàng VH15 (mốc MSV1, GS giao P4 06/12). Cổng Đáng: Mạnh «mở hợp đồng mới» cho Ngoài-1 ở Cổng Bằng chứng VH1b 05/12 10:53Z. Bộ cài
`scripts/canh-bao-day/cai.mjs` của VH1b (PR #681) ghi vào plist đường node đã giải symlink (`…/node-v24.21.0/bin/node`); nâng node rồi
xoá bản cũ thì job cảnh báo không chạy nữa mà `kiem` vẫn báo «đã nạp». Vòng này sửa bộ cài và `kiem`; cài lại trên máy thu là bước
sau gộp, cần lời riêng của Mạnh.

## Criteria

- AC-1 (node lấy như command -v node): Given PATH tạm có `local/bin/node` là symlink tới bản `node-v1.0.0`, When chạy `cai.mjs ve`
  (và `cai`), Then `ProgramArguments[0]` của plist đúng bằng `<tạm>/local/bin/node` (chưa giải symlink), đoạn đầu `PATH` trong
  `EnvironmentVariables` là `<tạm>/local/bin`, và không đoạn nào của hai giá trị khớp mẫu số phiên bản.
- AC-2 (từ chối đường mang số phiên bản): Given node đầu tiên trên PATH nằm ở một trong ba dạng `…/node-v24.21.0/bin/node`,
  `…/versions/node/v24.21.0/bin/node`, `…/node/24.21.0/x64/bin/node`, When chạy `ve` và `cai`, Then mỗi lệnh thoát 2, câu in chứa
  đường ấy, «số phiên bản» và `--node`, và `cai` không ghi tệp plist nào.
- AC-3 (cờ --node): Given PATH không có node ổn định, When chạy `cai --node <đường>`, Then đường ổn định chạy được → plist mang đúng
  đường ấy, thoát 0; đường mang số phiên bản → thoát 2 như AC-2; đường vắng hay không chạy được → thoát 2, câu in gọi tên đường và
  «không chạy được»; PATH không có node nào và không có `--node` → thoát 2, câu in nói không tìm thấy node.
- AC-4 (diễn tập đổi node): Given đã `cai` trên cây tạm như máy thu (symlink ổn định trỏ `node-v1.0.0`) và một lượt chạy đúng
  `ProgramArguments` dưới `PATH` của plist đã ghi một dòng log, When đổi symlink sang `node-v2.0.0` rồi xoá hẳn `node-v1.0.0` và chạy
  lại đúng lệnh ấy, Then lượt hai thoát 0 và log có dòng thứ hai; cùng cây, plist do chính `vePlist` sinh với đường đã giải symlink
  thì lượt hai thoát khác 0 (đối chứng đỏ, không plist viết tay).
- AC-5 (kiem nói thật về node): Given `launchctl print` giả báo đã nạp và plist do chính `vePlist` sinh (không viết tay), When chạy
  `kiem`, Then năm trạng thái của `ProgramArguments[0]` cho năm kết: tệp chạy được, không mang số phiên bản → in
  `node: <đường> — ổn định`, thoát 0; tệp vắng → in `node: <đường> — HỎNG: không chạy được`, thoát 1; mang số phiên bản mà tệp còn →
  in `node: <đường> — mang số phiên bản`, thoát 1; mang số phiên bản VÀ tệp vắng (đúng sự cố sau khi nâng node) → in dòng HỎNG, thoát
  1 (HỎNG thắng); plist vắng → in `plist: vắng`, thoát 1. Mọi ca thoát 1 in thêm «chạy lại cai». Trên macOS, giá trị bộ đọc của
  `kiem` lấy ra bằng giá trị `plutil -extract ProgramArguments.0 raw` trên cùng tệp.
- AC-6 (cấy lại thì đỏ gọi tên): Given bản chép `scripts/canh-bao-day/` trên thư mục tạm, When cấy từng lỗi — quay về
  `process.execPath`; `timNode` giải symlink; bỏ phép từ chối số phiên bản; `kiem` bỏ phép xem node; PATH của plist dùng thư mục đã
  giải — rồi chạy test VH15 trên bản chép, Then mỗi vế cho test đỏ, và câu đỏ của vế chứa «số phiên bản» hoặc «không chạy được»;
  bản chép không cấy thì xanh.
- AC-7 (tài liệu và hồ sơ áp) (judgment): Given `docs/ops/canh-bao-day.md` và `ho-so-ap.md`, When người vận hành nâng node trên máy
  thu hay cài lại plist theo hai tệp ấy, Then runbook có mục «Nâng node trên máy thu» (chạy `kiem` sau khi nâng, dòng node khác
  «ổn định» thì chạy lại `cai`), và hồ sơ áp có đủ năm thứ: lệnh áp, chạy thử, sao lưu plist cũ, cách lùi, lệnh kiểm sau — trong đó
  lệnh kiểm sau đọc `ProgramArguments[0]` trên máy thu và chờ một dòng log mới trong 5′.
- AC-8 (VH1b không lùi): Given `scripts/canh-bao-day/cai.test.mjs` trên `origin/main` (sau khi #681 gộp) làm đường cơ sở, When so
  với bản trên nhánh, Then tập tên ca bằng nhau, không ca nào skip hay todo, mỗi ca có số lời gọi `assert` không ít hơn bản cơ sở, và
  `node --test scripts/canh-bao-day/cai.test.mjs` xanh trọn.
- AC-9 (launchd thật trên M5): Given lời riêng của Mạnh cho một job launchd tạm trên M5 (Hỏi-2), When nạp vào miền `gui/<uid>` một
  plist do `cai.mjs ve` sinh (nhãn tạm, tệp plist ở thư mục tạm, chương trình là bọc giả chỉ ghi một dòng log, không token), chờ một
  dòng log, đổi symlink node sang bản khác rồi xoá bản cũ, Then trong một nhịp kế log có dòng mới; rồi `bootout` và xoá thư mục tạm,
  `launchctl print` không còn nhãn ấy. Mạnh không cho thì AC này bỏ và ngưỡng ở `opportunity.md` ghi «diễn tập bằng tiến trình con».

## Coverage

Bỏ quét hình thái (sổ `d-20261206T002043Z-9`); ba trục kê tay:

- Nguồn đường node: PATH symlink ổn định (AC-1, AC-4) · PATH mang số phiên bản, ba dạng (AC-2) · `--node` ổn định / mang số phiên
  bản / vắng hay không chạy được (AC-3) · không tìm thấy node (AC-3).
- Lệnh: `ve` (AC-1, AC-2) · `cai` (AC-1–AC-4) · `kiem` (AC-4, AC-5) · `go`, `xuat-workflow` không đổi (AC-8).
- Trạng thái node sau khi cài: trước nâng (AC-4 lượt một, AC-5 ổn định) · sau đổi symlink và xoá bản cũ (AC-4 lượt hai, AC-5 vắng,
  AC-9 trên launchd thật) · plist cũ mang số phiên bản, tệp còn hay đã xoá (AC-5).

## Out of scope

- Nạp job launchd thử hay nâng node thật trên MÁY THU — đụng các job đang chạy; bản thử launchd thật chạy trên M5 (AC-9, Hỏi-2).
- Cài lại plist trên máy thu — bước sau gộp, ZV qua tin GIAO, sau lời riêng của Mạnh (Hỏi-1, sổ `d-20261206T002043Z-8`).
- Báo job chết vì lý do khác node (đọc `last exit code` của launchd) — thuộc dead-man VH4.
- Đổi plist ops-apply hay plist khác của kho — chúng đã dùng `__NODE__`.

## Đường đo

- «Plist do bộ cài sinh ra không chứa đường node có số phiên bản»: số từ test AC-1, AC-2 trên CI; trên máy thu, lệnh kiểm sau của
  hồ sơ áp in `ProgramArguments[0]` — AC-1 và AC-7 bảo đảm.
- «Trên bản cài thử, đổi symlink rồi xoá bản cũ, lượt kế vẫn ghi log và kiem báo đúng trạng thái»: launchd thật trên M5 (AC-9),
  diễn tập tiến trình con (AC-4), kiem năm trạng thái (AC-5) — AC-4, AC-5, AC-9 bảo đảm.
- «Cấy lại đường có số phiên bản → test đỏ gọi tên»: probe `cay-node.mjs` in bảng vế, 0 vế sống — AC-6 bảo đảm.

## Notes

- S3 chờ #681 (VH1b) gộp vào `main` (sổ `d-20261206T002043Z-7`).
- Đường nền S1 không chạy trên Mac mini (không giữ s4); soát trên M5 sau khi đẩy nhánh (sổ `d-20261206T002043Z-2`).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-10:
  - Ngoài-1: Chỉ đường node kiểu tương đối khi cài thì job có thể báo đã cài mà không chạy khi hệ thống gọi; cài lại bằng đường đầy đủ.
  - Ngoài-2: Cờ `--node=<đường>` có dấu bằng bị bỏ qua lặng lẽ, bộ cài dùng node tìm trên máy.
  - Ngoài-3: Phép kiểm không lùi E8 so với `origin/main` động, nên sau khi gộp nó luôn xanh và thôi bắt lùi.
  - Ngoài-4: Đường node tương đối (từ cờ hay mục PATH tương đối) được ghi vào plist, bộ cài báo «đã cài» mà job không chạy.
  - Ngoài-5: Phép thử cấy lỗi vế execPath có thể đỏ giả trên máy chấm cài node ở đường không mang số phiên bản.
  - Ngoài-6: Ca kiểm «cai từ chối» đếm 0 lời gọi launchctl mà không có đối chứng dương và không ghim câu từ chối.
  - Ngoài-7: Phép thử cấy lỗi E6 xếp một bản cấy chỉ đổi chữ hoa nhãn `node:` cùng tên với lỗi «kiem bỏ xem node»; E5 vẫn bắt bản cấy ấy.
