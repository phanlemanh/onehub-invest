---
schema_version: 1
feature: Nhà đầu tư mở thẻ tin và Trang tin trên Invest và thấy tên dự án của tin, nhãn «Toà · theo tin đăng» thay cho «Block», và tỉnh/thành trên thẻ
slug: ten-du-an-tren-tin
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: machine-cleared
approved_by: Mạnh
approved_at: 2026-12-01
design_doc: docs/superpowers/specs/2026-12-01-ten-du-an-tren-tin-design.md
---

# Acceptance Contract: ten-du-an-tren-tin

## Context

Hàng VT0 (`docs/plan/lo-trinh.json`), mốc MS5a, lượt cắt audit 30/11 (L1, L3). Tên dự án trên thẻ và Trang tin đã vào `main`
cùng CG7 (AC-11 của `can-gia-tot-tren-invest`, gộp `d8cd6079d`); hàng này chỉ đo lại phần đó trên cloud. Việc còn lại: nhãn
«Block» của Trang tin thành «Toà · theo tin đăng», và tên thị trường (tỉnh/thành) trên thẻ và Thông số. Không DDL, không ghi
dữ liệu, không đổi `sync-cloud`. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given tin hiện công khai có chữ toà (`block_raw` khác rỗng sau trim), When mở Trang tin, Then Thông số có
  dòng nhãn «Toà · theo tin đăng» với giá trị đúng nguyên văn `block_raw` (đã trim); tin không có chữ toà thì không có dòng
  toà; mã nguồn giao diện Invest (`app/src/app/(app)/**`, `app/src/components/**` trừ `ops/`) không còn chuỗi «Block» làm
  nhãn.
- AC-2 (cross-layer): Given tin hiện công khai gắn ở phường của một thị trường, When thẻ của tin hiện trên trang Bán hay Cho thuê
  (chế độ thường và `deal=1`) và trong «Tin cùng tiêu chí» của Trang tin, Then dòng vị trí là «{dự án} · {phường}, {thị
  trường ngắn} · {đường}» (dự án và đường chỉ khi có), với {thị trường ngắn} là tên thị trường bỏ tiền tố «Thành phố » hoặc
  «Tỉnh »; phường vẫn là liên kết như trước. Thị trường lấy bằng cách đi lên cây khu tới tổ tiên `region_type = market`
  (không chỉ cha trực tiếp); khu không có thị trường tổ tiên thì dòng vị trí giữ đúng như trước hàng, không dấu phẩy thừa.
- AC-3 (cross-layer): Given tin gắn ở cấp thị trường (khu của tin là chính thị trường), When thẻ và Trang tin hiện, Then tên
  thị trường xuất hiện đúng một lần trên dòng vị trí của thẻ và đúng một dòng «Thị trường» ở Thông số.
- AC-4 (cross-layer): Given tin gắn ở phường, When mở Trang tin, Then Thông số có dòng «Phường» (liên kết như trước) và dòng
  «Thị trường» mang tên đầy đủ của thị trường (vd «Thành phố Hà Nội»).
- AC-5: Given CONTEXT.md, When đọc bảng thuật ngữ, Then có mục «Toà · theo tin đăng» (code `block_raw`, định nghĩa: chữ toà
  người đăng viết, chưa đối chiếu Danh bạ; _Avoid_ «Block») cùng commit với nhãn mới; nhãn trên màn lấy từ một hằng, không
  viết tay hai nơi.
- AC-6 (cross-layer): Given danh sách Bán/Cho thuê và Trang tin trước hàng, When so sau hàng trên cùng tập tin, Then thứ tự,
  tổng, số trên công tắc «Chỉ căn giá tốt», các Badge và mọi trường khác không đổi; HTML không mang thêm trường nào ngoài tên
  thị trường; chữ trên cổng không mang tên nguồn.
- AC-7: Given trang Bán ở 390 px nền tối và 1280 px nền sáng, When đọc thẻ có dự án, phường, thị trường và tên đường dài, Then
  không cuộn ngang, tên thị trường không bị cắt trước tên đường, Trang tin hiện đủ dòng toà và thị trường.
- AC-8 (cross-layer): Given bản chép DB máy thu ở M5 (giao dịch READ ONLY), When đếm qua loader thật trên năm thị trường × Bán,
  Cho thuê, Then số tin có dòng «Toà · theo tin đăng» bằng câu đếm độc lập `block_raw` trên tập hiện công khai (01/12: 4.656),
  và số thẻ mang tên thị trường bằng số tin hiện được không ở cấp thị trường; lệch 0 ở mọi ô.
- AC-10 (cross-layer, sau triển khai): Given main đã triển khai lên Vercel, When đếm chỉ đọc trên cloud toàn tập tin hiện
  công khai qua loader thật, Then số tin có tên dự án (dòng «Dự án» của Trang tin) bằng câu đếm độc lập `offer_price_rank` cấp
  dự án + `asset_nodes` (mốc 30/11: 10.645) và số tin có dòng toà bằng câu đếm `block_raw` (mốc 30/11: 4.734), lệch 0. Chữ ký
  Cổng Bằng chứng không phủ việc «xong» của hàng khi eval này chưa chạy.
