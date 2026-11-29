# Review findings: the-luat-s09-theo-mau-bam

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đảo luật S09 hứa giữ nút và rule_id để truy, nhưng lượt dựng đêm kế tiếp xoá cả hai**
  Người dùng thấy gì: Sau khi đảo một luật nối dự án, dấu vết nút cũ chỉ còn tới đêm chạy kế tiếp rồi mất. Người duyệt muốn truy lại luật đã đảo sẽ không còn thấy nút nào.
  Căn cứ: Không mất dữ liệu chính, chỉ mất dấu vết phục vụ truy xét sau khi đảo; đảo luật hiếm và còn thẻ ghi lại cặp, sửa có thể để sau.
  file: `pipeline/noi-du-an-s09-luat.mjs`
  severity: medium
  Đề xuất: known-limits

- **Lệnh đảo trả thẻ về pending theo mau_bam mà không lọc tiền tố thẻ luật S09**
  Người dùng thấy gì: Lệnh đảo luật S09 về lý thuyết có thể đưa nhầm thẻ duyệt của nguồn khác về trạng thái chờ, nhưng chỉ khi hai thẻ có đúng cùng một dãy cặp.
  Căn cứ: Khả năng xảy ra gần như bằng không và nếu có thì người duyệt chỉ cần duyệt lại thẻ, không mất dữ liệu.
  file: `pipeline/noi-du-an-s09-luat.mjs`
  severity: low
  Đề xuất: wont-fix

- **Docstring apTheLuat S09 nói trả khongDoi khi thẻ không còn cặp nào, nhưng mã lại ném bam-lech**
  Người dùng thấy gì: Khi thẻ không còn cặp nào, lệnh áp báo lỗi thay vì báo không có gì thay đổi như tài liệu mô tả. Người chạy lệnh thấy kết quả khác lời mô tả nhưng không có dữ liệu nào bị ghi.
  Căn cứ: Không ghi gì vào dữ liệu và chỉ gặp ở ca hiếm; chỉ cần sửa chữ mô tả, rất rẻ.
  file: `pipeline/noi-du-an-s09-luat.mjs`
  severity: low
  Đề xuất: wont-fix

- **Thẻ luật S09 từng bị hoãn mà lại thành thẻ hiện tại thì kẹt ở deferred, hàng chờ không còn thẻ pending nào**
  Người dùng thấy gì: Trong một số chuỗi thay đổi dự án, thẻ luật cần duyệt có thể bị hoãn và không còn thẻ nào trong hàng chờ, dù vẫn còn dự án chưa nối. Người duyệt sẽ không thấy việc cần làm và dự án đó nằm im.
  Căn cứ: Lỗi im lặng làm dự án kẹt chưa nối mà không ai biết, nhưng cần chuỗi thay đổi đặc biệt mới xảy ra và không mất dữ liệu; nên gom vào một hàng sửa riêng.
  file: `pipeline/lib/s09-dung.mjs`
  severity: medium
  Đề xuất: new-contract

- **JSDoc của apTheLuatS09 hứa trả khongDoi khi thẻ không còn cặp nào, nhưng mã lại ném bam-lech**
  Người dùng thấy gì: Tài liệu của lệnh áp luật nói sẽ báo không đổi khi thẻ hết cặp, nhưng thực tế báo lỗi. Người dựa vào tài liệu có thể gặp lỗi bất ngờ ở ca hiếm.
  Căn cứ: Hậu quả nhẹ, không ghi dữ liệu, chỉ gặp khi áp lại thẻ đã hết cặp; sửa chữ mô tả là đủ.
  file: `pipeline/noi-du-an-s09-luat.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 3: lời hứa QUAN HỆ «M = C − F» được đo bằng một hằng đẳng thức trên cùng một mảng, nên ô này không bao giờ đỏ**
  Người dùng thấy gì: Một phép kiểm số đếm thẻ luật luôn báo đạt, nên nếu số thẻ mới bị ghi lệch thì ô kiểm này không phát hiện. Người dùng cuối không thấy gì khác biệt.
  Căn cứ: Chỉ làm bằng chứng nghiệm thu yếu hơn vẻ ngoài, không ảnh hưởng dữ liệu; các phép đo khác còn bắt được.
  file: `_acceptance/the-luat-s09-theo-mau-bam/probes/that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: ma trận tuyên quét «4 luật × 3 cặp» nhưng hai hàng luật suy biến, không đo trạng thái nào khác**
  Người dùng thấy gì: Bộ kiểm thử nói thử bốn trạng thái luật nhưng thực tế chỉ thử hai, nên việc hợp hai luật cùng phủ chưa được kiểm. Nếu có lỗi ở đó, nó có thể lọt qua.
  Căn cứ: Chưa có lỗi thật, chỉ là phần chưa được kiểm; hiện chưa có luật S09 nào, bổ sung ca kiểm sau không tốn kém.
  file: `pipeline/lib/s09-danh-ba-can.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: E3 hứa đầu ra CLI «--the in dòng cuối băm: <64 hex>» nhưng phép đo chỉ đọc giá trị hàm trả về**
  Người dùng thấy gì: Phép kiểm không chạy lệnh thật nên chưa xác nhận dòng băm in ra đúng ở cuối. Nếu dòng in sai, người áp luật sẽ lấy nhầm băm.
  Căn cứ: Người áp thấy ngay băm sai và lệnh áp từ chối băm lệch nên không hỏng dữ liệu; thử lại được.
  file: `pipeline/scripts/noi-du-an-s09-luat.itest.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
