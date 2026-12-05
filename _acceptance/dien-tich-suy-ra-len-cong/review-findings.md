# Review findings: dien-tich-suy-ra-len-cong (round 4)

Nguồn: lượt `m5-gc3-r4-20261205T131235Z` trên M5 tại 7ca6df3d9 (toàn bộ eval và suite), lượt bù `m5-gc3-r4-bu-20261205T171400Z`
(tệp DTD ở tải thấp) và E6 `m5-gc3-r4-e6-20261205T172043Z`; soát mã ngữ cảnh mới cho các tệp đổi giữa 4db5aec32 và 7ca6df3d9
(`app/src/lib/offers-public.ts`, `app/tests/doi-chieu-dem-dai.test.tsx`, `app/tests/helpers/doi-chieu-dem.ts`,
`app/tests/tin-rao-doi-chieu.test.tsx`, `app/tests/probes/do-ac3-dai.ts`; tác tử riêng, chỉ đọc), cộng các mục ngoài hợp đồng
mang từ vòng 3 còn hiệu lực. Mọi lệnh cần DB có dải chạy trên bản chép của một khuôn DB lượt dựng từ `oneinvest_may_thu`, áp
154 + ghi dải + 158 + 168 (2457 tin dải).

## Trong hợp đồng

Không còn lỗi trong hợp đồng.

Đã sửa ở vòng 4, có số đo:

- **R3-1 · app_ui E4b**: `tin-rao-doi-chieu.test.tsx` trên DB có 158 đạt 5/5 khi chạy riêng (tir_doi_chieu, tải 4.38/5.58) và
  đạt trong app_ui: E4b đối chiếu DB máy thu, E4B-AC-4 (20 tổ hợp so bản trước vòng, bản phá đỏ), E4B-AC-3 (mỗi sort dưới
  700 ms, vn-hcmc sale newest 367 ms, price-asc 221 ms, perm2-asc 184 ms), E4B-AC-7. Thước đếm độc lập nhận tin dải
  (`doi-chieu-dem.ts` `hienVoi(true)`), soát mã thấy khớp điều kiện hiện tin của sản phẩm.

Đã đo, không phải lỗi:

- **Sắp giá/m² so bản gốc trước đổi thứ tự** (soát mã nêu «cần xác minh»: E4B-AC-4 so `perm2-asc` với gốc đặt trước commit đổi
  thứ tự sắp): ca đạt trên DB có 2457 tin dải, nên thứ tự trang đầu khớp gốc ở cả 20 tổ hợp.
- **DTD-3 huỷ trong app_ui** (quá hạn 120 s ở tải 12–15): chạy riêng ở tải 5.19 đạt 1,4 s, bản phá gỡ rào đỏ được (soát mã xác
  nhận `pool.connect()` riêng được gọi khi gỡ rào). Ca thời gian, theo phán của GS không tính khi tải cao.
- **Giao dịch tắt JIT** (`offers-public.ts:101-115`): `SET LOCAL jit = off` chạy sau `BEGIN READ ONLY`; nhánh lỗi ROLLBACK và huỷ
  kết nối, không rò.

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

- **Ca DTD-3 có thể xanh khi câu chính rời ảnh chụp**
  Người dùng thấy gì: Không ai trên cổng gặp; thước canh «đường đọc chạy trong ảnh chụp của thước» đếm luôn bốn câu điều khiển của chính nó (BEGIN, hai SET LOCAL, ROLLBACK), nên nếu sau này câu đọc chính đổi sang gọi thẳng pool thì ca vẫn xanh dù câu đã rời ảnh chụp.
  Căn cứ: Hôm nay câu chính chạy đúng trên client của thước (soát mã đọc `offers-public.ts`); lỗ chỉ mở khi có người sửa đường đọc theo cách đó, và chiều sai là đếm lệch không bị bắt chứ không hiện sai cho người dùng.
  file: `app/tests/doi-chieu-dem-dai.test.tsx`
  severity: medium
  Đề xuất: new-contract

- **Tin dải chưa được soát lộ tên nguồn trong tên người bán và khuôn số +84**
  Người dùng thấy gì: Phép soát tên nguồn thật trong tên người bán và phép soát khuôn số điện thoại của thước E4b chỉ quét tin có m² thật; tin diện tích suy ra (S03) hiện trên cổng mà không qua hai phép soát này.
  Căn cứ: GC3 không đổi đường che tên nguồn hay khuôn số, nên tin dải đi cùng đường làm sạch với mọi tin; nhưng thước chưa chứng điều đó trên tin dải, và tệp thước mang trần đã ký của hồ sơ khác nên cách vá phải đi theo hồ sơ đó.
  file: `app/tests/tin-rao-doi-chieu.test.tsx`
  severity: medium
  Đề xuất: new-contract

- **Thước và probe mở giao dịch ngoài khối bắt lỗi**
  Người dùng thấy gì: Không ai trên cổng gặp; nếu lệnh SET LOCAL hay lấy kết nối lỗi giữa chừng, thước hoặc probe để lại giao dịch hỏng hay kết nối không trả, và lỗi ROLLBACK có thể che lỗi gốc trong nhật ký.
  Căn cứ: Chỉ ở mã đo (`doi-chieu-dem.ts:59-61`, `do-ac3-dai.ts:64-67, 107-110`), chạy trên DB lượt dùng một lần; chưa lượt nào gặp.
  file: `app/tests/helpers/doi-chieu-dem.ts`
  severity: low
  Đề xuất: known-limits

- **Ca chiều đỏ của DTD-2 đo hai ảnh chụp khác nhau**
  Người dùng thấy gì: Không ai trên cổng gặp; nếu chạy trên DB đang được nạp, số tin chỉ có dải đo ở một ảnh chụp còn phép so chiều đỏ ở ảnh chụp khác, nên ca có thể đỏ sai dù mã đúng.
  Căn cứ: Chiều sai là chập chờn chứ không xanh giả; suite chạy trên DB lượt đứng yên nên chưa gặp.
  file: `app/tests/doi-chieu-dem-dai.test.tsx`
  severity: low
  Đề xuất: known-limits
