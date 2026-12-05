# Review findings: dien-tich-suy-ra-len-cong (round 3)

Nguồn: lượt `m5-gc3-r3-20261205T062140Z` trên M5 tại 4db5aec32 (toàn bộ eval và suite), soát mã ngữ cảnh mới cho phần đổi
`10a635745..4db5aec32` (tác tử riêng, chỉ đọc), cộng các mục ngoài hợp đồng mang từ vòng 2 còn hiệu lực. Số đo lấy từ
`evidence/s4-m5-r3/e6/` (DB lượt `oneinvest_suite_gc3ui_e6`, áp 154 + ghi dải + 158 + 168, 2457 tin dải) và
`evidence/s4-m5-r3/app_ui_lai.log` (DB lượt `oneinvest_suite_gc3ui_r3`, cùng cách dựng).

## Trong hợp đồng

Phải sửa trước vòng 4 (làm suite đỏ, nên verdict vòng 3 là REJECT):

- **R3-1 · app_ui E4b** (`app/tests/tin-rao-doi-chieu.test.tsx`, câu đếm ở `app/tests/helpers/doi-chieu-dem.ts:12`): điều kiện
  độc lập `HIEN` còn `o.area_m2 > 0`, còn `getPublicOffers` của GC3 nhận thêm tin dải khi `offer_area_band` có mặt
  (`app/src/lib/offers-public.ts:53-54`). Trên DB đã áp 158: «vn-hanoi sale: total lệch đếm độc lập — 5397 !== 5325». Lượt mặc
  định không thấy vì DB của nó chưa có 158; máy thu sau khi áp 158 sẽ đỏ ca này ở mọi lượt app_ui. Hướng sửa (người sửa quyết
  cách viết): thước đếm độc lập phải nhận tin dải đúng như AC-3 mô tả — viết độc lập với offers-public (ví dụ thêm vế
  `OR EXISTS (SELECT 1 FROM offer_area_band …)` khi `to_regclass('offer_area_band')` có, chuỗi cũ khi vắng), kèm một chiều đỏ.
  Tệp helper này là thước của hồ sơ khác (tin-rao-tren-invest E4b, HT52 «một ảnh chụp»); `tin-rao-doi-chieu.test.tsx` mang
  trần đã ký (SCB-AC-2) — sửa ở helper, không ở tệp test.

Đã sửa ở vòng 3, có số đo:

- R2-1 … R2-5 của vòng 2 (pipeline_a CN-1; app_ui CG7-AC-5, SG-AC-7, VT0-AC-6, E4): xanh ở cả hai lượt app_ui và pipeline_a.
- **View dải diện tích chậm** (vòng 2 xếp ngoài hợp đồng; GS giao sửa trong vòng, dòng sổ d-20261205T061921Z-23): migration 168.
  Đọc trọn view 358,6 ms có chỉ mục, 93 138 ms khi bỏ chỉ mục trong giao dịch; EXCEPT ALL hai chiều 0/0 trên 2457 dòng.

Đã đo, không phải lỗi:

- **AC-5 tin dải có `area_m2 = 0` lọt qua lọc m²**: 0 dòng view có `area_m2 = 0`.
- **Thẻ danh sách không có tiền tố «Khoảng giá/m²»** (E7, nhẹ): CONTEXT.md chỉ đòi tiền tố ở trang tin; ảnh E6 khớp.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tin có nhãn «unknown» do model đọc lỗi cũng bị loại khỏi cổng**
  Người dùng thấy gì: Một tin mà model đọc hỏng (không ra được ý định đăng) bị coi như tin không phải rao bán, nên không hiện thêm trên cổng dù có dải diện tích. Đếm hôm nay: 0 tin bị loại chỉ vì lý do này; 6 trên 106 nhãn «unknown» là dòng lỗi.
  Căn cứ: Hôm nay không tin nào bị mất vì lý do này, chiều sai là giấu bớt tin chứ không hiện sai, và đúng luật AC-4 đã duyệt; ghi lại để biết khi tỉ lệ lỗi model tăng.
  file: `db/migrations/158_offer_area_band.sql`
  severity: low
  Đề xuất: known-limits

- **Danh sách tin của API có thêm trường areaBand và areaM2 có thể rỗng**
  Người dùng thấy gì: Bên đọc danh sách tin qua API của app sẽ thấy tin có diện tích suy ra mang `areaM2` rỗng kèm trường mới `areaBand`; bên nào giả định `areaM2` luôn có số sẽ hiển thị sai hoặc bỏ tin.
  Căn cứ: Đổi hình dạng là chủ ý của AC-7 và trường mới chỉ thêm, không bớt; bên đọc hiện chỉ là chính app, nên ghi giới hạn là đủ, chưa cần hợp đồng riêng.
  file: `app/src/lib/offers-public.ts`
  severity: low
  Đề xuất: known-limits

- **Chốt chặn «bảng co quá mức» có thể dừng cả lượt đồng bộ**
  Người dùng thấy gì: Nếu một đêm số tin dải giảm mạnh (vd sau khi rút dải hàng loạt), bước đồng bộ lên cloud dừng để bảo vệ dữ liệu, nên cổng giữ số cũ tới khi có người xem.
  Căn cứ: Chiều sai là giữ dữ liệu cũ chứ không mất hay lộ dữ liệu, người vận hành gỡ được bằng tay và đây là hành vi chung của bộ đồng bộ, không riêng hàng này.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Tin S03 có thể bị loại nhầm khi bài nguồn khác trùng mã bài**
  Người dùng thấy gì: Vế loại tin của view dải so nhãn theo mã bài mà không lọc nguồn; nếu một bài của nguồn khác trùng đúng chuỗi mã bài với bài S03 và có nhãn khác «rao», tin S03 đó không hiện dải. Chưa đếm được ca nào.
  Căn cứ: Có từ 158, 168 không đổi; chiều sai là giấu bớt tin chứ không hiện sai, và mã bài các nguồn khác nhau về khuôn nên trùng là hiếm.
  file: `db/migrations/158_offer_area_band.sql`
  severity: low
  Đề xuất: known-limits

- **Hướng dẫn áp chưa nói thẳng 168 không lên cloud**
  Người dùng thấy gì: Người áp đọc `ap.md` phải tự suy ra 168 chỉ áp ở máy thu (từ vị trí bước 1a và đầu tệp migration); có thể hỏi lại, không làm sai.
  Căn cứ: Không đổi dữ liệu hay hành vi; sửa là thêm một câu vào hướng dẫn.
  file: `_acceptance/dien-tich-suy-ra-len-cong/ap.md`
  severity: low
  Đề xuất: known-limits

- **Chú thích đầu gc3-ui-db.sh còn ghi «áp 154 và 158»**
  Người dùng thấy gì: Không ai trên cổng gặp; người đọc script thấy chú thích thiếu 168 dù script đã áp 168.
  Căn cứ: Chỉ là tài liệu trong script dùng cho chụp ảnh chứng, không ảnh hưởng chạy.
  file: `pipeline/scripts/gc3-ui-db.sh`
  severity: low
  Đề xuất: known-limits
