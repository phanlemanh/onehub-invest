## Trong hợp đồng

- **Probe E9 vế (e) thoát 0 khi không có môi giới số xác minh nào, không dựng hồ sơ**
  AC: AC-9
  file: app/tests/danh-sach-moi-gioi-that.ts:265
  severity: low
  source: bugs
  detail: `const xm = (...danhSachMoiGioi(... { contact: "verified", brokers: true }...)).rows[0]; if (!xm) console.log("(e) không có môi giới số xác minh — bỏ dựng hồ sơ")` rồi chạy tiếp và in «DSM-AC-9 đạt», thoát 0. Theo evals.yaml, vế (e) của E9 phải dựng PersonBody cho người đầu danh sách «Sẵn sàng gọi · số xác minh» mà không lỗi. Nếu tập ấy rỗng, chẳng hạn do lọc liên hệ hay phân mức liên hệ bị hỏng, vế (e) bị bỏ qua lặng lẽ mà eval vẫn xanh. Lẽ ra nên thoát 2 hoặc 1 kèm thông điệp, thay vì chỉ in một dòng log.

- **Hình dạng 4 (khẳng định âm một mình): «0 truy vấn tới danh bạ» đếm bằng bẫy pool.query, nhưng bẫy không thấy các câu chạy qua pool.connect(), và không có đối chứng dương**
  AC: AC-7
  file: app/tests/danh-sach-moi-gioi.test.tsx:779
  severity: medium
  source: measurement
  detail: DSM-AC-7 (dòng 776–797) thay `pool.query` bằng một bộ đếm `soTruyVan`, rồi chỉ khẳng định `assert.equal(soTruyVan, 0, "DSM-AC-7 cloud hay DB thiếu bảng vẫn truy vấn")`. Ở people-loc.ts, `danhSachMoiGioi`, `mucLocKhu` và `mucLocDuAn` đều đi qua `khongJit` (dòng 74–90). Hàm này gọi `pool.connect()` rồi chạy `k.query(...)` trên client riêng, nên bẫy đặt trên `pool.query` không bao giờ thấy các câu danh sách và mục lọc đọc parties, party_roles, party_activity_*. Ca này không có đối chứng dương: không có chỗ nào chứng minh bẫy đếm được ít nhất một câu trên đường thường (không VERCEL, có parties). Vì vậy số 0 là điều kiện cần nhưng có thể đúng chỉ vì bẫy không nhìn thấy gì. Nếu cổng cloud hỏng và trang vẫn gọi danhSachMoiGioi, phép đếm vẫn ra 0. Lời hứa «0 truy vấn tới parties, party_roles, registry_aliases, party_activity_*» của E7 vì thế chỉ được chống lưng bởi việc khớp chuỗi «Chỉ ở máy thu».

- **Hình dạng 1 (đo văn bản nguồn thay vì đầu ra): đếm XEP_DIEM_THEO_KHU trong people-loc.ts luôn ra 1, không bắt được biểu thức chép tay thứ hai**
  AC: AC-5
  file: app/tests/danh-sach-moi-gioi.test.tsx:482
  severity: low
  source: measurement
  detail: Dòng 481–482: `assert.equal(src.split(m.XEP_DIEM_THEO_KHU).length - 1, 1, "DSM-AC-5 biểu thức điểm × tỉ lệ phải viết đúng một chỗ")`. Phép này lấy giá trị của chính hằng rồi grep giá trị ấy trong tệp nguồn. Dòng định nghĩa `export const XEP_DIEM_THEO_KHU = "s.potential_score * pv.trong::numeric / nullif(pv.tong, 0)"` đã chứa chuỗi đó đúng một lần, còn mọi chỗ dùng thì gọi tên hằng, không chép lại chuỗi. Kết quả vì thế luôn bằng 1, gần như đúng theo định nghĩa. Một biểu thức điểm × tỉ lệ thứ hai viết khác chữ (khác khoảng trắng hay khác ép kiểu, như bản đột biến ở dòng 494) vẫn qua. Phép đo nhìn văn bản nguồn, không nhìn đầu ra, nên không chứng được lời hứa «people-loc.ts chứa đúng một biểu thức điểm × tỉ lệ» mà E5 nêu.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **chuanHoaLoc nhận mọi asset_nodes.id cho ?project= (cả toà, phân khu), trái luật «giá trị lạ bỏ lọc ấy, không ra danh sách rỗng»**
  Người dùng thấy gì: Nếu ai đó dán vào địa chỉ trang mã của một toà hay phân khu thay vì mã dự án, danh sách báo «Không có người khớp bộ lọc» thay vì bỏ lọc đó. Chọn dự án qua ô lọc trên màn thì không gặp.
  Căn cứ: Chỉ xảy ra khi tự gõ địa chỉ có mã lạ, người dùng bỏ lọc hoặc tải lại là xong, không mất hay lộ dữ liệu.
  file: `app/src/lib/ops/people-loc.ts`
  severity: medium
  Đề xuất: known-limits

- **Badge trạng thái «chưa có số» dùng variant="outline", không theo luật Badge trạng thái -light của ReUI**
  Người dùng thấy gì: Nhãn «chưa có số» trong bảng có kiểu viền khác với hai nhãn kia (số xác minh, số suy ra), nên ba nhãn cùng cột trông không đồng bộ.
  Căn cứ: Chỉ là chênh lệch về hình thức, không ảnh hưởng số liệu hay thao tác, sửa sau cũng rẻ.
  file: `app/src/components/ops/people/people-moi-gioi-table.tsx`
  severity: low
  Đề xuất: wont-fix

- **Lọc «Chưa biết khu» cùng một dự án làm mất lọc dự án mà không báo, còn trang vẫn hiện «Xếp theo điểm theo khu»**
  Người dùng thấy gì: Khi chọn cùng lúc «Chưa biết khu» và một dự án, danh sách và hàng số vẫn hiện toàn bộ người chưa biết khu, không thu hẹp theo dự án. Trang còn ghi nhãn «Xếp theo điểm theo khu» dù thực tế xếp theo điểm thường.
  Căn cứ: Người vận hành có thể tin nhầm danh sách đã lọc theo dự án và chọn sai người để gọi, nhưng chỉ khi chọn đúng tổ hợp hiếm này và bỏ một lọc là thấy khác.
  file: `app/src/lib/ops/people-loc.ts`
  severity: medium
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
