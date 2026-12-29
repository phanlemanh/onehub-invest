---
schema_version: 1
feature: Thứ Tư S01 quét đủ 15 trang thay lượt thử một trang; trang 1 ra 0 thẻ thì lượt báo hỏng
slug: s01-quet-them-giua-tuan
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: verified
approved_by: Mạnh
approved_at: 2026-12-29
design_doc: docs/superpowers/specs/2026-12-29-s01-quet-them-giua-tuan-design.md
---

# Acceptance Contract: s01-quet-them-giua-tuan

## Context

Số căn S01 thấy trong 35 ngày xuống 994 (đo 29/12), dưới mức 1.000 Mạnh duyệt. Mỗi tuần thêm khoảng 120 căn mới (ước), cần khoảng 200. Lượt tuần tối
Chủ nhật lần nào cũng đủ 15 trang; thẻ trùng trong một lượt tăng từ 9 lên 29 sau năm tuần, chưa biết vì sao.

Việc này đổi lượt 20:00 thứ Tư từ một trang thành đủ 15 trang. Lịch máy, các ngày khác và lượt Chủ nhật giữ nguyên.

Lượt thử hằng ngày có một lỗi sẵn: nó đọc số «1» trong «page 1» thay cho số thẻ, nên trang 1 có khung thẻ mà không thẻ nào dẫn tới căn thì vẫn
ghi OK; cả 70 dòng OK trong nhật ký đều ghi «1 cards». Vòng này sửa luôn. Trang trống hẳn thì xưa nay đã báo hỏng.

**Chạy từ 30/12 thì sáng 04/01 vẫn có thể hụt mức 1.000** (ước 975–1.070). Bắt đầu 06/01 thì ô «đủ» của S01 đỏ thêm ít nhất tới 11/01.

Hàng nền. Con số đổi: căn S01 thấy trong 35 ngày, từ 994 lên từ 1.000 trở lên sau ba lượt thứ Tư.

Source input: giám sát phán ngày 29/12/2026, chọn lối quét thêm giữa tuần; phiên ZCode giữ S01 xác nhận số.

## Criteria

- AC-1: Given thứ Tư từ ngày bắt đầu trở đi và S01 đang bật, When lịch 20:00 chạy, Then bộ thu danh sách được gọi đúng một lần với trần 15 trang; trước
  đó có một lần nghỉ ngẫu nhiên dưới 30 phút, giữa các trang có nghỉ 2–15 giây, và cửa sổ 19–23 giờ còn hiệu lực, như lượt tuần; lượt xong in một dòng
  số trang và số căn không trùng, dưới 15 trang thì có chữ cảnh báo.
- AC-2: Given ngày khác, thứ Tư trước ngày bắt đầu, hoặc ngày bắt đầu để trống, When lịch chạy, Then lượt vẫn là một trang như bản đang chạy: không
  nghỉ trước, không nghỉ giữa trang, không xét cửa sổ giờ; And nguồn S01 đang tạm dừng thì ngày nào cũng không gọi bộ thu và không nghỉ.
- AC-3: Given trang 1 có khung thẻ mà đếm ra 0 thẻ, trang 1 trống hẳn, hoặc bộ thu đứt giữa chừng, When lượt xong, Then ở mọi ngày lượt thoát khác 0 và sổ
  lượt chạy ghi bước thu hỏng; ca 0 thẻ có chữ «0 thẻ» trong nhật ký; And thứ Tư mà bộ thu không mở trang nào (ngoài cửa sổ giờ hay hết trần ngày) cũng
  vậy, kèm lý do; And số thẻ in ra là số thẻ thật của trang 1.
- AC-4: Given mỗi tuần có thêm lượt thứ Tư, When lệnh kiểm chuẩn đầu ra đọc các bản thu, Then nó xét lượt Chủ nhật y như khi không có lượt thứ Tư: Chủ nhật
  hỏng thì dấu hỏng còn tới Chủ nhật lành kế tiếp; thứ Tư hỏng thì sáng hôm sau có dấu; tuần lành không có dấu và không vượt trần 2 lượt, 600 mục một ngày.
- AC-5: Given các ca kiểm có sẵn đang chạy tệp bọc này, When chạy vào thứ Tư hay ngày thường, Then kết quả như nhau, không ca nào gọi nguồn thật hay ngủ
  thật, và sổ lượt chạy vẫn thấy đúng một bước thu.

## Coverage

Hai trục: ngày chạy × bộ thu trả gì. Số lần đếm từ nhật ký lượt thử (74 dòng) và năm lượt tuần gần nhất.

