## Trong hợp đồng

- **pham-vi.mjs (E4) đụng quy ước có sẵn của kit: hồ sơ commit s4-args-rN.json, mà tệp này luôn mang tên nguồn thật lấy từ đường dẫn tệp cũ**
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs:96`
  severity: medium
  AC: AC-4
  source: conventions
  detail: Theo quy ước của kho, tệp tạo phẩm chấm `s4-args-r*.json` được commit vào `_acceptance/<slug>/`: `git ls-files '_acceptance/*/s4-args*'` ra 196 tệp. Tôi chạy `findSourceNames` với `sourceRegistrySeeds` trên 196 tệp ấy thì 189 tệp có tên nguồn thật. Lý do: tệp liệt đường dẫn tệp sẵn có của kho, và những đường dẫn đó còn mang tên thật (đây là nợ cũ). Probe `pham-vi.mjs` lấy danh sách tệp đổi gồm cả tệp chưa track (`git ls-files --others --exclude-standard`). Nó chỉ cho ba tệp trong `DUNG_CHUNG` (PRODUCT-MAP.md, LO-TRINH.html, config.yaml) đo theo kiểu «không thêm lần xuất hiện». Mọi tệp khác trong `_acceptance/<slug>/` bị quét trọn và phải ra 0. Vì vậy tệp tạo phẩm do chính bước S4 sinh ra làm E4 đỏ ở mọi vòng: vòng 1 REJECT đúng vì chuyện này (S03, S01, S06). Hàng này không theo được quy ước commit s4-args như các hồ sơ khác. Commit 77fee6514 phải giữ s4-args-r1.json ngoài kho, và `evidence/m5-ngoai-vong-r1.txt` chỉ xanh sau khi dời tệp đi. Như vậy thước E4 đang đo một tạo phẩm của kit, không đo thay đổi của hàng. Muốn E4 xanh hợp lệ ở vòng sau thì phải đối xử với `s4-args*.json` như nhóm `DUNG_CHUNG` (đếm không tăng so nền) hoặc loại có khai báo. Không được dời tệp bằng tay rồi chạy ngoài vòng.
  rationale: AC-4(c) đòi mọi tệp đổi so nền không chứa tên nguồn thật; tệp s4-args-rN.json mang tên thật nên làm điều kiện này đỏ.

- **pham-vi.mjs (E4) gom cả tệp chưa track rồi quét tên nguồn trên trọn tệp, nên đỏ nhầm vì tạo phẩm chấm s4-args-r*.json; code chưa sửa**
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs:54`
  severity: high
  AC: AC-4
  source: bugs
  detail: Dòng 54 dựng danh sách tệp từ `git diff --name-only <nen>` cộng `git ls-files --others --exclude-standard`. Vì thế mọi tệp chưa track trong cây đều vào danh sách, kể cả tạo phẩm mà bộ chấm sinh ra ngay trong thư mục hồ sơ (`_acceptance/<slug>/s4-args-r1.json`, tệp này không bị gitignore). Tệp đó khớp CHO (`^_acceptance/<slug>/`) nên qua được bước soatTep. Nhưng nó không thuộc DUNG_CHUNG, nên dòng 82 quét trọn nội dung bằng `tenNguon`. Tệp tham số chấm chứa nguyên văn tên nguồn thật, nên probe in `PB21 tên nguồn thật trong …/s4-args-r1.json: S03/S01/S06` và thoát khác 0. Lượt chấm vòng 1 bị REJECT đúng vì chỗ này (evidence-report.md: E4 đỏ, 3 vi phạm), mà không có thay đổi nào của hàng chứa tên nguồn. evidence/m5-ngoai-vong-r1.txt chỉ ra xanh sau khi dời tay s4-args-r1.json ra khỏi thư mục. Code ở HEAD vẫn y nguyên, nên vòng chấm kế (s4-args-r2.json) sẽ lại đỏ giả theo cùng cách. Thước vì thế không phân biệt được rò tên thật với tạo phẩm của chính bộ chấm. Cách sửa: chỉ lấy tệp đã track hoặc đã đổi so với nền (bỏ `ls-files --others`), hoặc loại tường minh tạo phẩm chấm (`s4-args-r*.json`, …) khỏi danh sách trước khi quét.
  rationale: Cùng điều kiện AC-4(c): bộ quét tên nguồn trên mọi tệp đổi ra vi phạm ở vòng chấm, nên AC-4 đang thất bại.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): pham-vi.mjs soatCi kết luận «tệp test rơi về DB :5433 khi CI đặt» và «CI job scripts có PostGIS :5433» bằng regex trên chữ nguồn, không chạy nhánh CI**
  Người dùng thấy gì: Phép kiểm xác nhận việc test chạy thật trên máy chủ kiểm tự động chỉ nhìn chữ trong tệp cấu hình, chưa chạy thử. Nếu cấu hình bị sửa lệch theo cách khó thấy thì phép kiểm vẫn có thể báo xanh.
  Căn cứ: Hậu quả nhẹ vì chỉ làm phép kiểm kém chặt, không mất hay lộ dữ liệu, và máy chủ kiểm tự động sẽ lộ ra khi test thật sự không chạy; sửa sau vẫn rẻ.
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
