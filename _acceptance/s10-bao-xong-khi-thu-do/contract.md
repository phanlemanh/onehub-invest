---
schema_version: 1
feature: Lượt thu bảng hàng S10 chỉ được báo thành công khi trình duyệt đã đi hết danh sách dự án và ghi dòng báo xong; dừng giữa chừng mà thoát 0 thì tính là hỏng
slug: s10-bao-xong-khi-thu-do
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: machine-cleared
approved_by: Mạnh
approved_at: 2026-12-27
---

# Acceptance Contract: s10-bao-xong-khi-thu-do

## Context

Bộ thu S10 giao việc cho một script chạy trong trình duyệt. Đi hết danh sách dự án thì script ghi một dòng báo xong kèm số dự án đã duyệt.
Bộ thu đọc được dòng ấy (`docKetQua` trả `xong`) nhưng không xét, chỉ nhìn mã thoát. Thử 26/12: script thoát 0 sau 1 trên 120 dự án thì
bản thu vẫn được nhận và số dự án hỏng ghi 0. Kiểm nội dung bản thu của ZC37 không bắt được ca này, vì phần đã thu là bản tốt.

Chưa thấy xảy ra thật. Năm lượt của bộ thu này trên máy thu (10/12 tới 21/12): bốn lượt thoát 0 với 236 tới 243 bảng, một lượt đứt ở 116
bảng với mã 1 nên bị chặn đúng. Hàng nền: không con số nào trên màn đổi.

Source input: bảng dạng hỏng của ZC37 lịch thu ngoài kho vào kho và sổ; giám sát cấp mã ZC39 ngày 26/12/2026. Làn zk viết mã, LL soát.

## Criteria

- AC-1: Given script trình duyệt thoát 0 mà chưa đi hết danh sách (không có dòng báo xong, hoặc dòng báo xong ghi số dự án đã duyệt ít hơn
  số dự án của lượt, dù chỉ thiếu một), When lượt lịch S10 chạy, Then bộ thu thoát khác 0 với lý do «dừng giữa chừng», phần đã thu vẫn nằm
  trong bản thu, lịch không nạp bản ấy vào DB, và sổ lượt chạy ghi «hỏng» ở bước thu. «Đã duyệt» là số dự án vòng lặp đã đi qua, kể cả dự
  án hỏng; «số dự án của lượt» là độ dài danh sách sau khi áp trần, nên lượt chạy đúng trần không bị tính là dở.
- AC-2: Given script đi hết danh sách, kể cả khi có vài dự án hỏng, When lượt lịch S10 chạy, Then thoát 0, nạp và ghi sổ như trước vòng này;
  bốn đường hỏng đã có (mất đăng nhập, bị chặn, xác minh người, lỗi khác) giữ nguyên mã thoát và lý do.
- AC-3: Given phần mã của vòng, When liệt kê tệp đổi, Then chỉ có bộ thu S10 và test của nó. Không đổi nhịp nghỉ, trần, câu hỏi gửi nguồn,
  khuôn bản ghi, tệp bọc lịch hay migration.

## Coverage

Hai trục: script thoát thế nào × script để lại gì. Số đếm từ manifest của năm lượt S10 trên máy thu, 27/12.

| Ô | Số lượt thật | Ca kiểm |
|---|---|---|
| Thoát 0 × có dòng báo xong, đủ dự án | 4 | AC-2 |
| Thoát 0 × có dòng báo xong, 3 hay 4 dự án hỏng | cả 4 lượt trên | AC-2 |
| Thoát 0 × không có dòng báo xong | 0 | AC-1 |
| Thoát 0 × báo xong nhưng thiếu dự án | 0 | AC-1 |
| Thoát 0 × không có tệp kết quả | 0 | đã báo hỏng từ trước vòng, nhưng lý do là lỗi đọc tệp; AC-2 giữ mã khác 0 |
| Thoát 0 × lượt có trần số dự án, đủ trần | 0 (lịch không đặt trần) | AC-2 |
| Thoát khác 0 × đã thu một phần | 1 (14/12, 116 bảng) | AC-2 |
| Thoát 0 × trang không liệt kê dự án nào | 0 | ngoài phạm vi: ZC37 đã từ chối nạp bản rỗng |

