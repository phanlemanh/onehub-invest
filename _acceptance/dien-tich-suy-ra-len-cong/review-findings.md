# Review findings: dien-tich-suy-ra-len-cong (round 2)

Nguồn: soát mã ngữ cảnh mới ở vòng 1 (tác tử riêng, chỉ đọc, 8 phát hiện) cộng năm ca đỏ của suite chung ở vòng 2 (lượt
`m5-gc3-r2-20261205T033047Z`). Số đo lấy từ `evidence/s4-m5-r2/e6/do-soat.log`, chạy chỉ đọc trên DB lượt
`oneinvest_suite_gc3ui_e6` (bản chép DB máy thu trên M5, dựng lúc 05:3xZ, có 154 + ghiDai + 158, 2457 tin dải).

## Trong hợp đồng

Phải sửa trước vòng 3 (làm suite đỏ, nên verdict vòng 2 là REJECT):

- **R2-1 · pipeline_a CN-1:** `pipeline/scripts/gc3-ui-db.test.mjs` (GC3 thêm) chưa xếp vào nửa nào của
  `pipeline/scripts/test-nua.json`, nên ca «hợp hai nửa bằng đúng tập tệp npm test chạy» đỏ. Sửa: thêm tệp vào một nửa.
- **R2-2 · app_ui CG7-AC-5** (`app/tests/can-gia-tot-invest.test.tsx`): phép đột biến «bỏ m² khỏi khoá gom» tìm chuỗi cũ của
  `DEAL_GROUP`, mà GC3 đổi vế m² thành `coalesce(round(o.area_m2)::text, 'dai:' || o.offer_id)` → «đột biến không áp được».
  Sửa: cập nhật chuỗi đột biến theo `DEAL_GROUP` mới (giữ ý nghĩa: bỏ m² khỏi khoá thì phải đỏ).
- **R2-3 · app_ui SG-AC-7** (`app/tests/so-ghep-nhan.test.tsx`), **R2-4 · VT0-AC-6** (`app/tests/ten-du-an-tren-tin.test.tsx`),
  **R2-5 · E4** (`app/tests/tin-rao-cong-khai.test.tsx`): ba ca so tập khoá của dòng danh sách tin, nay có thêm `areaBand`
  (AC-7 của chính hồ sơ này). Sửa: thêm `areaBand` vào tập khoá mong đợi; ca E4 «đúng mười bảy trường» đổi số theo.

Đã đo, không phải lỗi:

- **AC-5 tin dải có `area_m2 = 0` lọt qua lọc m²** (soát vòng 1, mục 5): đếm trên DB lượt = 0 dòng view có `area_m2 = 0`.
  Lọc m² so `o.area_m2 >= $n`, tin dải có `area_m2` NULL nên đứng ngoài lọc như AC-5 đòi.
- **Thẻ danh sách in «57–67 tr/m² · suy ra» không có tiền tố «Khoảng giá/m²»** (E7, nhẹ): CONTEXT.md chỉ đòi tiền tố ở trang tin;
  ảnh E6-step1/step2 khớp. Ghi để người ký biết, không chặn.
- **E2b không thử thật nhánh `CHILD_OF_LIVE`** (soát vòng 1, mục 6, nhẹ): E2 đã soát cấu hình kèm chiều đỏ; thiếu một ca có
  dữ liệu thật. Không chặn.
- **Lối lùi cloud trong `ap.md`** (soát vòng 1, mục 3): đã sửa ở 075d8f9d1 (tách ba bước).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **View dải diện tích chậm: 86 giây cho 2457 dòng**
  Người dùng thấy gì: Người xem cổng không thấy chậm vì trang đọc bảng đã tính sẵn. Bước đồng bộ lên cloud và bước dựng bảng dải ở máy thu mỗi lần mất khoảng một phút rưỡi chỉ để đọc view này, và thời gian ấy tăng theo số tin S03.
  Căn cứ: Không mất hay lộ dữ liệu và người dùng không gặp trực tiếp, nhưng chi phí chạy đêm tăng theo dữ liệu nên sửa sớm rẻ hơn khi bảng nhãn đã lớn; nên tách thành việc riêng có số đo trước và sau.
  file: `db/migrations/158_offer_area_band.sql`
  severity: medium
  Đề xuất: new-contract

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
