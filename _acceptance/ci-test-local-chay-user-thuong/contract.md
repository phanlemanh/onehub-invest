---
schema_version: 1
feature: ci-test-local chạy container node bằng uid:gid của người gọi, không root — ca quyền tệp (QV-AC-5) thôi đỏ giả trên soát M5 (HT53)
slug: ci-test-local-chay-user-thuong
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-30-ci-test-local-chay-user-thuong-design.md
veto_state: mo
veto_opened_at: 2026-11-30T02:55:00Z
approved_by:
approved_at:
---

# Acceptance Contract: ci-test-local-chay-user-thuong

## Context

Hàng nền HT53, GS giao 30/11 (dãy P4). `scripts/ci-test-local.mjs:87` chạy `docker run node:<bản>` không `--user`, test chạy
bằng root, root bỏ qua `chmod` nên ca QV-AC-5 «cfg-chi-doc» ghi được và đỏ giả ở soát M5. Sửa cho container chạy bằng user
thường như runner GitHub; không cho ca bỏ qua khi root.

## Acceptance Criteria

- **AC-1** Given hàm `nguoiChay` với uid/gid tiêm vào, When gọi với (501, 20), (1001, 1001), (0, 0) và uid thiếu, Then trả
  `{user: "501:20", home: "/tmp/ci-home"}`, `{user: "1001:1001", …}`, ném «đang chạy bằng root», ném «không đọc được uid/gid»;
  gọi không tham số trả đúng `uid:gid` của tiến trình.
- **AC-2** Given `lenhDocker` với người chạy thường, When dựng đối số, Then `--user <uid:gid>` đứng trước ảnh `node:<bản>`,
  có `HOME=/tmp/ci-home`, script bắt đầu bằng `mkdir -p "$HOME"`, mount `<repo>:/repo` giữ nguyên; thiếu người chạy hay người
  chạy `0:0` thì ném «phải có --user khác root».
- **AC-3** Given docker trên máy, When chạy cùng phép thử của QV-AC-5 (ghi vào tệp `0444`) trong container dựng bằng
  `lenhDocker`, Then `id -u` bằng uid của tiến trình gọi và lệnh ghi bị chặn (`BI_CHAN`); đối chứng cùng script trong
  container không `--user` (lệnh cũ) chạy bằng root và ghi được (`GHI_DUOC`).
- **AC-4** Given HEAD của nhánh, When chạy `node scripts/ci-test-local.mjs --job app` trên bản sạch, Then job app thoát 0,
  bước test có `fail 0`, ca «QV-AC-5 zalo: việc xong → 1 dòng …» báo ok, và tập ca bỏ qua khớp `scripts/ci-bo-qua.json`.

## Coverage

bỏ coverage-scan — xem dòng `descope` trong sổ (một chiều: người chạy container; bảng phủ ca ở design doc).

## Đường đo

- Soát M5 của sha nhánh (`~/dev/onehub-coord/bin/soat-m5 soat <sha40> app` rồi `ket-qua`): `job_app.xanh = true`, `ca_do` không
  có QV-AC-5 — số này GS đọc, không phải eval của kho (máy soát nằm ngoài kho).

## Out of scope

- Chế độ `--cay` và `--agent-types` của ci-test-local đi cùng `chayJob` nên nhận `--user`; không chấm riêng trong vòng này.
- Sửa ca QV-AC-5 hay cho nó bỏ qua khi root.
- Container PostGIS của service (chạy theo ảnh, không đổi).

## Notes

- Ca CTU-AC-3 cần docker: bỏ qua khi `CI=true` (job scripts của GitHub không chạy container node riêng).
- **Chữ ký của hồ sơ này không phủ M5** cho tới khi có số soát M5 của đúng sha40 nhánh: `job_app.xanh = true`, `ca_do` không có
  QV-AC-5, không lỗi EACCES ở bước cài (cách docker gắn `/repo` trên M5 có thể khác máy chấm). GS đọc số này trước khi gộp.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: phép thử quyền tệp trong container có thể gắn nhầm thư mục khi kho nằm ở đường dẫn có dấu cách hay chữ có dấu.
  - Ngoài-3: bốn job pipeline, agent, data-api, scripts cũng chạy bằng user thường mà chưa có eval riêng, có thể đỏ ở lượt chạy đủ năm job.
  - Ngoài-4: gọi lệnh bằng root thì lệnh dừng nhưng để lại container PostGIS chạy ngầm tới khi xoá tay.
