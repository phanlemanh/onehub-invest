## Trong hợp đồng

- **AC-3: ca «đi trọn vòng» thiếu chiều đỏ «bản sao bỏ chừa → ca đỏ nêu ô» mà contract và eval E3 bắt buộc**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:714`
  severity: medium
  AC: AC-3
  source: bugs
  detail: Contract AC-3 và expected của E3 cùng ghi: ở ca đi trọn vòng (từ điển lớn dần), «bản sao bỏ chừa → ca đỏ nêu ô». Ca 'AC2-AC-3 đi trọn vòng' (khoảng dòng 714–740) chỉ chạy chiều xanh: dựng khoá, thêm 'Fghij'/'Srqpo' vào source_registry, đọc lại bằng localReadSql + selectList, rồi gọi cheDuLieu và assertNoSourceNames của module thật. Ca này không dựng bản sao sync-cloud.mjs bỏ dòng `if (c0 === 34 && chua[ct] && dungKhuonChua(...)) continue;` hay bỏ `chuaDong`, và không có assert nào cho thấy với từ điển của DB thật thì bỏ chừa sẽ đổi ô hoặc làm bộ chặn ném. Hệ quả: nếu tên chèn vào không qua được lọc thô hay findSourceNames của câu đọc thật, ca xanh vẫn qua mà không chứng minh gì về phần chừa. Thước mù ở đúng lớp cross-layer mà AC-3 được dựng ra để đo. Ca AC2-AC-4 và AC2-AC-5 trong che-chua-khoa-anh.test.mjs có chiều đỏ, nhưng chỉ trên dòng JSON viết tay và syncOnce với DB giả, không qua câu đọc thật trên DB lượt. Người chấm E3 sẽ không tìm thấy ca đỏ mà expected đòi.

- **Hình dạng 4 (khẳng định chỉ âm tính): ca AC-3 «đi trọn vòng» không có đối chứng dương, thiếu cả chiều đỏ «bản sao bỏ chừa» mà hợp đồng đòi**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:711`
  severity: high
  AC: AC-3
  source: measurement
  detail: Ca 'AC2-AC-3 đi trọn vòng' (dòng ~711–739) chèn hai tên «Fghij», «Srqpo» rồi chỉ assert ba điều: assert.doesNotThrow(assertNoSourceNames…), ra.media_key === khoa, ra.object_key === tep. Ca không bao giờ kiểm rằng hai tên vừa chèn thực sự trúng giá trị đã ghi trong DB (không có findSourceNames(khoa, tu).length > 0 như hàm kiemChe của bộ test thuần). Nếu từ điển đọc lại không trúng (match_whole, cách gập hay token khác), che không đổi gì, chặn không ném, ca vẫn xanh suông. Hợp đồng AC-3 và evals E3 còn đòi «bản sao bỏ chừa → ca đỏ nêu ô», nhưng tệp không có lời gọi banSaoMoDun nào cho sync-cloud trong vòng này. Ca chỉ có khẳng định «không đổi, không ném», không có đối chứng dương nào cho thấy thước nhìn thấy lỗi trên đúng dòng đã đi qua localReadSql và selectList thật.

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): chiều đỏ AC-7 đưa thẳng mảng hunks tự dựng vào kiemRanhGioi, không qua git diff và docHunks**
  file: `pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs:109`
  severity: medium
  AC: AC-7
  source: measurement
  detail: doiChung() (dòng 109–128) dựng cả ba ca phá bằng tay: `hunks: [{ cu: [iLeak + 1, 1], moi: [iLeak + 1, 1] }]`, `hunks: [{ cu: [2, 1], moi: [2, 1] }]`, `tepDoi: [SYNC, "app/src/lib/ngoai-vung-pha.ts"]`. Các giá trị này viết sẵn đúng khuôn mà kiemRanhGioi đọc. Đường thật lại khác: main() lấy hunks bằng docHunks(git diff -U0) và tepDoi bằng git diff --name-only, và hai lối này không có ca đỏ nào đi qua. Nếu regex của docHunks không khớp (đổi khuôn đầu khối, hay trả []), lượt thật in «sạch · 0 khối đổi trong mục HT26» và luật ngoai-muc-ht26 thành rỗng, nhưng --doi-chung vẫn in «4/4 cây phá đỏ đúng tên». Không chỗ nào assert hunks.length > 0 hay khớp với số khối thật. Evals E7 ghi «dựng ba cây tạm», còn mã chỉ dựng chuỗi trong bộ nhớ, không có cây git nào.