- AC-9: Given app, When chạy typecheck, lint (gồm luật onehub-ui, test slug URL), design gate và sàn thiết kế trên tệp giao diện
  vòng chạm, Then sạch.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-3 — duyệt Hỏi-1 không có ảnh. Khuyến nghị: bỏ bản mẫu trước S3, duyệt chỗ đặt bằng chuỗi ví dụ; ảnh 390 px và 1280 px
  có ở E7 tại Cổng Bằng chứng, đổi chỗ đặt khi đó tốn một hàm và một ma trận. Lối khác: dựng bản mẫu trên M5 và chụp hai lối
  trước khi duyệt — thêm khoảng nửa giờ máy, người thấy hình trước khi chọn.

- Hỏi-1 — chỗ đặt tỉnh/thành trên thẻ. Khuyến nghị: «{dự án} · {phường}, {thị trường ngắn} · {đường}» (dạng ngắn, sau
  phường). Lối khác: (a) cuối dòng — bị cắt trước ở 390 px khi có tên đường; (b) chỉ ở Trang tin — rẻ hơn, trái câu giao
  «trên thẻ».
- Hỏi-2 — chữ nhãn toà. Khuyến nghị: «Toà · theo tin đăng» (đúng câu giao, cùng khái niệm PL37 khai «theo tin đăng, chưa đối
  chiếu»). Lối khác: «Toà (theo tin đăng)» — cùng nghĩa, khác dấu; PL37 khi mở dùng cùng chuỗi.

## Coverage

Trục (liệt kê tay, xem dòng `descope` «bỏ coverage-scan» trong sổ):
- Màn × khổ: danh sách thường · `deal=1` · «Tin cùng tiêu chí» · Trang tin × 1280 sáng · 390 tối → AC-2, AC-4, AC-7.
- Trường toà: có chữ toà · rỗng/trắng → AC-1, AC-8.
- Cấp khu của tin: phường dưới thị trường · khu có bậc trung gian · khu không có thị trường tổ tiên · cấp thị trường →
  AC-2, AC-3, AC-4. Bản chép M5 01/12: 97.742 tin hiện được ở khu có cha là thị trường, 33 tin ở cấp thị trường, 0 tin ở
  hai ca giữa (giữ ô để chặn hồi quy khi cây khu thêm bậc).
- Dự án: có · không → AC-2.
- Hồi quy: thứ tự, tổng, công tắc, Badge, rò trường → AC-6.
- Từ vựng: CONTEXT.md + hằng nhãn → AC-5.
- Lớp đo: lược đồ tạm (test) · bản chép máy thu M5 · cloud sau triển khai → AC-1…AC-6, AC-8, AC-10.

## Đường đo

- «Tin có tên dự án trên màn khớp đếm `offer_price_rank` cấp dự án + `asset_nodes`» (bat_khi, 10.645 ngày 30/11): CG7 đo
  trên máy thu (E18); VT0 đo trên cloud toàn tập sau triển khai — AC-10, E12 (`not-run` trong lượt chấm).
- «Tin có chữ toà hiện nhãn «Toà»» (4.734 trên cloud 30/11): AC-8 trên máy thu; AC-10 / E12 trên cloud sau triển khai.

## Out of scope

- Toà, phân khu theo Danh bạ (VT1) và chữ toà đọc từ bài qua đọc gộp (PL37).
- Nhãn «Block» và vị trí ở Ops (`/ops/**`).
- Trường toà, thị trường qua data-api (PB12).
- Tầng, mã căn, toạ độ (L13, L17).

## Notes

- CG7 S2 đã ghi «Block» chưa đổi để dành PL37; VT0 đổi nhãn sớm, PL37 khi mở dùng lại đúng nhãn này cho chữ đọc từ bài.
- Ngoài-1 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Người dùng vẫn thấy dòng vị trí đúng trên thẻ tin. Chỉ là một phép thử tự kiểm có thể báo «bắt được lỗi» trong khi thật ra nó không đọc được dòng vị trí, nên có thể bỏ sót một lỗi hiển thị sau này. — `app/tests/ten-du-an-tren-tin.test.tsx`
- Ngoài-2 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Bộ kiểm tự động chưa thử hết các tổ hợp thẻ tin (ví dụ tin ở tỉnh có dự án hoặc có đường). Nếu một tổ hợp chưa thử hiện sai dòng vị trí thì chưa có gì báo trước. — `app/tests/ten-du-an-tren-tin.test.tsx`
- Ngoài-3 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Phép đo số tin trên bản chép dữ liệu hiện xanh, nhưng chưa có bằng chứng rằng nó sẽ báo đỏ nếu phần đọc dữ liệu thật bị lệch. Con số xanh có thể tin kém hơn vẻ ngoài. — `_acceptance/ten-du-an-tren-tin/probes/do-may-thu.mts`
- Ngoài-4 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Kiểm tra chữ «Block» không còn trên trang danh sách có thể vẫn xanh cả khi trang trống hay lỗi. Trang Cho thuê cũng chưa được quét. — `app/tests/ten-du-an-tren-tin.test.tsx`
- Ngoài-5 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Phép quét tìm nhãn «Block» còn sót trong giao diện chưa được chứng minh là bắt được đúng dạng nhãn cũ, nên xanh chưa chắc là sạch. — `app/tests/ten-du-an-tren-tin.test.tsx`
- Ngoài-7 (máy định tuyến 2026-12-01, đề xuất S4 known-limits): Việc kiểm trang không để lộ tên nguồn mới chỉ nhìn mã dạng S0x, chưa thử với tên nguồn thật. Nếu một tên nguồn thật lọt ra trang thì bộ kiểm có thể không bắt được. — `app/tests/ten-du-an-tren-tin.test.tsx`
