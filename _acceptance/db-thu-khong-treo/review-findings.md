## Trong hợp đồng

Không có. Vòng 1 (M5, bdbdb12a0) trả hai lỗi máy và ba lỗi mức vừa. Cả năm đã sửa ở 9590b4fc4 và 5a18a3257. Vòng 2 (M5, 5a18a3257) soát lại, kết luận sửa đúng.
Nguồn: nhánh `cham/dtt-s4-r1` @3e400670 (`cham-m5-0412.md`) và `cham/dtt-s4-r2` @06c0bc845 (`cham-m5-0412-v2.md`).

## Ngoài hợp đồng — người quyết ở Gate 2

Các mục dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi. Người quyết; máy không sửa.

- **Ca đối chứng AC-4 gỡ cùng lúc hai dòng bảo vệ kết nối, nên không biết từng dòng có thật sự cần không (r2)**
  Người dùng thấy gì: Không ai thấy gì: đây là chỗ thiếu của phép thử, không phải của mã chạy. Nếu sau này có người xoá một trong hai dòng, phép thử có thể vẫn xanh. Đọc mã thì dòng chặn sau khi nối gần như thừa, vì kết nối đã được nhớ từ trước khi nối.
  Căn cứ: MSA ghi ở vòng 2, mức thấp, chưa chạy thử từng dòng; GS chuyển thành mục ngoài hợp đồng. Bản đủ vẫn đóng mọi kết nối và không sót DB ở cả hai vòng chấm.
  file: `pipeline/scripts/db-thu-khong-treo.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Còn 12 lỗi mức thấp của vòng 1 chưa sửa (r1)**
  Người dùng thấy gì: Không ai thấy gì. Đây là các chỗ phép thử còn hở hoặc dễ gãy. Ví dụ: đặt `DBV_TRAN_MS=` rỗng thì mất trần giờ; bước chờ cổng máy chủ giả không có trần; AC-5 chỉ quét thư mục cấp đầu.
  Căn cứ: MSA liệt kê ở vòng 1, mức thấp. GS cho để sau (04/12). Không mục nào làm bài đang xanh thành sai.
  file: `pipeline/scripts/db-thu-khong-treo.test.mjs`
  severity: low
  Đề xuất: new-contract

Cụm ngoài vùng phủ: cluster: n-a (không đo được).
