# Review findings — s06-duoi-test-chap-chon, vòng 1 (S4-r1)

Soát bởi một tác tử chỉ đọc, ngữ cảnh mới, trên M5 (làn tay theo phán của GS 05/12), trên bản clone `--shared` ở HEAD 9a97ec14a,
không DATABASE_URL, không DB, không mạng.

## Trong hợp đồng

Không có lỗi. Đã kiểm:

- Diff trong `pipeline/` chỉ chạm `pipeline/scripts/collect-s06-duoi.test.mjs`; bộ thu `pipeline/collect-s06-duoi.mjs` không đổi;
  blob cũ 4cf355a0d khớp dòng index của diff nên E3 đo đúng bản trước sửa.
- Test không còn phụ thuộc số ngẫu nhiên hay múi giờ: ép `Math.random` = 0; 0,25; 0,5; 0,75; 0,9999999 đều 56 pass · 0 fail · 5
  skipped; `TZ=Pacific/Kiritimati` xanh.
- Ca có tên đỏ khi phá đúng nhánh bộ thu: bỏ lần lùi, lùi hằng 1500 ms, thử lại cả khi 429/403, lùi cả trước lần ném thứ ba, bỏ
  nghỉ trước lời gọi — mỗi cấy đều làm ít nhất một ca có tên đỏ; bản sửa test không che lỗi thật của bộ thu.
- Ép 0,5 qua `--import data:` có tác dụng trong tiến trình con (bản cũ ra dãy `[3000,1500,3000,3000,3000]`), cùng cơ chế lỗi CI
  #702. «Lặp 30 lần» không đổi hạt ngẫu nhiên — hợp đồng đã khai AC-1 chỉ đo hồi quy tổng ca.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Cờ vuaGoi có thể đếm nhầm lần lùi khi một ca gọi lấy trang hai lần trên cùng nguồn giả**
  Người dùng thấy gì: Hôm nay không ai thấy gì; nếu sau này thêm ca lấy trang 1 rồi trang 2 trên cùng nguồn giả và đếm lùi bằng `luiThuLai`, lần nghỉ trước lời đầu của trang 2 sẽ bị tính là một lần lùi, test đỏ oan.
  Căn cứ: `pipeline/scripts/collect-s06-duoi.test.mjs:173-187` — cờ `vuaGoi` chỉ xoá trong `sleep`; mọi chỗ dùng `luiThuLai` hiện chỉ gọi lấy trang một lần (dòng 199, 213, 223, 227). Chỉ đọc mã, chưa chạy kịch bản.
  file: `pipeline/scripts/collect-s06-duoi.test.mjs`
  severity: low
  Đề xuất: known-limits
