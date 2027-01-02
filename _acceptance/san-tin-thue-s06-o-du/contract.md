---
schema_version: 1
feature: Ô «đủ» của S06 có mức sàn cho tin thuê từng thành phố, nên mất tin thuê thì ô ấy lệch thay vì vẫn đạt
slug: san-tin-thue-s06-o-du
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, config]
status: approved
approved_by: Mạnh
approved_at: 2027-01-02
design_doc: docs/superpowers/specs/2027-01-02-san-tin-thue-s06-o-du-design.md
lo_trinh_ma: HT133
---

# Acceptance Contract: san-tin-thue-s06-o-du

## Context

Hôm nay ô «đủ» của S06 chỉ đòi 5 vùng và 25.000 tin bán. Từ 29/12 tin thuê Hà Nội mất khoảng 7.000 tin mỗi lượt mà ô ấy vẫn đạt. Thước của mốc MSD1 (đạt bốn
chuẩn bảy ngày liền) đọc ô này, nên mốc có thể ghi đạt trên dữ liệu thiếu.

Năm mức đề nghị, chờ Mạnh duyệt ở Hỏi-1: Hà Nội 3.500 · TP.HCM 7.000 (nhà đất) và 7.000 (căn hộ) · Đà Nẵng 2.000 · Bình Dương 2.200. Áp ngược lên 88 lượt thường từ
15/11 tới 28/12 (44 ngày đều thu trọn, không ngày nào máy tắt): 0 lượt báo oan; cả 9 lượt của sự cố đều bị bắt. Cách đo và bảng so các mức: design §2, §3.

Hàng nền, miễn số trên màn. Source input: giám sát giao 02/01/2027 (HT133), theo audit lộ trình lần 10.

## Criteria

- AC-1: Given các bản thu S06 đã lưu, When đo tin thuê của một mục, Then số đo là số tin của mục ấy ở lượt quét đủ mới nhất của thành phố, đúng bằng số nhật ký quét
  ghi cho lượt ấy. Lượt quét đủ là mọi bản thu S06 trừ bản thu đuôi (ghi chú bắt đầu `thu-duoi`) và bản số người bán (có `hienSo`). Ghi chú có thêm chữ về tin hỏng hay mục dở
  vẫn đọc đúng số.
- AC-2: Given mức đã duyệt, When số đo của một mục thấp hơn mức, Then ô «đủ» của S06 lệch, nêu tên thành phố, mục, số đo và mức; bằng mức thì đạt; các mục khác của S06 vẫn
  được xét và in như thường.
- AC-3: Given một thành phố chưa có lượt quét đủ nào, hay lượt mới nhất không ghi số cho mục ấy, hay lượt mới nhất đã quá hạn tươi 36 giờ của S06, When xét, Then thước ấy là
  «không đo được» và ô «đủ» không đạt. Hai ca đầu lưu số rỗng, không lùi về lượt trước và không thành 0; ca quá hạn giữ số và giờ của lượt, theo luật đang có.
- AC-4: Given số tin từng mục của 97 lượt thật từ 15/11 tới sáng 02/01, When nạp lần lượt vào DB rồi đo sau mỗi lượt, Then 88 lượt trước 29/12 không thước tin thuê nào lệch; cả 9 lượt
  từ 29/12 đều lệch ở Hà Nội và không thước nào ngoài Hà Nội lệch; đo lúc 11:00 ngày 29/12 đã lệch.
- AC-5: Given tệp mức chuẩn của kho, When đọc năm mức mới, Then mỗi mức bằng đúng số Mạnh duyệt ở Cổng Phạm vi của hồ sơ này và ghi lời duyệt; bỏ lời duyệt của một mức thì thước ấy thành
  «chưa khai chuẩn». Mọi mức cũ của mọi nguồn giữ nguyên từng số.
- AC-6: Given dòng đo đã lưu có năm thước mới, When mở phần số thu theo ngày của S06 trên Ops, Then năm thước hiện bằng tên tiếng Việt có tên thành phố, không hiện tên kỹ thuật; đường
  «đủ» của S06 vẫn là tin bán trong 36 giờ, kể cả khi một mức tin thuê bị thiếu hay sai khuôn; dòng lưu trước ngày gộp vẫn đọc được.
- AC-7: Given cùng DB và cùng giờ, When so kết quả trước và sau thay đổi, Then mọi ô của mọi nguồn khác và ba ô còn lại của S06 giống hệt; lệnh vẫn chỉ đọc và câu đo xong dưới 30 giây trên bản chép
  DB máy thu (câu đo bị cắt ở 60 giây).

