---
schema_version: 1
feature: Năm lịch thu có tệp bọc ở trong kho in giờ từng bước bằng JOB STEP và vào sổ lượt chạy
slug: lich-thu-trong-kho-in-gio-tung-buoc
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ui]
status: verified
veto_state: mo
veto_opened_at: 2026-12-24T05:09:11Z
approved_by:
approved_at:
---

# Acceptance Contract: lich-thu-trong-kho-in-gio-tung-buoc

## Context

Sổ lượt chạy (BT6) trả lời «lịch nào chạy, bước nào hỏng, mất bao lâu» bằng cách đọc dòng `JOB STEP` trong log. Hôm nay sổ phủ 6 lịch vì
chỉ sáu lịch in dòng ấy. Năm lịch thu có tệp bọc ở trong kho chỉ thiếu đúng dòng này: S02 hằng ngày, thu S01 hằng tuần, danh mục S08 hằng
tuần, smoke S01 hằng ngày, thu đuôi S06 năm phút một lần.

Vòng này bọc từng bước của năm tệp ấy bằng `scripts/lib/job-step.sh` và khai chuỗi bước vào sổ. Việc các lịch làm không đổi. Lịch S16 đã gỡ
khỏi máy thu lúc 00:13 ngày 24/12, nên dòng của nó cũng ra khỏi danh sách lịch của sổ. Số đổi là «lịch có sổ», từ 6 trên 25 lên 11 trên 24.

Tối 24/12, BT6b xem lượt chạy trên Ops vào `main` trước vòng này. Trang Thu thập có một danh mục nhãn riêng, và phép thử của nó đỏ khi lệch danh
mục của sổ. Nên vòng này khai thêm nhãn cho năm lịch ở đó (AC-6): trên trang Thu thập ở máy thu, tab «Chưa đo» từ 18
(đo 24/12) còn 13. Số ấy giảm dần: mỗi lịch rời tab khi sổ có lượt đầu của nó, hai lịch tuần chạy Chủ nhật 27/12 (06:30 và 19:30) là cuối cùng.

Thiết kế: bốn tệp gọi thẳng `job_step`. Riêng tệp thu đuôi S06 nổ 288 nhịp một ngày. Tám ngày
16–23/12 mỗi ngày có 200 tới 222 nhịp nạp, còn 66 tới 88 nhịp không có việc. Hàng đòi nhịp không có việc im lặng, nên tệp này giữ dòng ghim
trong bộ nhớ và chỉ in khi nhịp có nạp, có bước hỏng, hoặc thoát khác 0. Sổ sẽ nhận thêm chừng 200 tới 220 lượt S06 mỗi ngày.

Source input: hàng ZC36 của `docs/plan/lo-trinh.json`; lời giao `claudedp-2312-4`. Mã năm tệp bọc do phiên s02 (làn ZCode) viết, commit
`2f3820541`; phần sổ do LL viết.

## Criteria

- AC-1: Given cùng một cảnh chạy (các cảnh của từng lịch ghi ở bảng Coverage, lịch nào cũng có cảnh bị dừng giữa lúc thu), When
  chạy tệp bọc cũ và tệp bọc mới của cả năm lịch, Then mã thoát, dãy lời gọi kèm đối số và biến môi trường, chữ in ra (trừ dòng `JOB`) và
  khoá để lại đều giống nhau. Vắng hay hỏng thư viện in giờ thì lượt vẫn chạy y như vậy, chỉ không có dòng `JOB` và thêm một dòng cảnh báo.
- AC-2: Given các cảnh ấy, When chạy tệp bọc mới, Then mỗi bước đã chạy có đúng một dòng `JOB STEP` đúng thứ tự, đúng mã, đúng tên lịch;
  bước hỏng có thêm một dòng `JOB FAIL`; nhịp thu đuôi S06 không có việc thì không in dòng nào.
- AC-3: Given khai báo của sổ, When so với tệp bọc và với các lịch đang cài, Then chuỗi bước của mọi mục bằng dãy bước đọc từ tệp bọc; lệnh
  `--phu` nói «sổ phủ 11 trên 24 lịch», không còn báo «lịch vắng» S16.
- AC-4: Given dòng ghim do năm tệp bọc thật in ở các cảnh của AC-1, When nạp vào sổ, Then trạng thái lượt khớp mã thoát: thoát 0 ra «ok»; có
  bước hỏng ra «failed» kèm tên bước và mã; thoát khác 0 mà không bước nào hỏng ra «incomplete»; không dòng ghim nào thì sổ không có lượt. Ba
  ca biên có tên ở bảng «Khi sổ không khớp mã thoát».
