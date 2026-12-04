---
schema_version: 1
feature: Thẻ luật S09 chỉ nối đúng tập cặp dự án → nút mang băm đã duyệt; cặp mới ra thẻ phần thêm, không tự nối
slug: the-luat-s09-theo-mau-bam
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-11-29T05:06:45Z
design_doc: docs/superpowers/specs/2026-11-29-the-luat-s09-theo-mau-bam-design.md
---

# Acceptance Contract: the-luat-s09-theo-mau-bam

## Context

DA66 = Ngoài-4 của DA42 (`d-20261126T235942Z-35`, Mạnh «mở hợp đồng mới»): `pipeline/lib/s09-dung.mjs` coi một dòng
`project_link_rules` S09 bất kỳ chưa đảo là bật tự nối cho MỌI dự án S09 trùng tên đúng một nút, kể cả dự án về sau và cặp ngoài mẫu
Mạnh đã xem. DB máy thu 29/11 (chỉ đọc): 0 luật S09, 2 thẻ luật pending (13 cặp, 14 cặp; 13 chung), 14 dự án `cho-the-luat` — lỗ
tiềm ẩn, nổ ở luật S09 đầu tiên cộng một lượt nạp S09 sau. 13 thẻ luật S09 ở hàng `entity_match` đang khoan duyệt tới khi DA66 gộp.

## Criteria

- AC-1: Given tập cặp đã duyệt P (hợp `evidence.cap` của thẻ luật S09 có `mau_bam` bằng một luật S09 chưa đảo), When xếp một dự án
  S09 trùng tên đúng một nút, Then cặp ∈ P → `noi`, căn cứ `the-luat`, `rule_id` của luật phủ cặp; dự án mới hay cùng dự án mà nút
  khác (∉ P) → `chua_noi · cho-the-luat`; không luật → như mã hiện tại; các đường đã nối tay, nút ứng viên, thẻ từng cặp giữ nguyên.
- AC-2: Given luật phủ P và lượt có cặp trùng-tên-một-nút ngoài P, When dựng, Then đúng một thẻ luật mới, `mau_bam` = sha256 của chỉ
  các cặp ngoài P (khuôn băm cũ), `so_ma` = số cặp ấy; chạy lại không sinh thẻ thứ hai; không cặp ngoài P → không thẻ mới; thẻ có
  `cap` không băm ra đúng `mau_bam` → luật ấy không phủ cặp nào, lượt in cảnh báo.
- AC-3: Given lệnh `pipeline/noi-du-an-s09-luat.mjs`, When `--the` rồi `--ap --bam <hex> --nguoi <tên>`, Then `--the` chỉ đọc, dòng
  cuối `băm: <hex>`; băm khớp → một dòng luật (`S09`, `S09-the-luat-du-an`, `mau_bam`, `so_ma`), mọi cặp của thẻ thành `noi` mang
  `rule_id`, thẻ review `approved` ghi người; áp lại cùng băm → `khongDoi`, 0 ghi; băm lệch hay sai khuôn → ném lỗi có tên, 0 ghi;
  `--dao <rule_id>` → luật đảo, dòng nối của luật về `chua_noi · dao-luat` và giữ nguyên `asset_node_id` từng cặp, thẻ của luật về
  `pending` kèm ghi chú «luật #<id> đã đảo»; sau đảo, dựng lại không sinh thẻ trùng băm, `--ap` cùng băm tạo luật MỚI (không
  `khongDoi` — `khongDoi` chỉ khi một luật chưa đảo mang băm ấy).
- AC-4: Given thẻ luật S09 `pending` khác băm với thẻ vừa ghi, When bộ dựng ghi thẻ mới, Then thẻ cũ thành `deferred` kèm
  `decision_note` trỏ `item_id` thẻ mới; thẻ `approved`, `rejected` không đổi; `--ap` với băm thẻ cũ → `bam-lech`, 0 ghi.
- AC-5: Given DB máy thu (giao dịch READ ONLY), When dựng thẻ bằng hàm của lệnh luật, Then in dòng đếm (luật S09 · cặp trùng tên ·
  cặp phủ · cặp thẻ mới · thẻ pending) khớp đếm độc lập (29/11: 0 · 14 · 0 · 14 · 2); cấy luật trong bộ nhớ phủ 13 cặp của thẻ
  `ee3f5ac8…` → 13 phủ, thẻ phần thêm 1 cặp; đối chứng đỏ: luật kiểu boolean (mã trước DA66) nối cả 14; không in tên, mã dự án.
- AC-6: Given bản chép DB máy thu (DB của riêng lượt; DB `oneinvest` bị từ chối), When `--ap` thẻ hiện tại, cấy một dự án S09 mới
  trùng tên một nút rồi dựng và áp lần hai, Then dự án cấy `chua_noi · cho-the-luat` và có thẻ phần thêm đúng 1 cặp; số dòng `noi ·
  the-luat` = số cặp của thẻ đã áp; áp lần hai `khongDoi`; `--dao` đưa đúng các dòng ấy về `chua_noi`.