## Coverage

| Trục | Giá trị | Số đếm thật | AC |
|---|---|---|---|
| Thành phố × mục thuê | Hà Nội, TP.HCM (hai mục), Đà Nẵng, Bình Dương | 97 lượt mỗi mục, trừ một lượt đứt 30/12 | AC-1, AC-2, AC-4 |
| | Hải Phòng, Khánh Hoà | 0 tới 10 tin mỗi lượt | ngoài phạm vi, vì số quá nhỏ |
| Loại bản thu S06 | quét đủ · đuôi · số người bán | ba loại cùng nguồn trong mã thu | AC-1 |
| Số so mức | dưới · bằng · trên | 9 lượt dưới, 88 lượt trên | AC-2, AC-4 |
| Thiếu số | quá hạn tươi · mục vắng trong ghi chú · chưa có bản nào | chưa có ca nào trong DB; lượt đứt 30/12 không được nạp | AC-3 |
| Ghi chú của bản thu | dạng hôm nay · dạng sau ZC43 (bỏ tin hỏng, mục dở) | 97 · chưa có lượt nào | AC-1 |
| Lời duyệt | có · thiếu | năm mức | AC-5 |
| Bên đọc số đo | lệnh kiểm · dòng lưu mỗi ngày · phần số thu theo ngày trên Ops | ba bên | AC-2, AC-6, AC-7 |

## Đường đo

- Số đổi: số thước tin thuê trong ô «đủ» của S06, từ 0 lên 5. Lệnh trên máy thu: `node scripts/chuan-dau-ra/chuan-dau-ra.mjs`, dòng S06.
- Ngày đầu sau khi gộp: so năm số đo trong dòng lưu lúc 11:00 với nhật ký quét của lượt sáng ấy, phải bằng nhau. AC-1 bảo đảm.

## Out of scope

- Báo ngay sau một lượt thu hụt, và hụt nhỏ hơn mức sàn: HT121 báo khi một mục thu tụt hẳn.
- Sàn tin bán theo từng thành phố: hôm nay mất trọn tin bán Đà Nẵng (khoảng 2.700) thì tổng vẫn trên 25.000 nên ô vẫn đạt.
- Mức cho Hải Phòng và Khánh Hoà: gần như không có tin thuê.
- Sửa nguyên nhân mất tin thuê Hà Nội: ZC43 S06 trang hỏng không mất cả mục.
- Tính lại các ngày đã lưu trước ngày gộp.
- Lượt sáng hỏng trọn: không có bản mới nên ô đọc lượt chiều hôm trước, còn trong 36 giờ thì vẫn theo số ấy. Cảnh báo job hỏng đã có lo ca này.
- Mục dở mà số vẫn trên mức: ô vẫn đạt; lượt ấy đã báo hỏng theo ZC43.

## Notes

- Bật mức sau khi ZC43 có một lượt đủ, sớm nhất sáng 04/01. Nếu Hà Nội chưa hồi sau ZC43 thì ô ghi lệch ngay ngày đầu và mốc MSD1 chưa bắt đầu đếm bảy ngày; đó là đúng việc ô
  này phải làm. Hạn có hiệu lực: trước 11:00 ngày 16/01.
- Sửa phép đo đã ký ở ba việc khác, xin duyệt ở Hỏi-2: BT21 lệnh kiểm chuẩn đầu ra từng nguồn, C2 ghi chỉ số thu thập mỗi đêm, BT34 biểu đồ số thu theo ngày. Từng chỗ sửa: design §4.
- Ở BT34 chỉ phép đo đổi, hình biểu đồ không đổi; dòng chữ dưới hình S06 dài thêm năm số tin thuê, nên phép nhìn bằng mắt của BT34 phải chạy lại một lần.
- Ghim lại chung một lượt, một đêm: BT21, C2, BT34, và BT36 sửa phép đo E11 (không đổi phép đo, chỉ chung vùng). Cả lượt khoảng 95 phút trên máy thu, cần khoá máy vì ba hồ sơ có phép đo chạy trên dữ liệu thật.
- Lượt quét tay có giới hạn số trang mà đem nạp thì số nhỏ và ô lệch oan tới lượt sau.
- Nguồn có thể co lại trong dịp Tết; chưa có số năm trước để so. Lệch vì mùa thì hạ mức bằng một PR, cần lời Mạnh.
- S06 chuyển sang thu qua hàng việc mà ghi chú đổi khuôn thì thước ra «không đo được», không lặng lẽ đạt.