- AC-5: Given phần mã của vòng, When liệt kê tệp đổi, Then đúng mười bảy tệp: năm tệp bọc, hai tệp khai báo sổ, một tệp nhãn của Ops, tám tệp thử, một tệp hướng dẫn. Không đổi
  `scripts/lib/job-step.sh`, bộ nạp sổ, tệp lịch launchd hay migration nào; tên bước chỉ gọi nguồn bằng mã S0x hoặc theo việc.
- AC-6: Given danh mục nhãn của trang Thu thập trên Ops, When so với danh mục của sổ và dựng vùng «Lượt chạy 7 ngày», Then năm lịch mới là tác vụ
  có tên tiếng Việt cho từng bước; mười ba lịch còn lại mỗi lịch một hàng «Chưa đo»; chú thích ghi «Chưa đo tác vụ nào của S09, S10. Mới đo một
  phần: S03, S06.»; trên trang đang chạy, lượt hỏng của S02 nêu đúng bước bằng tên tiếng Việt; lệch một lịch, một bước hay một thứ tự thì đỏ và nêu mục.

## Coverage

Hai trục: lịch × kết cục của lượt; 52 cảnh. Số lượt đếm từ log máy thu trưa 24/12.

| Lịch | Lượt trong log | Cảnh | Gồm |
|---|---|---|---|
| S02 hằng ngày | 65 lượt có vòng xoay; hết thị trường 0 | 12 | lành, thiếu bản dựng, từng bước hỏng, hết thị trường, không có bản mới, cổng, bị dừng |
| Thu S01 hằng tuần | không đếm được: log rỗng, đầu ra ở tệp riêng theo ngày | 5 | lành, hỏng, cổng, bị dừng |
| Danh mục S08 hằng tuần | 6 xong, 1 lỗi nạp | 8 | lành, thu hỏng, nạp hỏng, không có bản mới, thiếu cấu hình, cổng, bị dừng |
| Smoke S01 | 65 lành, 0 hỏng | 6 | lành, đổ vỡ, 0 thẻ, cổng, bị dừng |
| Thu đuôi S06 | 5.334 nhịp nạp, 537 nhường lượt, 0 thu lỗi, 0 quá hạn | 21 | có nạp, nạp hỏng, transform hỏng, hai vùng, có bản hỏng bị bỏ qua (kèm hoặc không kèm bản nạp được); không có việc, không vùng, nhường lượt, cổng; bốn mã thoát của bộ thu, quá hạn, bị dừng, đọc vùng hỏng, tra bản hỏng |

Quá hạn chỉ có ở lịch thu đuôi S06: bốn lịch kia không đặt hạn cho bộ thu.

### Khi sổ không khớp mã thoát

| Cảnh | Tệp bọc thoát | Sổ ghi | Vì |
|---|---|---|---|
| S02, vòng xoay hết thị trường | 0 | dở | giống hệt dấu của lượt bị giết lúc thu; chưa xảy ra lần nào trong 65 lượt |
| Thu đuôi S06, cắt mốc hỏng | 0 | hỏng | tệp bọc chỉ cảnh báo rồi chạy tiếp, có từ trước; sổ nói ra bước hỏng ấy |
| Thu đuôi S06, mở hai vùng | 0 | hai lượt dở | khai báo đúng cho một vùng, bằng cấu hình đang chạy |

Ai đọc dòng mới phía sau: bộ nạp sổ (AC-3, AC-4); bảng canh job đọc kết cục launchd và log của tám job khác, không đọc năm log này theo khuôn
`JOB STEP`; người tìm lỗi trong log.

## Out of scope

- Ba lịch có tệp bọc ngoài kho (S06 thu số, S09, S10): hàng ZC37.
- Mở thêm vùng cho lịch thu đuôi S06. Ngày mở từ hai vùng trở lên thì sổ tách mỗi vùng thành một lượt; phải sửa khai báo cùng lúc.
- Đếm nhịp không có việc của lịch thu đuôi S06: sổ chỉ thấy nhịp có nạp hoặc có lỗi. Lịch còn nổ hay không thì bảng canh job theo dõi.
- Lượt chết trước khi xong bước đầu tiên, và nhịp thu đuôi S06 bị giết cứng: không để lại dòng ghim nào nên sổ không thấy. Đây là giới hạn đã
  khai của sổ (BT6). Lượt thu S01 hằng tuần chỉ có một bước, nên bị giết giữa chừng là không có lượt trong sổ; bảng canh job báo mã thoát.
- Tính giờ bên trong lượt thu S01 hằng tuần: cả lượt là một bước.
- Đổi bố cục hay thành phần của trang Thu thập: vòng này chỉ thêm tên vào danh mục có sẵn, bảng vẫn 25 hàng.