| Ô | Số lần thật | Ca kiểm |
|---|---|---|
| Ngày thường × có thẻ | 70 dòng OK, đều in sai số thẻ | AC-2, AC-3 |
| Ngày thường × trang 1 có khung, 0 thẻ | 0: mọi bản một trang từ 20/10 tới 28/12 đều đủ 18 căn | AC-3 |
| Mọi ngày × trang 1 trống hẳn | 0 | AC-3: đã báo hỏng, giữ nguyên |
| Ngày thường × đầu ra không có dòng trang 1 | 0 | ngoài phạm vi: giữ cảnh báo, thoát 0 như ca kiểm đã ký |
| Mọi ngày × bộ thu đứt giữa chừng | 0 | AC-3: thoát 1 như cũ; không có bản thu, các trang đã quét mất theo |
| Thứ Tư × đủ 15 trang | lượt tuần 5/5 | AC-1 |
| Thứ Tư × bộ thu tự dừng dưới 15 trang | lượt tuần 0/5 | AC-1: cảnh báo, vẫn giữ bản thu |
| Thứ Tư × trang 1 ra 0 thẻ | chưa có lượt nào | AC-3, AC-4 |
| Lượt thứ Tư chạy bù khi đã sang thứ Năm | 0; máy thu không ngủ | ngoài phạm vi: chạy một trang, tối ấy mất lượt mà không báo; phép đếm ba tuần sẽ thấy thiếu |
| Thứ Tư × ngoài cửa sổ giờ hoặc hết trần ngày | chưa có lượt nào | AC-3 |
| Thứ Tư trước ngày bắt đầu, hoặc ngày bắt đầu trống | chưa có lượt nào | AC-2 |
| Nguồn đang tạm dừng × mọi ngày | 0 | AC-2 |

Ai đọc bản thứ Tư phía sau: bước nạp tối Chủ nhật (nạp mọi bản chưa nạp), lệnh kiểm chuẩn đầu ra, và lượt thu chi tiết chạy tay không ghim danh sách.
Lượt tuần ghim đúng bản danh sách của nó nên không đổi.

## Out of scope

- Nạp bản thu vào DB mỗi đêm: căn mới của thứ Tư vẫn vào DB tối Chủ nhật.
- Thu chi tiết theo danh sách ID; chỉ xét sau ba tuần đo, và cần lời riêng của Mạnh.
- Đổi lịch launchd, trần 15 trang, câu tìm, địa chỉ hay cách truy cập nguồn; đổi mức 1.000 hay cửa sổ 35 ngày.
- Đổi nhãn «Thu thử một trang» trên Ops: tối thứ Tư nhãn này chưa đúng hẳn.
- Tìm nguyên nhân nguồn trả nhiều thẻ trùng hơn.

## Notes

- Tải lên nguồn: thêm 14 trang tìm kiếm mỗi tuần, từ 22 lên 36. Trần đã duyệt 24/12 là 2 lượt và 600 mục một ngày; thứ Tư dùng 1 lượt, khoảng
  250 mục.
- **Đổi một điều đã ký ở ZC36 in giờ từng bước thu:** hồ sơ ấy ghi «0 thẻ thì thoát 0» và so số thẻ in ra với bản cũ. Vòng này đổi hai cảnh đó trong
  phép đo của ZC36; không đổi thì lần chấm lại ZC36 kế tiếp sẽ đỏ.
- Lệnh kiểm chuẩn nhận ra lượt thứ Tư bằng giờ thu: nhiều hơn một trang và bắt đầu 20:00–20:59 thứ Tư. Chạy bù tay lượt tuần đúng khung giờ ấy thì bị nhận
  nhầm; chạy bù vào giờ khác.
- Đo sau khi chạy: `node _acceptance/s01-quet-them-giua-tuan/do-can-moi.mjs` đọc bản thu trên đĩa, in cho từng lượt số căn và số căn mới trong 35 ngày.
  Đủ ba lượt thì báo giám sát; còn dưới 1.000 mới xét thu theo ID.
- Có hiệu lực: launchd chạy tệp ở checkout chính, nên lượt đầu là thứ Tư đầu tiên sau khi gộp và kéo `main`, không sớm hơn ngày bắt đầu ghi trong tệp.
- Lùi: để trống ngày bắt đầu trong tệp bọc, gộp và kéo `main`; lượt thứ Tư về một trang.
- Không có migration, không ghi DB, không đổi cấu hình launchd.
- Làn thi công: phiên ZCode `s02` viết tệp bọc và ca kiểm, LL viết phần lệnh kiểm chuẩn và soát. Không ai chạy với nguồn thật trước lời Mạnh.
- Ngoài-1 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Về sau, nếu phần dùng chung mà các phép kiểm dựa vào bị sửa, kết quả nghiệm thu cũ có thể vẫn được coi là còn đúng. Một lỗi ở lượt thu thứ Tư hay ở dấu báo hỏng khi đó có thể lộ ra muộn. — `_acceptance/s01-quet-them-giua-tuan/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-29, đề xuất S4 known-limits): Phép kiểm cho việc nguồn đang tạm dừng thì không được nghỉ chờ chưa đủ chặt: nó có thể báo đã bắt được lỗi dù thật ra hỏng vì lý do khác. Nếu sau này lỗi ấy xuất hiện, có thể không được phát hiện đúng. — `scripts/s01-giua-tuan.test.mjs`
