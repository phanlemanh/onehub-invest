## Trong hợp đồng

- **Hình 5 (ma trận không khớp số phần tử): assert số mã cứng 4 trong khi MA có 5 phần tử, ca khong-chu-ro luôn đỏ**
  file: `data-api/test/properties-ban-chieu.test.ts:181`
  severity: high
  AC: AC-7
  detail: `const MA = { toaS16, toaS09, canS16, canS08, duAnS09 }` (dòng 31-37) có 5 khoá, nên `MOI_MA = Object.values(MA)` dài 5. Dòng 181 `assert.ok(MOI_MA.length === 4)` vì thế luôn sai. Ca DN4-AC-7/khong-chu-ro sẽ đỏ dù hai phép quét trước đó đúng hay sai. Số ô của ma trận viết tay không bằng số phần tử thật (mã dự án S09 của 174 thêm sau, ô đếm không được sửa theo). Thêm nữa, assert.ok không có thông điệp ghim, nên lúc đỏ không biết là do ma trận hay do lộ mã. E7 (đi chung lệnh dn4_api) vì vậy không thể xanh, mà cũng không đo được điều nó tuyên.
  rationale: Ca kiểm AC-7 (0 cột bảng chiếu chứa mã chữ rõ) luôn đỏ nên không thể chứng minh AC-7.
  source: measurement

- **Hình 5 (tuyên lớp, chỉ có điểm-case): E3, E4, E9 tuyên các ca mà dn4_sync không có**
  file: `pipeline/sync-cloud-danh-ba.test.mjs:143`
  severity: high
  AC: AC-3
  detail: evals.yaml gắn E3, E4, E9 vào lệnh dn4_sync, tức chỉ chạy pipeline/sync-cloud-danh-ba.test.mjs, và evidence-report ghi PASS chỉ dựa vào __EXIT=0. Tệp này KHÔNG có: (E3) ca cấy tên nguồn thật rút từ bộ nạp tên nguồn vào building_name; ca 'cấy cột mới chữ mã vào bảng chiếu cloud giả' (cot-la chỉ cấy ở máy thu). (E4) ca 'cloud thiếu một bảng → một dòng «bỏ qua» nêu tệp DDL, bảng khác vẫn chép' (may-thu-chua-ap chỉ đo phía máy thu qua stub `gia`); ca 'cấy 1 dòng vào registry_aliases, field_assertions, offer_building, stg_x → leakGate trả đúng bốn vi phạm' cùng đối chứng 0 vi phạm (không lời gọi leakGate nào). (E9) ca 'route trả 404 cho UPI toà L4'. Lời hứa nói nhiều lớp ca có ma trận, nhưng phép đo chỉ có vài điểm. Exit 0 của lệnh không chứng minh các ô đó.
  rationale: AC-3 yêu cầu bỏ qua bảng thiếu kèm một dòng và leakGate đỏ với bốn bảng cấm; test không có các ca ấy.
  source: measurement

- **Hình 5 + hình 3: E10 tuyên ba ca âm có đối chứng và quan hệ với view, test chỉ có một hằng số viết tay**
  file: `data-api/test/properties-ban-chieu.test.ts:138`
  severity: medium
  AC: AC-9
  detail: E10 hứa: activeListingCount của MỖI toà = số rút từ view registry_building_listing_counts dựng bằng writer thật, và ba ca âm (tin không đang rao, tin gắn mức dự án, tin status khác 'gan'), mỗi ca kèm đối chứng dương. Test chỉ có `assert.equal((await goi(toa)).than.data.activeListingCount, 1)`. Số 1 là hằng tính tay, không rút từ view. Chỉ có ca tin withdrawn, không có ca gắn mức dự án hay status ≠ 'gan'. Lời hứa vừa là quan hệ giá trị vừa là ma trận ba ô, nhưng phép đo chỉ là một điểm.
  rationale: AC-9 nêu rõ tin gắn mức dự án và tin không đang rao không được đếm, và số phải bằng số tính từ offer_building; test chỉ có hằng số và một ca withdrawn.
  source: measurement

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bộ soát chữ rõ của sync không phủ dạng mã mà migration 174 đưa vào registry_code_hashes**
  Người dùng thấy gì: Một tên toà hay tầng tình cờ trùng đúng mã nội bộ của dự án vẫn có thể lên cloud dưới dạng chữ thường. Khả năng xảy ra rất thấp.
  Căn cứ: Hậu quả nhẹ vì phải trùng ngẫu nhiên, nhưng nếu xảy ra thì một mã nội bộ lộ ra và không rút lại được sau khi đã lên cloud.
  file: `pipeline/sync-cloud.mjs`
  severity: low
  Đề xuất: known-limits

