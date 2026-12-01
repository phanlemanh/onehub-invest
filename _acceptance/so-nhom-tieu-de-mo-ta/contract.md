---
schema_version: 1
feature: Sổ nhóm lưu tiêu đề chuẩn hoá và mô tả đặc trưng của từng nhóm, ghi qua route ops có audit và giữ được bản trước
slug: so-nhom-tieu-de-mo-ta
owner: phanlemanh@gmail.com
risk_tier: T3      # máy suy: db/migrations/** và app/src/app/api/v1/ops/** (t3_paths); hàng lộ trình ghi T3
surfaces: [api, cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-30-so-nhom-tieu-de-mo-ta-design.md
approved_by: Mạnh
approved_at: 2026-11-30
---

# Acceptance Contract: so-nhom-tieu-de-mo-ta

## Context

Hàng ON19, nền của QD1a–QD1c (Mạnh 24/10): cần chỗ lưu và route ghi tiêu đề chuẩn hoá, mô tả đặc trưng của từng đơn vị
trong sổ `collection_units` (PL12) trước khi có màn sửa (ON20) và trước khi agent đọc được. Hôm nay sổ không có hai trường
này; `name` của S03 là chữ giữ chỗ, `note` đã có người dùng, và `original_name` không được khoá sau khi chèn. Vòng này thêm
hai cột và một bảng lịch sử chỉ-thêm (migration 142), khoá tên gốc, và thao tác `set-title` qua route riêng `v1/ops/source-groups/title` (chế độ ops-session; route
`source-groups` cũ là mức admin và bộ kiểm bề mặt API không cho một phương thức mang hai mức quyền — Mạnh đồng ý 30/11)
ghi sổ + lịch sử + `ops_audit` cùng giao dịch. Chỉ máy thu. Căn cứ: hàng ON19 `docs/plan/lo-trinh.json`, bản phạm vi
`docs/plan/pham-vi-ops-noi-that-2410.md` (QD1a–QD1c), khuôn lịch sử của thẻ địa chỉ nhóm (108).

Source input: `_acceptance/so-nhom-tieu-de-mo-ta/opportunity.md`.

## Criteria

- AC-1: Given DB ở khuôn trước 142, When chạy migration 142 hai lần, Then `collection_units` có thêm `title`, `description`
  (NULL) và `meta_version` (0) trên mọi dòng cũ, mọi cột cũ và số dòng giữ nguyên; bảng `collection_unit_meta_history` có;
  view `source_groups` trả đúng tập cột như trước; lần hai không lỗi, không đổi gì.
- AC-2: Given một đơn vị có `original_name`, When một câu UPDATE đổi `original_name` sang giá trị khác (kể cả thành NULL), Then DB từ chối nêu tên trigger `collection_units_khoa_ten_goc` và dòng không đổi; câu đổi `name`, `note`,
  `title` vẫn chạy; các ca so-nhom cũ (`so_nhom`, `so_nhom_app`) xanh; tám tệp ghi sổ trên main (danh sách viết trước:
  route `source-groups`, `che-do-thu.ts`, `so-don-vi.ts`, `don-nhom-hai-lan.mjs`, `ha-bung-het-han.mjs`, `khai-so-nhom.mjs`,
  `sync-don-vi.mjs`, `scripts/s06-vung-moi/acceptance.mjs`) không câu nào đặt `original_name` trong UPDATE hay ON CONFLICT, và
  tập tệp ghi sổ trên đỉnh nhánh bằng danh sách ấy cộng thư viện mới của vòng.
- AC-3: Given bảng `collection_unit_meta_history` có dòng, When chạy UPDATE, DELETE hay TRUNCATE trên nó, Then DB từ chối
  nêu tên trigger và số dòng không đổi; CHECK `collection_units_title_chk`, `collection_units_description_chk` từ chối tiêu
  đề rỗng, có khoảng trắng hai đầu, dài quá 120 (mô tả 2000) khi ghi thẳng bằng SQL.
- AC-4: Given phiên có quyền `unit.title_edit` và một đơn vị `meta_version` 0, When gọi `set-title` hai lần (lần 1 đặt
  tiêu đề A + mô tả, lần 2 đổi sang B với `expectedVersion` đúng), Then sổ mang B và `meta_version` 2; `ops_audit` có đúng
  hai dòng action `unit.update_meta` thao tác `set-title` mang đúng `from`/`to`; GET `?history=<mã>` trả hai phiên bản mới
  trước cũ, phiên bản 2 có `before.title` = A (bản trước đọc được); `original_name` không đổi; cùng hai lần ghi trên một đơn vị vùng S06 và một market S02 cho kết quả theo lối Hỏi-2 đã chọn
  (khuyến nghị: 200 như nhóm). (cross-layer)
- AC-5: Given cùng route, When gửi `expectedVersion` cũ, tiêu đề quá 120 ký tự, mô tả quá 2000, `unitCode` không có trong
  sổ, giá trị trùng giá trị đang có, thiếu `expectedVersion`, `expectedVersion` = -1, hay thiếu `unitCode`, Then lần lượt 409
  kèm bản hiện tại · 400 · 400 · 404 · 200 `unchanged: true` · 400 · 400 · 400 — và trong cả tám ca không thêm phiên bản,
  không thêm dòng audit; chuỗi rỗng hay chỉ khoảng trắng thì xoá trường về NULL như một lần sửa.
- AC-6: Given không có phiên, phiên vai dưới mức Hỏi-1, hay bearer máy `OPS_API_TOKEN`, When gọi `set-title`, Then lần lượt
  401 · 403 · 403 và sổ, lịch sử, audit không đổi; bảng quyền `QUYEN_OPS` có khoá `unit.title_edit` `bearer: false` và ca ma
  trận bốn vai (`quyen_bon_vai`) phủ khoá đó.
- AC-7: Given tiêu đề hay mô tả chứa tên thật của một nguồn trong `source_registry` (tầng A), When gọi `set-title`, Then 400,
  câu lỗi chỉ nêu mã S0x, không chứa chữ đã gõ; sổ, lịch sử, audit không đổi; chữ không khớp tên nguồn nào thì ghi được.
- AC-8: Given lần ghi `ops_audit` hỏng giữa giao dịch, When gọi `set-title`, Then trả 500, sổ và lịch sử giữ nguyên bản
  trước (giao dịch cuốn lại); `docSoDonVi` trả `title`, `description`, `meta_version` của mọi đơn vị. (cross-layer)
- AC-9: Given nhánh so với `origin/main`, When soát, Then CLOUD_ALLOW của `pipeline/sync-cloud.mjs` và `push-ops-facts.mjs`
  không nhắc `collection_unit_meta_history` hay hai cột mới; hồ sơ `ap-may-thu.md` có đủ năm thứ (lệnh áp, số chạy thử, sao
  lưu trước, cách lùi, lệnh kiểm sau), mỗi mục có thân thật (số chạy thử có số đếm kèm lệnh sinh ra nó; cách lùi, lệnh kiểm
  sau có khối lệnh), và lệnh áp chỉ chạy migration 142.

## Câu hỏi cho Cổng Phạm vi

- Hỏi-1 — vai tối thiểu được sửa tiêu đề, mô tả. Khuyến nghị: `ops` (khoá mới `unit.title_edit`, như `unit.card_decide` của
  thẻ địa chỉ nhóm). Lối khác: `admin` → AC-6 đổi «vai dưới mức» thành vai `ops` (403), ca ma trận E6b đổi theo.
- Hỏi-2 — đơn vị nào có tiêu đề. Khuyến nghị: mọi đơn vị. Lối khác: chỉ loại `nhom` → AC-4 đổi ca vùng S06, market S02
  thành 400 «chỉ nhóm có tiêu đề», sổ không đổi.

## Coverage

Quét theo preset entity-feature của morphological-scan (làm trong S1, không gọi skill riêng):
- Trục A — trường: tiêu đề | mô tả | tên gốc (chỉ đọc) | phiên bản [thước CE: câu giao ON19 + `bat_khi` của hàng]
- Trục B — đường ghi: migration | route `set-title` | SQL thẳng | view cũ `source_groups` [thước CE: `git grep collection_units` trên main 71ba3d83b]
- Trục C — ca của lần ghi: hợp lệ | trùng | lệch phiên bản | thiếu/sai phiên bản | quá dài | rỗng | thiếu mã | đơn vị không có | loại đơn vị (nhóm/vùng/market) | tên nguồn thật | audit hỏng [thước CE: khuôn thẻ địa chỉ nhóm 108 + `khaiDonVi`]
- Trục D — người gọi: không phiên | viewer | ops | admin | bearer máy [thước CE: `QUYEN_OPS` bốn vai + bearer]
- Trục E — bên đọc: `docSoDonVi` | GET history | view cũ | cloud (không lên) [thước CE: như trục B]
- Cắt ngang: chạy lại hai lần · tầng A · cùng giao dịch.
- [GIẢ ĐỊNH] Trần 120 ký tự tiêu đề, 2000 ký tự mô tả: đủ cho tiêu đề kiểu «khu vực · dự án · loại · giao dịch» và một đoạn ngữ
  cảnh cho agent; ON20 chốt quy ước, đổi trần là một migration nhỏ.

## Đường đo

- Thước: «Sửa tiêu đề hai lần: hai dòng ops_audit, bản trước còn đọc được» · số từ: `SELECT count(*) FROM ops_audit WHERE
  action='unit.update_meta' AND detail->>'thao_tac'='set-title'` và `SELECT count(*) FROM collection_unit_meta_history` · bảo
  đảm bởi: AC-4.
- Thước: «không có quyền: 401/403» · số từ: ca ma trận của AC-6 · bảo đảm bởi: AC-6.
- Thước: «tên gốc của nhóm không bị ghi đè» · số từ: trigger `collection_units_khoa_ten_goc` + ca AC-2, AC-4 · bảo đảm bởi: AC-2, AC-4.
- Hàng nền: miễn số trên màn (màn ở ON20).

## Out of scope

- Màn sửa, nút «Gợi ý», quy ước tiêu đề chuẩn (ON20).
- Bộ áp lệnh `unit.update_meta` từ cloud (TV4/ON20) và đưa tiêu đề, mô tả lên cloud (lời riêng).
- Agent đọc mô tả đặc trưng (QD1c, hàng sau).
- Mục đích nhóm bán/thuê/cả hai (RM2): đã có ở ô `purpose` của thẻ địa chỉ nhóm (108).

## Notes

- Số migration 142 do GS giữ chỗ trong `~/dev/onehub-coord/SO-MIGRATION.md`; tạo tệp ở S2 sau Cổng 1.5.
- Áp DB máy thu đi cùng chữ ký Cổng Bằng chứng theo `ap-may-thu.md`, sau khi PR gộp, từ `main`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-01:
  - Ngoài-1: Mở sửa tiêu đề nhóm trên cloud, hoặc trên máy thu trước khi áp 142, nhận lỗi máy chủ chung chung thay vì câu báo rõ; không mất hay lộ dữ liệu.
  - Ngoài-3: Bộ thử chèn lỗi phía app tính một lỗi là đã bắt khi ca đỏ vì bất kỳ lý do nào, chưa kiểm đúng câu lỗi đã hứa.
  - Ngoài-5: Cùng gốc với Ngoài-3 — bằng chứng chèn lỗi phía app lỏng hơn lời hứa của evals.