- **Hình dạng 2 (bộ sinh viết tay theo thứ tự gọi của đường xanh): chiều đỏ AC-3 đòi cả hai cột trúng, nhưng chuỗi tiêm chỉ cho cột object_key trúng ở bản sao**
  file: `pipeline/scripts/anh-cong-khai.itest.mjs:692`
  severity: high
  AC: AC-3
  source: measurement
  detail: sinhAC3() trả theo thứ tự [BAN_TRUNG[0], BAN_SACH[0], BAN_TRUNG[1], BAN_SACH[1]], viết khớp lối gọi của đường xanh: tenTep trúng rồi sinh lại, sau đó khoá trúng rồi sinh lại. Ở bản sao `const tuDien = undefined;`, sinhSach không soát nên mỗi hàm chỉ gọi bộ sinh một lần. Lệnh dựng gọi tenTep trước nên nhận BAN_TRUNG[0]; sinhKhoa gọi sau nên nhận BAN_SACH[0] = "C"×22, một chuỗi sạch. Vậy soatDongAC3 chỉ trả ["media_public.object_key trùng tên nguồn"], trong khi assert dòng ~703 đòi cả hai cột media_key và object_key. Đọc theo mã thì ca đỏ này hỏng ngay trên mã đúng, vì chuỗi tiêm viết tay theo đường xanh chứ không dựng theo số lần gọi của bản sao. Xếp vào hình dạng 2 vì gần nhất.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hàm sinh khoá/tên tệp mặc định là không soát khi gọi không có từ điển (lối mở, trái mẫu đóng chặt của bộ che)**
  Người dùng thấy gì: Nếu sau này có chỗ gọi hàm sinh khoá ảnh mà quên đưa danh sách tên nguồn, ảnh vẫn được tạo mà không ai soát tên nguồn lẫn trong khoá. Hiện chỉ lệnh dựng gọi và nó luôn đưa danh sách.
  Căn cứ: Hiện chưa có người dùng nào bị ảnh hưởng vì chỗ gọi duy nhất luôn làm đúng, và sửa sau không đắt.
  file: `pipeline/lib/anh-cong-khai.mjs`
  severity: medium
  Đề xuất: known-limits

- **Mã chạy thật đổi cách nạp mô-đun (import động có đường lùi «../») chỉ để chiều theo bố cục chép tệp của một bộ test**
  Người dùng thấy gì: Cách nạp thư viện ở phần dựng ảnh phức tạp hơn mức cần. Khi gặp lỗi nạp, thông báo lỗi có thể chỉ sai chỗ, nên người vận hành mất thêm thời gian tìm nguyên nhân.
  Căn cứ: Không ảnh hưởng dữ liệu hay ảnh của người dùng, chỉ làm khó dò lỗi, và dọn lại sau rẻ.
  file: `pipeline/lib/anh-cong-khai.mjs`
  severity: low
  Đề xuất: known-limits

- **Bộ dò đột biến của hồ sơ AC1 đã ký bị gãy neo vì thay đổi này (T4, D33, D34) mà không sửa**
  Người dùng thấy gì: Phép đo kiểm tra của tính năng ảnh đầu tin rao đã ký nay có ba ô không chạy được. Ai chạy lại sẽ thấy báo lỗi và có thể tưởng tính năng ấy hỏng.
  Căn cứ: Chỉ ảnh hưởng người kiểm tra chứ không ảnh hưởng người dùng cuối, nhưng cần một vòng riêng của hồ sơ kia để sửa gọn.
  file: `_acceptance/anh-tin-cong-khai/probes/dot-bien.mjs`
  severity: low
  Đề xuất: new-contract

- **Hình dạng 5 (nói quét cả lớp nhưng chỉ có một ca điểm): quét bộ ghi AC-9 nói phủ INSERT/UPDATE/COPY/MERGE × tiền tố schema × nháy, chiều đỏ chỉ có một biến thể**
  Người dùng thấy gì: Phép quét chống ghi khoá ảnh từ chỗ thứ hai mới được thử với một kiểu câu lệnh. Một kiểu viết khác có thể lọt mà không bị báo.
  Căn cứ: Rủi ro chỉ khi có người thêm chỗ ghi mới theo kiểu lạ, và lỗi này không làm mất hay lộ dữ liệu ngay.
  file: `pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
