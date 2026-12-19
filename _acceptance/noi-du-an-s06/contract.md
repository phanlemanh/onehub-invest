---
schema_version: 1
feature: Mọi mã dự án S06 có từ 10 tin căn hộ đang rao có trạng thái người duyệt — nối vào một nút dự án có xã cùng tỉnh qua thẻ luật hay tờ quyết có băm, hoặc bị người từ chối có lý do — và một lệnh soát chỉ đọc chứng 0 cặp lệch tỉnh, 0 nút đúc thiếu xã
slug: noi-du-an-s06
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, db]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-18
design_doc: _acceptance/noi-du-an-s06/design.md
---

# Acceptance Contract: noi-du-an-s06

## Context

Hàng DA7 (nhóm `l11-mat-bang-s06`, Cổng Đáng `build` 09/11). DA32 đã nối 341 mã bằng thẻ luật; hôm nay 501 mã vượt ngưỡng, 152 mã
chưa có trạng thái, 23 mã máy không nối được (17 không tên, 6 không xã). Số đo và bảng phủ ca: `design.md` §1, §4.
Căn cứ: ROADMAP §3 mục 39 (máy đề xuất, người duyệt, cặp cùng căn cứ duyệt loạt bằng thẻ luật), mục 44 Hỏi-1, mục 71 (L1–L12).

## Criteria

- AC-1: Given ma trận mã cấy (không tên mà chữ tin chứa tên một nút cùng tỉnh; chứa tên nút khác tỉnh; chứa tên hai nút cùng tỉnh;
  chứa bí danh ngắn hơn 8 ký tự; chứa bí danh đúng 8 ký tự; không xã mà tên mã trùng tên một nút; không khớp gì; khớp năm nút cùng
  tỉnh), When gọi hàm đề xuất thuần, Then lần lượt: một đề xuất kèm số tin khớp; không đề xuất; hai đề xuất xếp theo số tin khớp giảm
  dần; không đề xuất; một đề xuất; một đề xuất mang cờ «chưa biết tỉnh»; không đề xuất; đúng ba đề xuất.
- AC-2: Given DB thử mà dòng `project_links` sinh bằng lệnh ghi thật — `--the`/`--ap` của DA32 cho đủ ngả máy (nối có sẵn, đúc,
  `khong-ten`, `khong-xa`, `lech-tinh`, `nhieu-ung-vien`, `dao-luat`) và `--ap-quyet` cho một mã đã có quyết người, không INSERT tay —
  When chạy `noi-du-an-s06.mjs --to-quyet <tệp>`, Then tờ có đúng các mã `chua_noi` do máy (không mã đã nối, không mã đã người quyết),
  mỗi dòng có tên, tỉnh, xã, số tin, lý do máy, đề xuất, ô `quyet` trống; dòng cuối stdout «băm tờ trống: <hex>»; số dòng của
  `project_links`, `project_link_rules`, `registry_aliases`, `asset_nodes` không đổi. When chạy `--kiem-quyet <tệp đã điền>`, Then in
  kết quả rào từng dòng và «băm tờ đã điền: <hex>», không ghi gì; đổi một ô `quyet` thì băm tờ đã điền đổi. (cross-layer)
- AC-3: Given tờ của AC-2 điền `noi:<id>`, `duc:<tên>`, `duc:<tên>@<id xã>` (mã không xã), `tu-choi:<lý do>` và một dòng để trống,
  When chạy `--ap-quyet <tệp> --bam <băm tờ đã điền> --nguoi <tên>`, Then thêm đúng một dòng `project_link_rules` (`can_cu = 'S06-nguoi-duyet'`,
  người, băm, `so_ma` = số dòng đã điền); dòng `noi` có `project_links.status = 'noi'` trỏ nút ấy và bí danh `du_an/<mã>` còn hiệu
  lực trỏ `node:<id>`; dòng `duc` có nút `project` mới `mot_loi_khai` với `area_ids[1]` là xã nhiều tin nhất (hay xã người ghi) và
  `meta.rule_id` trỏ luật của tờ; dòng `tu-choi` có `status = 'chua_noi'`, `ly_do = 'nguoi:<lý do>'`, không bí danh còn hiệu lực;
  dòng để trống giữ nguyên dòng máy; áp lại cùng tờ (băm trùng luật tờ chưa đảo) thoát 0, in «đã áp, không đổi», 0 dòng đổi.
  (cross-layer)
- AC-4: Given tờ hợp lệ của AC-3 rồi cấy từng lỗi một vào một dòng (nối nút khác tỉnh với tin của mã; nút không phải `project`; nút
  có `area_ids[1]` cấp tỉnh; nút không tồn tại; `tu-choi:` rỗng; `quyet` sai khuôn; xã ghi không phải cấp xã; băm khai khác; `noi:<id>`
  cho mã không biết tỉnh mà không ghi xã; tờ cũ — sau khi dựng tờ một mã trên tờ đã thành `noi` hay đổi lý do máy), When áp, Then lệnh
  thoát khác 0, thông điệp nêu số dòng và tên rào, số dòng của bốn bảng không đổi. Đối chứng: `noi:<id>@<id xã>` cùng tỉnh với nút
  cho mã không biết tỉnh thì áp được. (cross-layer)