## Đường đo

Sau khi gộp, trên máy thu, chỉ đọc: `node pipeline/so-luot-chay/nap.mjs --phu` ra «11 trên 24»; rồi sau một lượt thật của mỗi lịch, sổ có
lượt của lịch ấy với trạng thái khớp mã thoát launchd, trừ ba ca biên ở Coverage; mở trang Thu thập ở máy thu, lịch ấy là hàng có số lượt. Lượt đầu: thu đuôi S06 trong năm phút, S02 19:05 và smoke 20:00 cùng ngày, S08 06:30
và thu S01 19:30 Chủ nhật.

## Notes

- AC-6 thêm tối 24/12, sau khi cửa phản đối mở lúc 05:09Z: BT6b xem lượt chạy trên Ops vào `main` trước, và danh mục của trang phải khớp sổ.
- Áp: gộp PR rồi kéo checkout chính. Không migration, không khởi động lại, không cài lại lịch. Lùi: hoàn lại commit gộp.
- Sổ có 12 mục cho 11 lịch: lịch nạp S03 đêm có thêm mục con cho bước đọc gộp.
- Đo trước khi gộp, trên máy thu, chỉ đọc, bằng mã của nhánh (24/12): `--phu` ra «sổ phủ 11 trên 24 lịch», không có dòng «lịch vắng», mã 0.
- Lời giao của ZC37 còn ghi bốn lịch, có S16. Lịch S16 đã gỡ, nên hàng ấy còn ba; giám sát sửa hàng.
- Đỏ sẵn ở `main` (đo tối 24/12 trên 6538f1d61, trước mã của vòng này), vòng không sửa; giám sát gom thành một hàng riêng:
  - s01-luat-tuan-ghim-danh-sach E11, phép phạm vi.
  - s06-dung-som E6, phép soát tên.
  - s06-thu-duoi-lich-va-chon-snapshot E9, phép phạm vi.
  - s06-thu-duoi-snapshot-hong-khong-chan E8, phép phạm vi.
  - sao-luu-ma-hoa-b2 E11, phép ranh giới.
  - thu-duoi-nhuong-luot-khong-dung-may-that E6, phép soát danh sách; vòng này làm danh sách thiếu dài thêm hai tệp test.
  - s06-thu-duoi-lich-va-chon-snapshot, phép chọn bản để nạp (`chon-nap.mjs`): một ca đỏ, log có lỗi transform đòi cắt chuyển trên DB trống.
  - s06-thu-duoi-snapshot-hong-khong-chan, phép bỏ qua bản hỏng (`bo-qua-hong.mjs`): tám ca đỏ, chưa truy nguyên nhân.
  - thu-duoi-nhuong-luot-khong-dung-may-that E1 (`e2e-khi-quet-du-song.mjs`): đối chứng trên bản cũ ghim sẵn không xanh, chưa truy nguyên nhân.
- s03-liet-ke-snapshot-mot-lenh E3 (`do.mjs --that`): CHƯA CÓ KẾT QUẢ. Quá 15 phút ở cả `main` lẫn nhánh trên máy thu, nên không tính là xanh.
- Ngoài-1 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Người dùng không thấy gì khác; chỉ người bảo trì sau này có thể bị dẫn tới sai chỗ khi muốn thêm ca thử cho lịch thu đuôi S06. — `scripts/in-gio-tung-buoc.test.mjs`
- Ngoài-2 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Hiện chưa thấy sai, nhưng nếu sau này ai đổi dấu hiệu báo bản hỏng bị bỏ qua thì sổ lượt chạy có thể thôi ghi bước ấy là hỏng mà không phép thử nào báo. — `_acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/truoc-sau.mjs`
- Ngoài-3 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Người dùng không thấy gì khác; hai ca thử không phân biệt được lịch bị chặn đúng cách với lịch hỏng ngay từ đầu. — `scripts/thu-duoi-s06-in-gio.test.mjs`
- Ngoài-4 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Nếu sau này một lịch kết thúc khác với dự tính, phép kiểm sổ vẫn có thể báo đạt, và sổ lượt chạy trên Ops có thể ghi một lượt hỏng là tốt. — `_acceptance/lich-thu-trong-kho-in-gio-tung-buoc/probes/vao-so.mjs`
- Ngoài-5 (máy định tuyến 2026-12-24, đề xuất S4 known-limits): Lượt kiểm hiện tại vẫn soát đúng; chỉ khi dùng bộ thử để soát một bản lịch ở nơi khác thì tên nguồn thật trong bản ấy có thể lọt mà không bị báo. — `scripts/in-gio-tung-buoc.test.mjs`
