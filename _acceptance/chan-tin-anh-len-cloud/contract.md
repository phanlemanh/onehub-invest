---
schema_version: 1
feature: "Tin S03 đọc từ bài chỉ có ảnh ở lại máy thu trọn vẹn: dòng con ở hai bảng còn thiếu lọc và ảnh công khai của nó không lên cloud"
slug: chan-tin-anh-len-cloud
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-21-chan-tin-anh-len-cloud-design.md
lo_trinh_ma: HT69
approved_by: Mạnh
approved_at: 2026-12-22
---

# Acceptance Contract: chan-tin-anh-len-cloud

## Context

Mạnh chốt 19/11 (ADR-0018 mục 6): tin S03 đọc từ bài chỉ có ảnh («tin ảnh») ở lại máy thu. Hai bảng con thêm sau lời ấy không có mục
lọc trong `IMAGE_ONLY_ROWS`: `media_public` (199 dòng tin ảnh trên 7.823, đo ở bản chép máy thu 20/12) và `offer_area_band` (0 dòng hôm
nay). Test canh đỏ đúng mà không nằm trong CI. Bộ dựng ảnh công khai cũng không bỏ qua tin ảnh: 145 tin ảnh
chưa xét ảnh nào sẽ vào lượt dựng kế. Vòng này không chạy lệnh nào chạm cloud; việc dọn cloud chờ hai câu hỏi ở Cổng Phạm vi.

Source input: lời giao HT69 của giám sát đợt `msd-nam-vong`, 21/12.

## Criteria

- AC-1: Given DB có view `s03_image_offer_ids`, When dựng câu đọc đồng bộ của `offer_area_band` và `media_public`, Then câu của mỗi bảng
  vừa giữ lọc «cha còn sống» vừa loại tin ảnh theo đúng cột mang mã tin (`offer_id`; `resource_record_key`); và Given DB chưa áp
  migration 119, Then hai câu đọc y như trước vòng.
- AC-2: Given danh sách bảng đồng bộ và khai báo bảng con trong mã, When chạy bộ test mà CI chạy (không cần DB), Then mọi bảng con của
  `sale_offers` có mục lọc tin ảnh so đúng cột con đã khai, hoặc nằm trong danh sách ngoại lệ có tên và lý do (rỗng khi Hỏi-1 là «loại»);
  bỏ mục của từng bảng con một, để mục rỗng, so sai cột, hay thêm một bảng con mới không mục lọc thì phép soát đỏ và nêu đúng tên bảng;
  test canh cũ `VT1-AC-4/chot-tin-anh` chuyển từ đỏ sang xanh mà không bị sửa.
- AC-3: (cross-layer) Given DB của lượt có một tin ảnh và một tin S03 thường, mỗi tin có dòng ở `media_public` và `offer_area_band`, và
  cloud giả (một Postgres thật của lượt) đã có sẵn cả bốn dòng ấy, When lượt đồng bộ chạy trọn, Then trên cloud giả dòng của tin ảnh
  biến mất còn dòng của tin thường nguyên giá trị, ở cả kiểu tráo trọn lẫn kiểu tăng dần; khi tin ảnh nhận thêm một bài chữ thì lượt sau
  đưa dòng của nó trở lại; bản sao mã bỏ hai mục lọc thì đỏ, nêu tên bảng.
- AC-4: Given lược đồ dựng từ mọi migration, When quét mọi bảng đồng bộ tìm cột mang mã tin — theo tên cột (`offer_id`,
  `resource_record_key`) hoặc theo khoá ngoại tới bảng tin, dù cột tên gì — Then tập bảng tìm được bằng đúng tập viết trước
  (`sale_offers` và năm bảng con đã khai); cấy một bảng có cột `offer_id`, hay một bảng có cột tên khác trỏ khoá ngoại tới bảng tin, mà
  không khai thì đỏ, nêu tên bảng; phép quét nằm trong `npm test` mà CI gọi và CHẠY THẬT ở đó: job `pipeline` của CI có một DB thử
  dựng từ mọi migration cho phép quét; trên CI mà thiếu DB ấy thì ba ca quét đỏ, nêu tên biến thiếu, không tự bỏ qua (ở máy, chạy
  tay một tệp không có DB thì vẫn được bỏ qua có tên).
- AC-5: (cross-layer) Given một tin ảnh và một tin S03 thường đều có ảnh đọc được và chưa có ảnh công khai, When chạy lượt dựng ảnh, Then
  tin ảnh không sinh dòng `media_public`, dòng sổ kiểm ảnh, tệp hay lời gọi model nào và được đếm riêng; tin thường có đúng một dòng và
  một tệp; bản sao bỏ điều kiện thì đỏ, nêu mã tin thử.