- AC-5: Given DB sau AC-3, When dựng thẻ luật lại và áp thẻ ấy, Then mọi mã có quyết người ra kết cục «giữ quyết người» trên thẻ, áp
  thẻ không đổi dòng `project_links` hay bí danh của chúng; When đảo luật của tờ bằng `--dao <rule_id>`, Then mã nối bởi tờ về
  `chua_noi/dao-luat`, bí danh nghỉ, và thẻ dựng sau đó xếp lại các mã ấy theo luật máy. Thẻ dựng trên DB không có tờ ra cùng băm
  với mã DA32 trước vòng. (cross-layer)
- AC-6: Given DB thử, When chạy `pipeline/scripts/soat-noi-s06.mjs`, Then in số mã ≥10 tin, số có trạng thái, `noi` theo hạng nút,
  `chua_noi` theo lý do máy và lý do người, số mã chưa người quyết, số cặp `noi` không kiểm được tỉnh; thoát 0 trên DB lành; thoát 1
  nêu mã-cấy và tên bất biến khi cấy (a) một mã ≥10 tin không dòng, (b) một cặp `noi` lệch tỉnh, (c) một nút đúc từ S06 không có
  `area_ids`, (d) một cặp `noi` cho mã không biết tỉnh mà không có xã người ghi; một nút xác minh có `area_ids[1]` cấp tỉnh chỉ in dòng
  cảnh báo kèm số mã, không đỏ (Hỏi-4). Cờ `--doi-nguoi-quyet` thêm đỏ khi còn mã chưa người quyết. (cross-layer)
- AC-7: Given bản chép DB máy thu, When dựng thẻ lượt hai, áp, dựng tờ quyết, điền tờ theo đề xuất đầu tiên khi có và không mang cờ
  «chưa biết tỉnh», `tu-choi:thu` khi không, áp tờ, rồi soát với `--doi-nguoi-quyet`, Then: tập mã trên tờ bằng tập mã ≥10 tin
  `chua_noi` do máy sau lượt thẻ, đếm độc lập bằng SQL trong `probes/` (thiết kế dự kiến 23); soát thoát 0; số mã có trạng thái = số
  mã ≥10 tin của probe; số mã chưa người quyết = 0; 0 cặp lệch tỉnh; 0 cặp không kiểm được tỉnh; mọi nút đúc trong lượt có
  `area_ids[1]` cấp xã; mọi mã đã `noi` trước lượt (341 đo 18/12) vẫn `noi` vào cùng nút; in số mã theo ngả, số đề xuất, thời gian
  từng bước. (cross-layer)
- AC-8: Given diff của nhánh so với `origin/main`, When quét, Then mã mới chỉ ghi `project_links`, `project_link_rules`,
  `registry_aliases`, `asset_nodes`; không đổi `db/migrations/`, `app/`, `pipeline/sync-cloud.mjs`, view `s06_offer_project`. Chiều
  đỏ: cây tạm thêm một câu ghi `sale_offer_records` thì phép quét nêu đúng tệp và bảng.
- AC-9: Given DB máy thu sau gộp, sau lời Mạnh áp thẻ lượt hai và tờ quyết đã người điền, When chạy lệnh soát với
  `--doi-nguoi-quyet`, Then mọi mã ≥10 tin có trạng thái, không còn mã chưa người quyết, 0 cặp lệch tỉnh, 0 cặp không kiểm được tỉnh,
  mọi nút mới có xã. Ô này đo sau gộp theo `ap.md`, ngoài lượt chấm.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1: 23 mã máy không nối được do người quyết trên tờ quyết có băm ở máy thu (máy điền đề xuất; Mạnh hoặc giám sát điền và gõ
  lời áp kèm băm); thẻ từng cặp trên `/ops/review` để DA60. Khuyến nghị: đồng ý. Lối khác: DA7 chờ hay gộp DA60 — thêm màn và
  migration, hàng thành T3, chậm khoảng hai ngày.
- Hỏi-2: Người từ chối ghi `chua_noi` + lý do `nguoi:…` + luật của tờ, không thêm trạng thái `tu_choi`. Khuyến nghị: đồng ý. Lối
  khác: migration thêm `tu_choi` và cột người duyệt — T3, chạm vùng DA60.
- Hỏi-3 (khó đảo): Phạm vi là mọi mã có từ 10 tin lúc dựng thẻ (501 mã đo 18/12), ngưỡng N/N thay «282/282» của ô Cổng Đáng; lượt thẻ
  hai nối 137 mã mới (136 nút ứng viên đúc), các cặp và nút này lên cloud và Invest theo đường có sẵn khi áp. Khuyến nghị: duyệt phạm
  vi; áp thẻ lượt hai là lời riêng của Mạnh kèm băm, sau gộp. Lối khác: giữ đúng 282 mã của 08/11 — mã mới chờ hàng khác.