- **Mã dự án trần (số 1–4 chữ số) trong registry_code_hashes làm route chặn nhầm số căn, tên toà và q hợp lệ bằng 400 SOURCE_CODE_NOT_ACCEPTED**
  Người dùng thấy gì: Đối tác tra một số căn hoặc tìm dự án theo con số có thể bị báo nhầm là đã gửi mã nguồn và không ra kết quả, dù số đó hợp lệ. Khoảng 4% số căn bốn chữ số có thể bị ảnh hưởng.
  Căn cứ: Hậu quả vừa vì đối tác tra đúng mà không ra căn và thông báo gây hiểu lầm. Đối tác có thể thử lại bằng cách khác, nhưng sửa sau tốn kém hơn vì phải đổi cách nhận diện mã.
  file: `data-api/src/routes/properties.ts`
  severity: medium
  Đề xuất: known-limits

- **Lược đồ mẫu không có GUC khoá: code_hmac và unit_code_hmac đều NULL, /v1/properties/lookup luôn trả rỗng mà không báo lỗi**
  Người dùng thấy gì: Bản dùng thử của API không có khoá nên tra căn luôn trả rỗng mà không báo lỗi. Bản dùng thật trên vnre.io không bị ảnh hưởng.
  Căn cứ: Chỉ ảnh hưởng người chạy bản mẫu, không lộ hay mất dữ liệu thật, nhưng dễ gây hiểu lầm là tra căn hỏng và sửa sau rẻ.
  file: `data-api/db/schema.sql`
  severity: medium
  Đề xuất: known-limits

- **Hình 4 (âm tính một mình): ca 'khoa' chỉ assert sha256 trơn KHÔNG khớp, không có đối chứng HMAC khớp**
  Người dùng thấy gì: Phép kiểm việc mã được băm có khoá có thể báo xanh dù bảng băm rỗng, nên một lỗi băm có thể lọt qua mà không ai biết.
  Căn cứ: Không ảnh hưởng người dùng trực tiếp, chỉ giảm độ tin của phép kiểm, và bổ sung đối chứng sau này rẻ.
  file: `data-api/test/properties-ban-chieu.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): ca l4-sync thay v_toa_l4 bằng bảng tay thay vì cấy toà L4 thật**
  Người dùng thấy gì: Phép kiểm chặn toà thấp tầng lên cloud dùng danh sách viết tay, nên chưa chứng minh đường từ dữ liệu thật tới bộ chặn.
  Căn cứ: Rủi ro là lọt toà thấp tầng lên cloud nếu view hỏng, nhưng hiện 0 tin gắn nên hậu quả nhẹ và sửa sau rẻ.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 3 (quan hệ thay bằng tập tự suy): E11 rút danh sách lệch được phép từ chính view của migration đang kiểm, không ghim số khai trước**
  Người dùng thấy gì: Phép so sánh dữ liệu mới với cũ có thể bỏ sót lệch nếu cách chọn toà ngoại lệ sai, nên một số toà lệch có thể bị coi là hợp lệ.
  Căn cứ: Lệch dữ liệu có thể đến tay đối tác mà không bị bắt, nhưng phạm vi nhỏ và có thể đo lại sau khi áp.
  file: `pipeline/scripts/so-route-danh-ba.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình 2 (fixture viết tay đúng khuôn bên đọc): dòng mã dự án trong projects.test băm bằng hmacMa của chính route**
  Người dùng thấy gì: Việc chặn mã nguồn khi tìm dự án chưa được kiểm với băm thật do hệ thống sinh, nên có thể lệch mà không ai thấy.
  Căn cứ: Nếu lệch thì mã nguồn có thể lọt qua ô tìm dự án, nhưng đối tác không tự gặp lỗi và sửa sau rẻ.
  file: `data-api/test/projects.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình 4 (đối chứng không thể đỏ): 'chiều đỏ' của chep-tron chỉ so mảng tự cắt với chính nó**
  Người dùng thấy gì: Một phép kiểm phụ không bao giờ đỏ nên không bảo vệ gì thêm, nhưng người dùng không bị ảnh hưởng.
  Căn cứ: Không có hậu quả với người dùng, phép kiểm chính vẫn có, và sửa không đáng công.
  file: `pipeline/sync-cloud-danh-ba.test.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
