## Trong hợp đồng

- **--so không kiểm DB nguồn, trái mã thoát 4 ở AC-2**
  file: `pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs:66`
  severity: low
  source: conventions
  AC: AC-2
  detail: AC-2 áp cho cả ba lệnh và xếp tệp «DB khác» vào mã 4. Phép kiểm `sl.db !== db` chỉ nằm trong nhánh `--lui`; đầu tệp cũng chỉ hứa `--lui` từ chối. `--so` với tệp của DB khác vẫn so và thoát 0 hoặc 1, nên đặt sai DATABASE_URL bị báo nhầm thành «tập lệch». Test chỉ thử DB khác với `--lui`. Cần đưa phép kiểm ra ngoài nhánh `--lui`, hoặc ghi rõ ngoại lệ trong hợp đồng.

- **`--so` không kiểm DB nguồn của tệp: tệp của DB khác trả 0 hoặc 1, không trả 4**
  file: `pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs:61`
  severity: low
  source: bugs
  AC: AC-2
  detail: Chốt `sl.db !== db` nằm trong nhánh `--lui`, nên `--so` bỏ qua nó. Nếu DATABASE_URL trỏ nhầm DB, `--so` vẫn so tệp với DB sai. Kết quả là thoát 1 «lech tap sau lui: N» (hỏng bị đọc thành lệch), hoặc thoát 0 khi hai bản giống nhau. AC-2 liệt kê mã 4 «DB khác» chung cho cả ba lệnh và đòi mã thoát phân biệt được các ca. Chú thích đầu tệp thì chỉ hứa `--lui` từ chối, nên cần sửa mã hoặc ghi rõ ngoại lệ trong hợp đồng. Không ca thử nào chạy `--so` với tệp của DB khác.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test mới nằm ngoài mọi lệnh test của CI**
  Người dùng thấy gì: Các ca kiểm của công cụ sao lưu và lùi không chạy tự động trên CI. Sau này ai sửa công cụ có thể làm hỏng mà CI vẫn xanh.
  Căn cứ: Công cụ vẫn chạy đúng hôm nay và lượt chấm có chạy bộ kiểm; rủi ro chỉ ở các lần sửa sau, thêm đường vào CI sau này rẻ.
  file: `pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **E5 hứa một ca mà test không chạy: dòng lạ có sẵn lúc sao lưu rồi lùi**
  Người dùng thấy gì: Bản mô tả kiểm hứa một tình huống (dòng lạ có sẵn trước khi sao lưu) mà bộ kiểm chưa thực sự thử. Công cụ có thể đúng nhưng chưa được chứng minh ở tình huống đó.
  Căn cứ: Không mất dữ liệu và chỉ là khoảng trống bằng chứng ở một ca hiếm; có thể sửa câu chữ hoặc thêm ca sau mà không ảnh hưởng người dùng.
  file: `_acceptance/sao-luu-lui-gan-toa/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Chốt «tệp của DB khác» chỉ so tên DB, không so máy chủ**
  Người dùng thấy gì: Nếu hai máy có cơ sở dữ liệu trùng tên, công cụ coi là một và có thể lùi nhầm bằng tệp của máy kia. Chỉ xảy ra khi người chạy trỏ sai máy mà tên DB lại giống hệt.
  Căn cứ: Hậu quả có thể nặng (tập bị ghi đè theo bản máy khác) nhưng điều kiện hiếm, lệnh chạy có người trông, và hồ sơ áp đã có bước sao lưu và kiểm sau.
  file: `pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion không ghim thông điệp, thiếu đối chứng): SLL-5 tuyên đo «tệp không có thoát 5» nhưng lượt chạy hỏng ở kết nối DB, chưa hề đọc tệp**
  Người dùng thấy gì: Một ca kiểm về tệp không tồn tại thực ra chỉ thử lỗi kết nối, nên chưa chứng minh được công cụ xử lý đúng khi thiếu tệp.
  Căn cứ: Không ảnh hưởng dữ liệu người dùng, chỉ làm bằng chứng yếu; thêm ca kiểm chặt hơn sau này rẻ.
  file: `pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên phủ một ca nhưng không có case): E5 hứa «tập có dòng lạ của luật khác lúc sao lưu vẫn lùi được», itest chỉ cấy dòng lạ SAU lúc sao lưu**
  Người dùng thấy gì: Một tình huống đã hứa trong bản mô tả kiểm (sao lưu khi đã có dòng lạ rồi lùi) chưa có ca thử thật, nên chưa có bằng chứng cho riêng tình huống đó.
  Căn cứ: Chỉ là khoảng trống bằng chứng ở ca hiếm, không gây mất dữ liệu và có thể bổ sung sau.
  file: `_acceptance/sao-luu-lui-gan-toa/evals.yaml`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/sao-luu-lui-gan-toa/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
