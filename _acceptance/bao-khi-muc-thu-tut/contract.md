---
schema_version: 1
feature: Một mục thu của S06 tụt hẳn so với những lượt trước thì có cảnh báo, dù nguồn vẫn chạy và lượt thu vẫn báo xong
slug: bao-khi-muc-thu-tut
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: approved
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2027-01-02-bao-khi-muc-thu-tut-design.md
lo_trinh_ma: HT121
---

# Acceptance Contract: bao-khi-muc-thu-tut

## Context

Ngày 29/12 hai mục tin thuê Hà Nội của S06 mất khoảng 7.000 tin nhà đất và 3.900 tin căn hộ mà lượt thu vẫn báo xong; một ngày sau mới có người thấy. ZC43 S06 trang hỏng không mất cả mục đã làm mục dừng giữa chừng
phải báo hỏng. Hàng này lo phần còn lại: nguồn trả lời bình thường mà thiếu tin.

Ngưỡng Mạnh duyệt 02/01/2027 (Hỏi-1): báo khi một mục còn dưới 70% số cao nhất của bốn lượt trước. Áp ngược lên 88 lượt thường từ 15/11 tới 28/12 (44 ngày đều thu trọn, không ngày nào máy tắt): 0 lần báo oan; sự cố
29/12 mở ngay ở lượt đầu. Bảng so các ngưỡng: design §2.

Hàng nền, miễn số trên màn. Source input: giám sát giao 02/01/2027 (HT121), theo audit lộ trình lần 10.

## Criteria

- AC-1: Given nhật ký của các lượt S06 hằng ngày, When bộ đẩy cảnh báo đọc nó, Then lấy đúng số tin của từng mục, không sót và không nhầm vùng; tách đúng từng lượt theo thứ tự;
  lượt đang chạy thì chưa đọc, xong mới đọc trọn.
- AC-2: Given một mục có số cao nhất trong tối đa bốn lượt trước từ 200 tin, When lượt vừa xong còn dưới 70% số ấy, Then một cảnh báo mở, nêu tên mục, số trước và số nay; đúng 70%
  thì không mở; nhiều mục cùng tụt thì chung một cảnh báo; có thêm mục tụt ở lượt sau thì nhắc ngay.
- AC-3: Given cảnh báo đang mở, When các lượt sau vẫn hụt, Then nó giữ mở dù số hụt đứng yên hay nhích lên; chỉ đóng khi mọi mục đã nêu về từ 70% số trước khi tụt.
- AC-4: Given 97 lượt thật từ 15/11 tới sáng 02/01, When phát lại theo thứ tự, Then không cảnh báo nào mở trong 88 lượt trước 29/12; đúng một cảnh báo mở ở lượt 05:35 ngày 29/12
  với hai mục thuê Hà Nội (7.468 còn 150, 3.955 còn 50) và còn mở tới lượt cuối; thêm một lượt đủ thì đóng.
- AC-5: Given bộ đẩy chưa có số nào của S06 (mới gộp, mất tệp trạng thái, hay ngay sau khi máy khởi động lại), When xét lần đầu, Then nó dựng lại nền từ nhật ký cũ: gộp giữa sự cố vẫn
  mở với nền 7.468 và 3.955; cảnh báo đang mở không bị đóng nhầm.
- AC-6: Given một lượt thiếu số, When xét, Then lượt dừng trước bước nạp thì mục vắng không mở và không đóng gì; lượt đã tới bước nạp mà mục của vùng đang bật vắng thì tính là 0 tin; vùng đã
  tắt thì thôi xét; nguồn tạm dừng thì không đổi gì. Lượt báo xong mà không có dòng số nào, không phải vì tạm dừng, thì bộ đẩy ghi một dòng WARN.
- AC-7: Given một mục có dòng nhận mức mới, When xét, Then mọi số trước ngày nhận bị bỏ và cảnh báo của mục ấy thôi giữ; tụt lần nữa sau đó vẫn mở; mất tệp trạng thái vẫn cho cùng
  kết quả; dòng nhận thiếu mục, ngày hay lý do thì phép kiểm đỏ.
