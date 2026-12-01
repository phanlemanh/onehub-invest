## Trong hợp đồng

- **Thẻ ký và evals hứa phủ ca «tin gắn hai căn», nhưng test lại chứng ca đó không thể tồn tại**
  file: `_acceptance/deals-cloud-tai-cham/card-plain.json:4`
  severity: medium
  AC: AC-2
  source: conventions
  detail: card-plain.json (will_do AC-2, coverage_plain i=1 và i=3) và card.html dòng 33/39 nói với Mạnh: «tin gắn một căn, gắn hai căn hay chưa gắn căn đều rơi vào đúng căn» và «Tin gắn hai căn … chỉ thử bằng dữ liệu dựng sẵn». evals.yaml E3 cũng viết rằng đột biến min sang max «đo ở E2 trên fixture». Nhưng app/tests/deals-cloud-tai-cham.test.tsx (before) lại assert lược đồ TỪ CHỐI tin gắn căn thứ hai (property_offers_offer_id_key, UNIQUE 098), và E2 expected cũng ghi «ca tin gắn hai căn không tồn tại». Hệ quả: không bằng chứng nào thử ca từ 2 căn trở lên hay đột biến min sang max, trong khi thẻ Mạnh ký (Cổng Bằng chứng) vẫn khẳng định có thử. Thẻ người ký phải khớp với cái evals thật sự đo. Cần sửa chữ trên thẻ, card.html, contract trục B và E3 cho khớp (ca từ 2 căn loại khỏi phạm vi vì 098), hoặc dựng ca này trên lược đồ đã gỡ 098.

- **Ca E2 bỏ qua crumb mà không báo, và không assert page, so_tin, thứ tự như evals.yaml đã khai**
  file: `app/tests/deals-cloud-tai-cham.test.tsx:186`
  severity: medium
  AC: AC-2
  source: bugs
  detail: Trong test 'CG19-AC-2 danh sách, số tin của căn và crumb…', vòng crumb chạy `for (const id of ["s-0","s-1","sr-1"]) { if (!coNhan.some((r) => r.offer_id === id)) continue; ... }`. Nếu fixture hay ngưỡng đổi làm các tin này mất nhãn, ca vẫn xanh mà không kiểm crumb nào, và không có assert nào chặn trường hợp cả ba lần đều bị bỏ qua. Ca chỉ so `ky.get(t.can)` với `ky.get(id)`; không kiểm `kind`, `page` của trangCuaCan, không kiểm so_tin (comment ghi 'so_tin = 2' cho căn s-1+s-2 nhưng không có assert), không kiểm thứ tự mã đại diện. Trong khi đó expected của E2 trong evals.yaml khai 'getDealsTrang hai tab: số căn, so_tin, thứ tự mã đại diện… khớp mảng viết trước; trangCuaCan của từng tin ra đúng {kind, page, can}'. Test cũng chỉ gọi getDealsTrang cho tab Bán. Bằng chứng E2 có thể xanh mà không chứng được các vế đã khai.

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): E2 tuyên getDealsTrang HAI tab + so_tin + thứ tự + cây vị trí khớp mảng viết trước, test chỉ đo tab Bán, số căn và tính duy nhất**
  file: `app/tests/deals-cloud-tai-cham.test.tsx:418`
  severity: medium
  AC: AC-2
  source: measurement
  detail: Theo evals.yaml E2: «getDealsTrang hai tab: số căn, so_tin, thứ tự mã đại diện, cây vị trí khớp mảng viết trước; trangCuaCan của từng tin ra đúng {kind, page, can}». Ca 'CG19-AC-2 danh sách, số tin của căn và crumb…' chỉ gọi getDealsTrang với kind:'sale' (dòng 420), không có lời gọi tab Cho thuê. Chỉ có hai assert: `trang.tong === canKy.size` và `new Set(canCuaDong).size === canCuaDong.length` (dòng 426–428). Không assert nào trên so_tin (comment dòng 422 ghi «so_tin = 2» nhưng không ghim), thứ tự mã đại diện, hay trang.cay so với mảng viết trước. Không có ma trận viết trước, nên số assert ít hơn số phần tử eval kê.

- **Hình dạng 4 (âm-tính-một-mình, có thể rỗng): vòng crumb `continue` lặng lẽ khi tin không có nhãn, không đối chứng rằng đã kiểm ít nhất một tin**
  file: `app/tests/deals-cloud-tai-cham.test.tsx:429`
  severity: medium
  AC: AC-2
  source: measurement
  detail: `for (const id of ["s-0", "s-1", "sr-1"]) { if (!coNhan.some((r) => r.offer_id === id)) continue; ... }`: tin nào không nằm trong coNhan thì bị bỏ, không có assert. Nếu cả ba không có nhãn trong khoảng 5–50 thì ca vẫn xanh mà không kiểm crumb nào, và không có assert đếm số tin đã kiểm. Lời hứa {kind, page, can} chỉ đo phần `can` qua `ky.get(t.can) === ky.get(id)`; t.kind và t.page không được assert. Tin thuê (r-0) cũng không có trong danh sách crumb, dù eval ghi «của từng tin».

- **Hình dạng 3 (lời hứa là quan hệ «căn nhỏ nhất» nhưng không fixture nào phân biệt được): min property_id không bao giờ bị đo, nhưng E3 khai chiều min sang max «đo ở E2 trên fixture»**
  file: `_acceptance/deals-cloud-tai-cham/evals.yaml:66`
  severity: medium
  AC: AC-2
  source: measurement
  detail: Ca 'CG19-AC-2 khoá căn từng tin đúng căn nhỏ nhất hay chính mã tin' so can_key với khoaKyVong(). Cả hai đều lấy min(property_id), nhưng before() khẳng định lược đồ TỪ CHỐI tin gắn căn thứ hai (`assert.rejects(... /property_offers_offer_id_key/)`, test dòng 360). Vì vậy mọi tin có tối đa một căn, và min/max/any cho cùng kết quả. Expected của E3 lại ghi «Đổi min thành max KHÔNG đỏ được ở đây … chiều đó đo ở E2 trên fixture». E2 không có đột biến min sang max nào, và fixture của nó không thể làm đột biến đó đỏ. Quan hệ «nhỏ nhất» trong tên ca và trong lời E3 không có phép đo nào chống lưng.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe E3/E4 lấy «câu cũ» từ merge-base, nên sau khi gộp main thì thước so tự hỏng hoặc so câu mới với chính nó**
  Người dùng thấy gì: Nếu sau này chấm lại bằng chứng sau khi nhánh đã gộp, phép so số căn cũ với mới có thể xanh rỗng và báo đúng khi thực tế chưa được kiểm. Trang Căn giá tốt vẫn chạy bình thường.
  Căn cứ: Chỉ ảnh hưởng độ tin cậy của lần chấm lại về sau, không làm sai dữ liệu người dùng thấy, và có thể sửa rẻ khi cần chấm lại.
  file: `_acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/6 lỗi rơi vào file không bộ đo nào phủ (_acceptance/deals-cloud-tai-cham/card-plain.json, _acceptance/deals-cloud-tai-cham/evals.yaml) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
