## Trong hợp đồng

- **Hàng hạng cấp toà/phân khu trong /ops/deals?building=|?subzone= hiện nhóm so sánh là «phường»**
  file: `app/src/lib/deals-toa.ts:58`
  severity: medium
  AC: AC-6
  source: bugs
  detail: dealsToaSql dùng cotTin(cloud, true) nên rank_level = h.cap, tức 'toa' hoặc 'phan_khu'. Các bộ hiển thị dùng chung chỉ hiểu hai cấp du_an và phường, nên rơi vào nhánh phường: (1) cauHang trong deals-chi-tiet.ts:252 chạy qua dealHang→cauChungMinh và in «So với N căn cùng phường», hiện ở DealBody trong DealSheet; (2) nhanThuoc (deals-chi-tiet.ts:288) in «Thước phường»; (3) ô hạng ở deals-cells.tsx:41 in tên phường của tin (d.phuong) làm tên nhóm. Thực tế N là số căn cùng toà hay cùng phân khu, nên chính màn của CG11 hiện câu chứng minh sai nhóm. Ngoài ra dòng cấp phan_khu có ly_do 'toa-duoi-10' vẫn được đưa qua chuLyDo, hàm này chỉ viết cho lý do cấp phường. Cần nhánh riêng cho level 'toa' và 'phan_khu' (tên toà, phân khu lấy từ getDealsToa) ở cả ba chỗ.
  rationale: AC-6 đòi câu «So với N căn cùng toà <tên toà> …» và câu lùi nêu phân khu; finding nói câu chứng minh hạng cấp toà/phân khu in «cùng phường», làm AC-6 (và nhãn «Hạng cấp toà» của AC-10) không đạt ở đường hiển thị này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lỗi DB khi đọc tên toà/phân khu nằm ngoài RegionError: cả trang lỗi thay vì khối lỗi có Thử lại**
  Người dùng thấy gì: Khi cơ sở dữ liệu gặp sự cố thoáng qua, cả trang danh sách căn theo toà báo lỗi thay vì chỉ một khối lỗi có nút Thử lại. Người dùng tải lại trang là xem được.
  Căn cứ: Chỉ xảy ra khi hạ tầng trục trặc, không mất hay sai dữ liệu, và tải lại trang là khắc phục được.
  file: `app/src/app/ops/deals/page.tsx`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — assertion âm tính một mình: đột biến «chia nhóm theo tầng» (CG11-AC-3) không ghim thông điệp hay mã tin**
  Người dùng thấy gì: Phép kiểm xác nhận tầng không làm đổi nhóm so sánh còn lỏng. Nếu có lệch khác trong nhóm thì ca vẫn xanh, nhưng người dùng không thấy gì khác đi.
  Căn cứ: Chỉ là phép kiểm chưa chặt, không ảnh hưởng số liệu người dùng thấy, sửa sau vẫn rẻ.
  file: `pipeline/scripts/gia-tot-toa.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc: bảng offer_price_rank_toa ba cột và dòng hạng chèn tay cho ô building_ranked (CG11-AC-5)**
  Người dùng thấy gì: Ca kiểm số «có hạng cấp toà» dùng dữ liệu mẫu viết tay nên chưa chứng minh riêng nó khớp dòng do bộ chấm thật tạo ra. Con số thật chỉ được kiểm khi đo trên máy thu.
  Căn cứ: Vòng ghi rồi đọc trên dữ liệu thật đã được kiểm ở bước đo máy thu, nên rủi ro con số sai trên màn thấp.
  file: `pipeline/tests/so-moc-s03.itest.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/4 lỗi rơi vào file không bộ đo nào phủ (app/src/lib/deals-toa.ts, app/src/app/ops/deals/page.tsx) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