- AC-8: Given các cảnh báo đang có, When thêm cảnh báo này, Then mọi cảnh báo cũ mở, nhắc, đóng và viết chữ như trước, không phép đo đã ký nào bị sửa; gói tin mới được kho nhận chấp
  nhận và không có tên nguồn thật; thêm không quá một giây mỗi lượt đẩy.

## Coverage

| Trục | Giá trị | Số đếm thật | AC |
|---|---|---|---|
| Mục | 16 mục có nền từ 200 tin · 8 mục dưới 200 | 97 lượt | AC-2, AC-4 |
| Số so nền | dưới · đúng bằng · trên ngưỡng | 9 lượt dưới; thấp nhất khi thường 86,9% | AC-2, AC-4 |
| Sau khi mở | hụt tiếp · nhích lên · thêm mục · về đủ | 8 lượt hụt tiếp, có lượt nhích lên 1.350 | AC-2, AC-3, AC-4 |
| Lượt | đủ số mọi mục đang bật · cắt giữa chừng · không có dòng số | 96 · 1 (30/12, còn năm mục) · chưa có ca nào | AC-1, AC-6 |
| Trạng thái | có · chưa từng có · mất · máy vừa khởi động lại | máy khởi động lại 17/12 và 30/12 | AC-5 |
| Mức đổi thật | nhận mức mới · chưa nhận · vùng bị tắt | chưa có ca nào | AC-3, AC-6, AC-7 |
| Ai đọc phía sau | người nhận cảnh báo · bộ đẩy báo xuống điện thoại của HT111 | hai bên | AC-2, AC-8 |

## Đường đo

- Trên máy thu, chế độ chạy thử của bộ đẩy in nền và số mới nhất của từng mục; so với nhật ký của lượt ấy thì bằng nhau. AC-1 bảo đảm.
- Trong 14 ngày đầu: đếm số lần cảnh báo này mở và lý do từng lần, ghi vào sổ của mốc MSD5.

## Out of scope

- Chấm chuẩn hằng ngày theo mức cố định: HT133 sàn tin thuê S06 ở ô đủ.
- Các nguồn khác S06: S08 và S10 đã so bốn lượt trước trong chuẩn đầu ra; S01, S03, S05 chưa có số theo mục trong nhật ký.
- Sửa nguyên nhân làm mục tụt, hay tự thu lại.
- Tụt chậm qua nhiều tuần: mỗi lượt vẫn trên 70% bốn lượt trước nên không báo.
- Lượt quét chạy tay ngoài lịch: số của nó không vào nhật ký của job.
- Ba mục TP.HCM đang ở trần 10.500 tin của lượt quét: nguồn mất tin mà còn trên trần thì số không đổi, không ai thấy.

## Notes

- Cảnh báo mở khoảng 5 phút sau khi cả lượt hằng ngày xong, tức khoảng một giờ sau khi lượt bắt đầu.
- Lượt dừng giữa chừng vì nguồn từ chối thì cảnh báo job hỏng đã có cũng mở; hai cảnh báo cùng lúc là đúng, một cái nói lượt hỏng, một cái nói mục nào thiếu.
- S06 chuyển sang thu qua hàng việc thì nhật ký này hết dòng số; lúc ấy chỉ còn dòng WARN ở AC-6 và không tới người. Hàng chuyển S06 phải nối lại bộ đọc.
- Cảnh báo đóng sau hai nhịp đẩy liền, tức chậm thêm khoảng 5 phút; nhắc sáu giờ một lần, theo luật chung của bộ đẩy.
- Viết mã sau khi HT130 chừa bộ nhớ đồng bộ (sửa cùng bốn tệp) và ZC43 (thêm dòng tin hỏng, mục dở vào nhật ký) vào main.