- Hỏi-4: 2 mã (527 tin) đang nối vào một nút xác minh nhập tay có xã đầu ở cấp tỉnh: giữ như ngoại lệ có tên, soát chỉ cảnh báo, ghi
  Known limits. Khuyến nghị: giữ. Lối khác: đưa lên tờ và đổi soát thành đỏ — cần bổ sung xã cho nút xác minh trước, ngoài phạm vi.

## Coverage

| Trục | Giá trị | AC |
|---|---|---|
| Ngả máy | nối có sẵn · đúc · không tên · không xã · lệch tỉnh · nhiều ứng viên · đảo luật | AC-2, AC-7 |
| Đề xuất | cùng tỉnh · khác tỉnh · hai nút · bí danh ngắn · không xã · không khớp | AC-1 |
| Quyết người | nối · đúc · đúc kèm xã · từ chối · để trống | AC-3 |
| Rào | lệch tỉnh · không phải dự án · không xã · không tồn tại · lý do rỗng · khuôn sai · xã sai cấp · băm lệch · mã không tỉnh · tờ cũ | AC-4 |
| Vòng đời | thẻ sau tờ · đảo tờ · thẻ không có tờ giữ băm cũ | AC-5 |
| Bất biến | thiếu trạng thái · lệch tỉnh · nút đúc thiếu xã · cặp không kiểm được tỉnh · chưa người quyết · nút xác minh cấp tỉnh | AC-6, AC-7 |
| Nơi chạy | DB thử · bản chép máy thu · máy thu sau gộp | AC-1–6, AC-7, AC-9 |
| Ranh giới | bốn bảng ghi · không migration, app, sync-cloud, view | AC-8 |

## Đường đo

| Ngưỡng (`opportunity.md`) | Đo bằng |
|---|---|
| 282/282 mã có trạng thái — thành N/N theo Hỏi-3 | AC-7 (bản chép), AC-9 (máy thu sau áp) |
| 0 cặp nối lệch tỉnh | AC-4 (rào), AC-6 (soát), AC-7, AC-9 |
| Mọi nút mới có ít nhất một `area_ids` | AC-3, AC-6, AC-7, AC-9 |

## Out of scope

- OOS-1: Thẻ từng cặp trên `/ops/review`, trạng thái `tu_choi`, migration — DA60.
- OOS-2: Mã dưới 10 tin (1.007 mã) và lời khai từ tin S03 — DA18.
- OOS-3: Gộp nút đúc trùng tên lồng hay hậu tố loại hình — DA62.
- OOS-4: Tự áp luật cho mã mới vượt ngưỡng sau lượt này — mỗi lượt thẻ vẫn cần Mạnh xem mẫu (dòng sổ descope).
- OOS-5: Nâng hạng nút ứng viên lên xác minh.

## Notes

- Phụ thuộc: DA32 đã gộp và đã áp. DS2 không chặn DA7 và ngược lại.
- Khoá executor `da7_*` thêm vào `_acceptance/config.yaml` ở S3; mọi ca chạm DB dùng `db/db-thu.sh`.
- Hồ sơ áp `ap.md` (năm phần) viết ở S3; số chạy thử lấy từ AC-7.
- Áp lên máy thu kéo theo ghi lên cloud (136 nút đúc mới đi theo đường danh bạ): cần lời riêng của Mạnh cho phần cloud, tách khỏi chữ ký Cổng Bằng chứng; `ap.md` và thẻ Cổng Bằng chứng nêu riêng lời này (giám sát phán 18/12).
- Known limits dự kiến: 2 mã nối nút xác minh cấp tỉnh (Hỏi-4).
- Đường nền chưa chạy lúc trình Cổng Phạm vi (Mac mini không giữ s4; giám sát đã xếp trên M5 sau đường nền NG2).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-18:
  - Ngoài-1: Eval E10 mang nhãn tiêu chí ranh giới ghi bảng nhưng chỉ đo hồi quy bộ test dữ liệu thật; nhãn không đổi điều tiêu chí ấy đo.
  - Ngoài-3: Một lượt chạy thử đỏ vì thiếu môi trường trên máy thu chỉ có trong tệp bằng chứng, không có dòng riêng ở nhật ký chạy.
  - Ngoài-4: Nhật ký chạy và sổ chỉ ghi lượt E7 thoát 0; lượt bọc thoát 1 vì cùng lỗi môi trường chỉ đọc được trong tệp bằng chứng.
  - Ngoài-5: Bài thử «dựng và kiểm tờ không ghi gì» đếm số dòng, nên chưa bắt được trường hợp lệnh sửa dòng cũ mà không thêm dòng.
  - Ngoài-6: Phép đo cuối không ép tập nút đúc và mã đã nối phải khác rỗng, nên về sau có thể báo đạt khi không có gì để kiểm.