- AC-6: Given DB có sổ `s03_image_post_reads` mà thiếu view, When chạy lượt dựng ảnh, Then lượt dừng với thông điệp nêu tên view, trước mọi
  lời gọi model, tệp và dòng ghi; Given DB chưa có cả hai (chưa áp 119), Then lượt chạy như cũ. Bộ dựng dùng chính hàm và mệnh đề của
  lượt đồng bộ: chuỗi tên view không xuất hiện lần hai trong mã bộ dựng, và đổi mệnh đề ở bản sao mô-đun đồng bộ thì bộ dựng đổi theo.
- AC-7: Given tập tin có cả tin ảnh và tin thường, When chạy thước «tin có ảnh công khai» và lô mẫu của bộ dựng ảnh, Then tin ảnh không nằm
  trong mẫu số, mẫu thử và được in riêng; tập không có tin ảnh thì mọi số như trước vòng.
- AC-8: Given bản chép DB máy thu, When đo số dòng gửi của hai bảng trước và sau vòng bằng câu đọc thật của lượt đồng bộ, Then sau vòng 0
  dòng tin ảnh ở cả hai bảng; số dòng bị bớt bằng đúng số dòng tin ảnh đếm độc lập (20/12: `media_public` 7.823 → 7.624,
  `offer_area_band` 581 → 581); không dòng nào của tin thường mất. Lệnh đo chỉ đọc, chỉ in số đếm, và chạy lại trên DB máy thu thật ngay
  trước khi gộp.
- AC-9: (cross-layer) (chỉ khi Hỏi-2 trả lời «xoá») Given tệp chỉ của tin ảnh, tệp dùng chung với tin thường và tệp của tin thường, When
  chạy lệnh dọn với thùng giả, Then lệnh ghi tệp sao lưu (khoá, băm) trước lần xoá đầu; xoá đúng nhóm tệp thứ nhất, hai nhóm kia còn
  nguyên; ở DB: 0 dòng `media_public` của tin ảnh kể cả nhóm dùng chung, dòng của tin thường không đổi, 0 `public_media_key` trỏ dòng đã
  xoá; thiếu cờ lời Mạnh, không ghi được sao lưu, hay đồng bộ chưa loại dòng thì không xoá gì; một lần xoá lỗi thì chạy lại từ tệp sao
  lưu xoá nốt; sau dọn, tin thường mới có đúng ảnh ấy được đẩy tệp mới.
- AC-10: (nâng từ Ngoài-1, Ngoài-2 ở Cổng Bằng chứng vòng 1) Given lệnh dọn có đủ ba cửa, When đích là thùng thật (`--dich supabase`)
  mà DB đang nối không phải DB máy thu `oneinvest`, Then lệnh dừng trước mọi thay đổi (chỉ một câu hỏi tên DB, 0 lời xoá, 0 dòng
  đổi), thông điệp nêu tên DB; và When thùng trả 404 hay 400 mà thân không phải lỗi «không thấy tệp» của Storage (thân không đọc
  được, không phải JSON, JSON khác khuôn, hay «Bucket not found»), Then lời xoá ném, tệp tính vào «xoá lỗi» và lượt — kể cả lượt
  `--tiep` — thoát khác 0; chỉ thân JSON mang `error: not_found` hay mã `NoSuchKey` (thông điệp «Object not found») mới là «tệp
  không có». Đích thư mục trên DB máy thu vẫn bị từ chối như trước.

## Coverage

Quét tay theo bốn trục rời (sổ: «bỏ coverage-scan»), số đếm từ bản chép máy thu 20/12:

- **Bảng lên cloud có mã tin** (đủ sáu, đếm từ lược đồ theo tên cột và khoá ngoại): `sale_offers`, `property_offers`, `offer_price_rank`, `offer_registry_link` — đã lọc
  từ GT9, VT1, giữ bằng AC-2 · `offer_area_band` 0/581, `media_public` 199/7.823 — AC-1, AC-3, AC-8 · bảng tương lai — AC-2, AC-4.
  Bảng gián tiếp `sellers` (26 người), `properties` (0 nhà): lọc từ GT9, không đổi.
- **Trạng thái tin**: tin ảnh (1.016) — loại · tin thường — giữ (AC-3, AC-5) · tin ảnh nhận thêm bài chữ — lên lại (AC-3) · tin nghỉ — lọc cha
  sống, không đổi (0 dòng `media_public` của tin nghỉ).
- **Trạng thái DB**: có sổ và view (AC-1, AC-3, AC-5) · có sổ thiếu view → dừng (AC-6; đồng bộ: GT9 đã có) · chưa áp 119 → như cũ (AC-1, AC-6).
- **Tệp trên thùng**: chỉ của tin ảnh 193 · dùng chung 6 · của tin thường — AC-9.
- **Đích và trả lời của thùng (AC-10)**: DB máy thu × thùng thật — chạy · DB khác × thùng thật — dừng · DB máy thu × thư mục — dừng ·
  DB khác × thư mục — chạy (test); trả lời xoá: 2xx — xoá · 404/400 thân «not_found» — không có · 404/400 thân khác, không JSON,
  «Bucket not found» — ném · 403, 5xx — ném.