Ai đọc đầu ra này phía sau: tệp bọc lịch S10 (dừng trước bước nạp khi bước thu hỏng, ZC37), sổ lượt chạy và trang lượt chạy trên Ops.

## Out of scope

- Tự chạy lại phần còn thiếu trong cùng ngày: lượt hỏng thì lượt tuần sau thu lại, hoặc người chạy tay.
- Nạp phần đã thu của lượt dở vào DB: phần ấy nằm trong bản thu, không vào DB.
- Số dự án hỏng bao nhiêu thì cả lượt tính là hỏng: giữ như hiện nay, chỉ ghi số.

## Notes

- Bộ thu chạy từ bản dựng `collector/dist`. Sau khi gộp phải dựng lại, đó là một lời giao riêng cho phiên thu; chưa dựng thì máy thu còn
  chạy bản cũ.
- Kiểm sau khi áp: mã băm bộ thu S10 trong `collector/dist` bằng bản dựng từ sha đã gộp (dấu duy nhất phân biệt bản mới với bản cũ khi lượt
  lành); rồi lượt S10 kế tiếp vẫn thoát 0, số bảng không thấp hơn 230.
- Lời duyệt ở Cổng Phạm vi, Mạnh gõ 06:06 ngày 27/12/2026, nguyên văn: «/acceptance-gate:approve s10-bao-xong-khi-thu-do duyệt».
- Ngoài-1 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Sau này nếu có người sửa phần lịch chạy, hệ thống có thể vẫn coi kết quả kiểm cũ là còn đúng. Lượt thu dở khi đó có thể bị xử lý sai mà không ai được nhắc kiểm lại. — `_acceptance/s10-bao-xong-khi-thu-do/evals.yaml`
- Ngoài-2 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Hồ sơ nói đã chứng minh phép kiểm sẽ báo đỏ khi bỏ sót một dự án, nhưng phần chứng minh đó chưa được chạy. Người đọc hồ sơ có thể tin mức bảo đảm cao hơn thực tế. — `_acceptance/s10-bao-xong-khi-thu-do/evals.yaml`
- Ngoài-3 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Sau khi gộp, một thay đổi hợp lệ về cách thu của nguồn này có thể bị phép kiểm cũ báo hỏng, và người làm phải sửa lại hồ sơ đã ký. — `_acceptance/s10-bao-xong-khi-thu-do/probes/pham-vi.sh`
- Ngoài-4 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Người dùng không thấy gì khác. Người bảo trì đọc ghi chú trong mã sẽ không biết có thêm trường hợp «dừng giữa chừng». — `collector/src/collectors/s10-bang-hang.ts`
- Ngoài-5 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Trên một bản chép mã thiếu thông tin nhánh chính, phép kiểm phạm vi có thể báo đạt dù đã có thay đổi ngoài phạm vi. Người duyệt khi đó có thể tin nhầm. — `_acceptance/s10-bao-xong-khi-thu-do/probes/pham-vi.sh`
- Ngoài-6 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Một trong các phép kiểm cho trường hợp không có kết quả có thể vẫn xanh dù lỗi báo ra là lỗi khác. Một phép kiểm khác vẫn đối chiếu lý do với bản cũ. — `collector/src/test/s10-bang-hang.test.ts`
- Ngoài-7 (máy định tuyến 2026-12-27, đề xuất S4 known-limits): Hai trường hợp kiểm dùng dữ liệu dựng bằng tay, không phải kết quả thật của trình duyệt. Nếu định dạng kết quả đổi, hai phép kiểm này có thể không phát hiện. — `collector/src/test/s10-bang-hang.test.ts`