## Câu hỏi cho Cổng Phạm vi (nháp theo khuyến nghị)

| Hỏi | Khuyến nghị (đang viết vào AC) | Lối khác → AC đổi |
|---|---|---|
| Hỏi-1 (sổ d-4): dự án trùng tên về SAU khi đã áp luật | Thẻ phần thêm chỉ mang cặp mới | Thẻ toàn tập: AC-1 «cặp ∈ P» thành «tập hiện tại có băm = luật», AC-2 thẻ mang mọi cặp, E1, E2, E6 đổi ca · Thẻ từng cặp: bỏ AC-2, cặp mới đi đường thẻ cặp, E2 đổi |
| Hỏi-2 (sổ d-5): thẻ luật cũ còn chờ mà khác băm | Chuyển `deferred`, ghi chú trỏ thẻ mới | Giữ `pending`: bỏ AC-4 trừ vế `--ap` băm cũ → `bam-lech`; E4 thu còn vế ấy |
| Hỏi-3 (sổ d-9): đường biến thẻ thành luật | Lệnh CLI `--ap --bam --nguoi` theo khuôn S08/S16 | Nút duyệt trên `/ops/review`: thêm mặt `ui`, AC duyệt-thẻ-ghi-luật qua route Ops, eval ui-check + backend-effect, thêm tệp `app/`; hàng lớn gấp đôi |

## Coverage

Không gian: (luật S09: không · một · hai luật · đã đảo) × (cặp: trong P · dự án mới · cùng dự án nút khác) × (thẻ: không · một
pending · pending cũ khác băm · approved/rejected · `cap` bị sửa) × (lệnh: --the · --ap khớp · --ap lệch · --ap lần hai · --dao).

- Luật × cặp → AC-1 (ma trận viết trước, mỗi ô một ca); hai luật = hợp tập phủ → AC-1
- Thẻ phần thêm, chạy lại, `cap` sửa tay → AC-2
- Lệnh áp bốn nhánh → AC-3; thẻ cũ khác băm → AC-4
- Dữ liệu thật chỉ đọc → AC-5; áp trên bản chép, dự án cấy, đảo → AC-6
- Later: nút áp thẻ luật S09 trên `/ops/review` (UI) — Out of scope

## Đường đo

Hàng nền dữ liệu — số màn kỳ vọng «không đổi» khi gộp: ô «còn thẻ» của S09 ở `/ops/registry` giữ 14 dự án `cho-the-luat`, 0 dòng
`noi · the-luat` (chưa có luật S09). Đổi chỉ khi Mạnh áp thẻ (lời riêng kèm băm): `noi · the-luat` lên đúng `so_ma` của thẻ áp, và
dự án S09 mới về sau không vào số ấy mà sang thẻ phần thêm. Lệnh đo: E5 (DB máy thu, READ ONLY), E6 (bản chép).

## Out of scope

- Áp thẻ luật S09 thật lên DB máy thu: lời riêng của Mạnh kèm băm, đi cùng hồ sơ nạp hai bản S09 v15 (hồ sơ riêng).
- Nút áp hay duyệt thẻ luật S09 trên `/ops/review`: ngoài phạm vi, vì hàng là CLI theo khuôn S08; UI là việc sau.
- Luật của nguồn khác (S06, S08, S16) và đường thẻ từng cặp S09: không đổi, vì lỗ chỉ ở bộ đọc luật S09.
- Migration: không cần, `project_link_rules.mau_bam` đã có từ migration 100.

## Notes

- Cổng Phạm vi còn ba Hỏi-n (mục trên) → dừng chờ Mạnh, không đi làn V; trả xong ba câu thì hồ sơ máy-đi-trước như T2 thường.
- Đường nền S1 chưa chạy: chân suite cần chép DB lượt, trên máy thu phải giữ khoá s4; xin GS trước S4.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29:
  - Ngoài-1: sau khi đảo luật S09, lượt dựng đêm kế tiếp xoá dấu nút cũ và rule_id trên dòng nối; dấu truy chỉ còn ở dòng luật đã đảo và evidence.cap của thẻ.
  - Ngoài-6: ô đo «M = C − F» của bàn đo dữ liệu thật là hằng đẳng thức trên cùng một mảng nên không bao giờ đỏ; số thẻ mới lệch chỉ được các phép đo khác bắt.
  - Ngoài-7: ma trận AC-1 chưa có đầu vào riêng cho ca «hai luật hợp tập» và «luật đã đảo»; hợp hai luật cùng phủ chưa được kiểm.
  - Ngoài-8: E3 chỉ đọc giá trị hàm trả về, chưa chạy lệnh thật để kiểm dòng «băm: <64 hex>» in ở cuối; lệnh áp vẫn từ chối băm lệch.
