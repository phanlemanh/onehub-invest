## Trong hợp đồng

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): bất biến của so giá theo toà được kiểm bằng cách grep mã nguồn deals.ts**
  AC: AC-3
  file: `pipeline/tests/nguyen-van-theo-tin.itest.mjs:147`
  severity: medium
  source: measurement
  detail: evals E3 hứa «băm sắp thứ tự của … đầu ra dealsSql nhóm theo toà trước và sau bước điền bằng nhau». Ca PL37-AC-3 không chạy dealsSql. Nó chỉ chạy `assert.ok(!/building_name_post|subdivision_name_post/.test(readFileSync(.../app/src/lib/deals.ts)))`, tức đọc chữ trong mã nguồn chứ không đo đầu ra. Có ít nhất hai cách làm đầu ra thay đổi mà phép này không bắt được: deals đọc qua một view hay hàm SQL khác có kéo hai cột này, hoặc đọc block nhóm qua alias. Phép này cũng là assert âm tính một mình, không có đối chứng dương.
  rationale: AC-3 đòi băm nhóm so giá theo toà trước và sau bằng nhau; ca chỉ đọc chữ trong mã nguồn nên không đo được điều AC đòi.

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case) cộng assert hiển nhiên đúng: ca xung đột và gắn mức vùng của AC-3 không được đo**
  AC: AC-3
  file: `pipeline/tests/nguyen-van-theo-tin.itest.mjs:142`
  severity: high
  source: measurement
  detail: evals E3 hứa: tin gắn mức toà và tin gắn mức vùng thì hai cột NULL, tin xung đột có đọc gộp đạt thì được điền. Ca chỉ lấy một tin `tinMau("gan")` (dòng 119), chỉ ghi ô building và chỉ assert `building_name_post` NULL; không có tin gắn mức vùng, cũng không kiểm `subdivision_name_post`. Nhánh xung đột nằm sau `if (xd[0])`, nên khi bản chép không có dòng nào thì cả nhánh bị bỏ qua mà không báo. Khi có dòng, nó chỉ chạy lại câu `ob.status = 'xung_dot'` cho chính tin vừa được chọn theo `status = 'xung_dot'`. Assert này đúng theo cách dựng nên không bao giờ đỏ, và không kiểm tin xung đột có được điền hay không.
  rationale: AC-3 nêu rõ tin gắn mức vùng hai cột NULL và tin xung đột được điền; ca không đo hai nhánh này.

- **Hình dạng 1 cộng 4: AC-8 «nhãn từ hằng dùng chung» kiểm bằng grep mã nguồn; «không tên nguồn» là assert âm tính không có đối chứng dương**
  AC: AC-8
  file: `app/tests/hien-toa-phan-khu-nguyen-van.test.tsx:119`
  severity: medium
  source: measurement
  detail: Dòng 118–119 đọc offer-body.tsx và chỉ assert chuỗi `"(Toà|Phân khu) · theo tin đăng"` không có mặt. Đây là đo mã nguồn chứ không đo HTML, và để lọt nhãn viết bằng nháy đơn, template literal hay ghép chuỗi. Dòng 121 `!html.toLowerCase().includes(TEN_NGUON)` trên tin offer_pl37_nguon không kèm kiểm dương nào cho thấy tin đó đi được tới chỗ dựng dòng toà, hoặc cho thấy không che thì tên sẽ hiện. Nếu loader bỏ hẳn cột, hay trang không dựng dòng, ca vẫn xanh. evals E8 còn hứa «HTML không chứa mã S0x» nhưng không có assert nào cho điều này.
  rationale: AC-8 đòi nhãn lấy từ hằng dùng chung và HTML không có mã nguồn hay tên nguồn; phép kiểm hiện tại không đo được chắc chắn hai điều này.

- **Hình dạng 3 (assert một phần trong khi lời hứa là quan hệ): AC-6/AC-7 hứa HTML Thông số bằng HTML trước hàng, ca chỉ so dòng toà/phân khu đã lọc với giá trị viết tay**
  AC: AC-7
  file: `app/tests/hien-toa-phan-khu-nguyen-van.test.tsx:125`
  severity: low
  source: measurement
  detail: evals E6 ghi «lược đồ không có hai bảng: HTML bằng HTML trước hàng cho cùng tin (so chuỗi dòng Thông số)», E7 ghi «Thông số bằng danh sách viết tay của VT0». Dòng 125 và 143 chỉ `deepEqual(dongToaPk(...), [[OFFER_BLOCK_LABEL, "S1.01"]])`, mà `dongToaPk` lọc riêng các dòng bắt đầu bằng Toà hoặc Phân khu. Không có phép so toàn bộ Thông số với bản trước hàng, nên một dòng khác bị đổi, thêm hay mất sẽ không bị bắt.
  rationale: AC-7 đòi Thông số như trước hàng; ca chỉ so các dòng toà, phân khu đã lọc nên không chứng minh phần còn lại không đổi.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bước PL37 mới trong transform-zalo chưa được ghi vào bảng Key Scripts của pipeline/CLAUDE.md**
  Người dùng thấy gì: Người dùng không thấy gì khác trên cổng. Chỉ là người bảo trì sau này sẽ khó biết bước điền toà, phân khu theo bài viết có chạy ban đêm.
  Căn cứ: Không ảnh hưởng dữ liệu hay màn hình của người dùng, và bổ sung một dòng tài liệu lúc nào cũng được, rẻ.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Đối chứng đỏ của probe E9 không tách riêng điều kiện «giá trị nằm trong câu trích»**
  Người dùng thấy gì: Phép tự kiểm trên dữ liệu thật có thể báo «đúng» dù chưa chứng minh được điều kiện giá trị nằm trong câu trích. Người dùng vẫn được bảo vệ bởi các phép kiểm khác, nhưng tin cậy vào phép đo này bị yếu đi.
  Căn cứ: Không làm sai dữ liệu hiển thị, chỉ làm bằng chứng đo yếu hơn mức khai; sửa sau không mất gì.
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng không ghim điều kiện): đối chứng đỏ của probe E9 lệch được kể cả khi luật thật không có điều kiện giá-trị-trong-trích**
  Người dùng thấy gì: Phép tự kiểm trên dữ liệu thật có thể xanh dù luật lọc giá trị ngoài câu trích bị bỏ. Hậu quả là có thể hiện nhầm tên toà không có trong bài, nhưng các phép kiểm khác vẫn chặn.
  Căn cứ: Có lớp kiểm khác cùng chặn lỗi này nên rủi ro hiện sai thấp; sửa phép đo sau rẻ và không đụng dữ liệu người dùng.
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`
  severity: high
  Đề xuất: known-limits

- **Hình dạng 4: đối chứng đỏ của AC-4 không chạm tới bộ che**
  Người dùng thấy gì: Nếu ai đó vô tình bỏ cột khỏi lớp che tên nguồn, phép kiểm có thể không báo đỏ đúng chỗ. Hiện tại tên nguồn vẫn được che.
  Căn cứ: Các phép kiểm chính vẫn bắt được tên nguồn lọt lên cloud, nên chỉ thiếu một lớp đối chứng phụ; bổ sung sau rẻ.
  file: `pipeline/sync-cloud-nguyen-van.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