- **Ai đọc phía sau**: `media_public` chỉ data-api; `offer_area_band`, `offer_registry_link` chỉ cổng Invest; mọi nơi đều hỏi theo mã tin đang có trên cloud nên bớt
  dòng tin ảnh không đổi kết quả nào của chúng — đọc từ mã, không thử trên cloud.

## Out of scope

- Mọi lệnh chạm cloud trong lúc làm và chấm: đọc, đếm, xoá dòng, xoá tệp. Lượt đếm chỉ đọc sau khi gộp xin luôn ở Hỏi-1.
- Cho tin ảnh lên cloud hay cổng Invest (cần sửa ADR-0018).
- Đưa trọn `sync-cloud-gan-tin.test.mjs` vào CI: vòng này chỉ đưa phép soát tin ảnh; phần còn lại báo giám sát.
- Số tổng hợp có tính tin ảnh (`registry_building_listing_counts`, giá): ADR-0018 mục 6 cho phép.
- Nội dung bài và thẻ duyệt ở `/ops/**` cloud: đường riêng, đã duyệt 26/10.

## Notes

- Bảng phủ ca và chỗ đo được, suy ra: design doc mục 1–2.
- Hai câu hỏi ở Cổng Phạm vi: Hỏi-1 loại dòng ảnh của tin ảnh khỏi cloud ở lượt đồng bộ kế, kèm một lượt đếm chỉ đọc sau đó · Hỏi-2 xoá
  tệp chỉ của tin ảnh trên thùng công khai. Hồ sơ theo câu trả lời:

  | Hỏi-1 | Hỏi-2 | Hồ sơ |
  |---|---|---|
  | loại | xoá | đủ AC-1…AC-9 (bản đang viết) |
  | loại | giữ | rút AC-9, E9 |
  | giữ | giữ | rút AC-9, E9; AC-1, AC-3, AC-8 bỏ vế `media_public`; AC-2 khai `media_public` là ngoại lệ có lý do, test canh cũ nhận cùng ngoại lệ; ADR-0018 mục 6 ghi ngoại lệ |
  | giữ | xoá | không chọn được: xoá tệp mà cloud còn dòng thì dòng trỏ vào tệp đã mất |
- Chữ ký Cổng Bằng chứng không phủ lệnh dọn thùng: lệnh ấy chạm cloud, cần lời riêng khi tới bước.
- Gộp sau NG5; đo lại AC-8 trên DB máy thu thật dưới khoá `s4` trước khi gộp.
- Vòng 2 (Mạnh trả lại ở Cổng Bằng chứng 21/12, «Trả lại sửa»): sửa AC-4 cho phép quét chạy thật trên CI; nâng Ngoài-1, Ngoài-2 thành
  AC-10; Ngoài-3 vào giới hạn đã biết.
- HT69 mang hộ ba dòng bảng vùng của BT5 và GT6 (`LOI_PIPELINE` trong `scripts/suite-neu-doi.mjs`), không đổi hành vi sản phẩm: giám sát
  phán 22/12, sau khi Mạnh duyệt phạm vi; không thêm hay sửa tiêu chí nào.
- Known limits (Ngoài-3 vòng 1): test cửa (c) của lệnh dọn ghi sổ băm đồng bộ bằng tay đúng khuôn bên đọc, không đi qua bộ ghi sổ thật của lượt đồng bộ
  (`pipeline/tests/tin-anh-len-cloud.itest.mjs`, hàm `ghiSoBam`): sổ băm đổi khuôn sau này thì cửa (c) có thể mù mà test không báo.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-22:
  - Ngoài-1: Sau khi dọn ảnh công khai, lệnh không tự ghi việc xoá theo lời cho phép nào; lúc chạy thật phải ghi tay lời ấy vào hồ sơ áp.
  - Ngoài-2: Ai gỡ phần dựng DB thử của CI thì lượt chấm trên máy có thể báo bỏ qua thay vì đỏ; CI trên GitHub vẫn bắt.
  - Ngoài-3: Sổ giới hạn từng ghi hai lỗi đã sửa như còn sống; đã đóng hai hàng ấy lúc đóng gói vòng 3.
  - Ngoài-4: Chạy tiếp lệnh dọn với tên thùng đặt sai nhưng có thật thì lệnh báo xong dù chưa xoá tệp nào; lúc chạy thật phải đối chiếu số tệp đã xoá.
  - Ngoài-5: Cùng việc với Ngoài-3: hai hàng đã sửa còn ghi là sống; đã đóng lúc đóng gói vòng 3.
  - Ngoài-6: Sổ băm đổi khuôn sau này thì chốt chặn của lệnh dọn có thể mất tác dụng mà bài kiểm không báo (cùng giới hạn với Ngoài-3 vòng 1).
