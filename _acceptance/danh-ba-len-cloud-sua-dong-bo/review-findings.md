## Trong hợp đồng

- **khong-gian-upi.test.ts chưa sửa theo 175: CI data-api sẽ đỏ (căn cấy C1 trả 404)**
  AC: AC-7
  file: `data-api/test/khong-gian-upi.test.ts:70`
  severity: high
  source: conventions
  detail: Job `data-api` của CI dựng DB bằng scripts/ci-db-init.mjs, áp mọi tệp trong db/migrations gồm cả 175. Sau 175, `registry_units`, `registry_building_names`, `registry_code_hashes`, `registry_building_listing_counts` là bảng tạo WITH NO DATA và chưa ai gọi lam_tuoi_ban_chieu(). Test cấy toà và căn vào bảng gốc `buildings`/`units` (dòng 63-70) rồi gọi `/v1/properties/<upi>/units/C1`. Route ở data-api/src/routes/properties.ts:337-343 đọc `FROM registry_units WHERE unit_key = $1`; bảng tĩnh không có C1 nên trả 404 và test ghi «PB37 căn không 200». Trước 175 đây là view tính lúc đọc. Diff chỉ sửa properties.test.ts và dong-ba-route.test.ts (thêm lamTuoiTheoToa); tệp này bị bỏ sót, cũng không có trong scripts/ci-bo-qua.json. Lượt chấm E8 trên M5 chỉ chạy bốn tệp (properties-ban-chieu, properties, dong-ba-route, ban-mau-tra-can) nên không bắt được. Cần gọi `lamTuoiTheoToa(sql, [T1, T2, T9], ['node:'+duAnId])` sau khi cấy, cùng khuôn properties.test.ts.
  rationale: AC-7 đòi bộ test DN4 và test data-api xanh sau đổi, test đọc bản chiếu phải gọi lam_tuoi_ban_chieu() sau khi cấy; tệp này không làm vậy nên đỏ.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): E7 nói ma trận DN4 chạy trên bảng đã làm tươi, nhưng itest chỉ đọc view tính v_chieu_* và không gọi lam_tuoi_ban_chieu()**
  AC: AC-7
  file: `pipeline/tests/danh-ba-len-cloud.itest.mjs:31`
  severity: medium
  source: measurement
  detail: Theo evals.yaml, E7 hứa «ma trận view DN4 (luật thắng, L4, mã) xanh sau 175 — test gọi lam_tuoi_ban_chieu() sau khi áp migration». Trong itest, before() gọi `apDanhBaCloud(DB_URL)` không truyền `{ khoa }`, nên không có lượt làm tươi; cả tệp không gọi lam_tuoi_ban_chieu() ở đâu. Dòng `R = await tenTinh(c)` chuyển mọi phép đo sang view tính, tức thân luật: các ca khong-trung-khoa, ma-tran (căn active, căn gộp, mã toà, mã căn, mã dự án), luat-thang, hmac, khoa-vang, l4 và so-tin đều đọc `${R.registry_units}`, `${R.registry_code_hashes}`… mà sau 175 các tên này là v_chieu_units, v_chieu_code_hashes, v_chieu_listing_counts. Ca DN4-AC-9 so cột trên `table_name = '${R.registry_building_listing_counts}'`, tức view v_chieu_listing_counts, không phải bảng registry_building_listing_counts được gửi lên cloud. Vậy E7 đo định nghĩa luật, không đo bốn bảng chiếu tĩnh mà sync-cloud chép và data-api đọc. Mối nối bảng tĩnh = view chỉ dựa vào một ca khop-view của E1, chạy trên dữ liệu bản chép, không có các ca biên đã cấy của ma trận E7 (L4, căn gộp, mã dự án).
  rationale: AC-7 nêu rõ test đọc bản chiếu phải gọi lam_tuoi_ban_chieu() sau khi áp migration thay vì đọc view, mà itest không làm vậy.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **COMMENT của bốn bảng chiếu mất sau lần làm tươi đầu tiên**
  Người dùng thấy gì: Chú thích mô tả bốn bảng danh bạ trong cơ sở dữ liệu sẽ biến mất sau lần làm tươi đầu tiên. Người dùng cuối không thấy gì, chỉ người vận hành đọc cơ sở dữ liệu mới thiếu mô tả.
  Căn cứ: Hậu quả rất nhẹ: không mất dữ liệu, không ảnh hưởng người dùng cuối, và ghi mô tả ở chỗ khác là việc rẻ.
  file: `db/migrations/175_ban_chieu_tinh_san.sql`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
