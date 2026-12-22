# HT78 — nới trần ca test theo số đo

Hồ sơ: `_acceptance/tran-ca-test-theo-so-do/`. Hàng nền, hạng T2. Giám sát giao 22/12.

## Hiện trạng trên `main` `a4635e5ae`

Lời giao nêu ba ca và việc «trần 120 giây slt-dc». HT72 vào `main` lúc 20:40 ngày 22/12 nên phần còn lại hẹp hơn:

| Ca trong lời giao | Trên `main` | Còn phải làm |
|---|---|---|
| SLT-DC-7/9 | 2.700 giây (HT72) | không |
| test-posts AC-8 | 1.350 giây (HT72) | không |
| SLT-DC-10 (trần 120 giây) | 240 giây (PR 815), cao nhất đo được 138 | không |
| «AC-6 của GT6» | là AC-6 của `test-posts.test.mjs`, đã có trên `main`, trần 900 | có |

Nhánh `test/noi-tran-slt-dc-10-240` đã gộp trọn qua PR 815, không còn commit riêng.

## Quét mọi ca

Cách quét: bóc thời lượng từng ca từ nhật ký chạy thật trên Mac mini và M5, bỏ bản chép nằm trong hồ sơ, chỉ lấy số đo từ ngày sửa cuối của tệp test,
so với trần khai trong mã. 437 ca khai trần ở 168 tệp: 51 ca có số đo từ 5 giây trở lên (43 ca có số đo sau lần sửa cuối), 175 ca dưới 5 giây,
211 ca không có nhật ký trên hai máy, phần lớn ở các tệp `*.itest.mjs`.

`node --test` không cắt được ca đang đợi `spawnSync`, nên ở tệp KDM trần lượt con mới là trần thật. Trong nhật ký, KDM là chỗ duy nhất có tiến trình con bị cắt đúng ở trần; các hàm gọi khác chưa
soát từng cái.

Ca trên 70% trần:

| Ca | Trần | Cao nhất | Tỉ lệ | Xử lý |
|---|---|---|---|---|
| test-posts AC-6 | 900 | 900, bị cắt (Mac mini 22/12); xanh cao nhất 573 | 100% | nới lên 1.350 |
| KDM-AC-3, mỗi lượt con | 1.800 | 1.800, bị cắt (18/12, 22/12); lượt xanh trung bình 1.369 | 100% | nới lên 2.700 |
| test-posts AC-5 | 900 | 682 (Mac mini 22/12) | 76% | nới lên 1.350 |
| SL1-AC-8 bản lộ mã nguồn | 120 | 111 lúc 09:05 ngày 21/12 | 92% | không: 09:21 cùng ngày đã sửa nguyên nhân (câu đọc quét rộng); chạy lẻ cả tệp từ 37,6 còn 10,6 giây |
| DTD-3 | 120 | 120 lúc 21:50 ngày 10/12 | 100% | không: 21:54 cùng ngày đã chuyển ca sang chạy tuần tự; chưa có số nào từ 5 giây trở lên sau đó |
| SL1-AC-11 | 120 | 120 lúc 17:01 ngày 17/12 | 100% | không: 17:02 cùng ngày đã sửa nguyên nhân (ca rút lô quá hạn thật); chưa có số nào từ 5 giây trở lên sau đó |

Ngay dưới 70%: test-posts AC-4 68% (nới cùng họ), TL-AC-2/3/4/5 68%, SD-AC-6 62%, HC-AC-1 54%, E4b 54%. Bốn ca sau không nới: chưa lần nào chạm trần sau lần sửa cuối của tệp.

Số 22/12 của test-posts vẫn dùng được dù HT72 sửa tệp cùng ngày: HT72 chỉ đổi trần AC-8, không đổi cách chạy.

## Trần mới

Luật: số đo thật cao nhất cộng 25%. Số bằng đúng trần cũ là số bị cắt, nên nhân 1,5 như HT72 đã làm.

- **test-posts AC-2, AC-4, AC-5, AC-6 → 1.350 giây**, chung một hằng với AC-8. Năm ca này cùng đọc lại cả kho S03 từ hai lần trở lên. Theo luật thì chỉ AC-6 bắt buộc nới
  (AC-5 cần 853, AC-4 cần 761, AC-2 cần 499 với số cao nhất 399 giây trên M5 ngày 10/12). Nới cả nhóm vì lúc máy bận rơi vào ca nào là tình cờ: lượt đỏ 22/12 có AC-5 682 giây ngay trước AC-6. AC-3 (dưới 1 giây) và AC-9 (cao nhất 369) giữ 900.
- **KDM lượt con → 2.700 giây**; trần ca bằng số lượt con nhân 2.700: KDM-AC-3 và HT5-AC-2 8.100, HT5-AC-3 2.700. Trần ca phải theo trần lượt con, không thì ca đỏ dù lượt con xong
  đúng hạn. HT5-AC-2 (cao nhất 73 giây) và HT5-AC-3 (429) đi theo vì dùng chung một hàm gọi.
- **Câu báo quá trần của KDM.** Hiện nay lượt con bị cắt hiện ra thành «phải exit 1» kèm vài chục dòng đầu ra bình thường, đọc như lỗi mã. Hàm gọi nêu «quá trần 2.700 giây» và tên
  lượt con khi tiến trình con hết giờ.

Giá: mỗi ca treo thật báo đỏ muộn hơn 7,5 phút (test-posts) hoặc 15 phút (một lượt con KDM). Cả lượt xấu nhất, khi mọi ca cùng treo và chạy tuần tự: thêm 30 phút ở
test-posts, thêm 45 phút ở tệp KDM.

## Trần mới dùng được bao lâu

Kho bài S03 tăng nhanh: 124 nghìn bài ở lượt 11/11, 474 nghìn ở lượt 18/12, 520 nghìn ở lượt 22/12, tức khoảng 10 nghìn bài mỗi ngày. Nếu giờ chạy tăng đều theo số bài thì lượt con KDM (1.369 giây ở
khoảng 500 nghìn bài) chạm 80% trần mới ở khoảng 790 nghìn bài, **sau chừng bốn tuần**; test-posts AC-6 sau hơn sáu tuần. Lúc máy bận thì sớm hơn. Đây là ước tính, chưa đo đường tăng.

## Trần bọc ngoài

| Lệnh | Trần | Đủ cho trần mới? |
|---|---|---|
| bộ test `pipeline_that` ở lượt chấm | 180 phút | lượt thường 40–130 phút: đủ; mọi ca cùng treo thì bị cắt ở 180 phút |
| tệp KDM ở hồ sơ đã ký `do-san-sl1-kdm` E3 | 45 phút | không, và **đã thiếu từ trước**: lượt xanh 21/12 mất 68 phút riêng KDM-AC-3 |

Chỗ 45 phút chỉ cắn khi ai đó chấm lại hồ sơ ấy; sửa nó là sửa phép đo của hồ sơ đã ký khác nên để hàng sau, ghi ở thẻ.

## Làm nhanh thay vì nới trần

Nới trần rẻ hơn lúc này, nhưng không chữa gốc. Giờ chạy tăng theo số bài: xem mục «Trần mới dùng được bao lâu». Hai hướng cho hàng riêng, chưa đo:

1. Ba lượt con của KDM-AC-3 dùng chung một lượt nền thay vì mỗi lượt đọc lại cả kho.
2. test-posts đọc lại 500 nghìn bài chỉ để kiểm một hai bài thử; giới hạn tập bài đọc trong giao dịch sẽ rút gần hết giờ của năm ca.

Cả hai đổi cách đo đã ký. Trên M5, HT72 đã cho các ca này chạy song song nên áp lực giảm trước.

## Bảng phủ

| Chiều | Giá trị | Số | Tiêu chí |
|---|---|---|---|
| Loại trần | trần của ca | 437 ca | AC-1, AC-2 |
| Loại trần | trần của lệnh bọc ngoài | 2 lệnh | ngoài phạm vi, vì phải sửa phép đo của hồ sơ khác |
| Loại trần | trần lượt con | 1 hàm gọi, 7 lượt con ở 3 ca KDM | AC-2 |
| Kết cục | giữa trần cũ và trần mới | mỗi tệp 1 cảnh | AC-3 |
| Kết cục | treo thật | 5 ca test-posts, 3 ca KDM trên bản sao | AC-3 |
| Kết cục | lượt con lỗi thật | 1 đối chứng | AC-3 |

Ai đọc đầu ra này phía sau: lượt chấm của kit đọc mã thoát; `chay-that.mjs` đọc dòng `✖` và `ℹ`; người chấm đọc câu báo đỏ của KDM.

## Hồ sơ bị ảnh hưởng

- Đã ký trên `main`: 38 hồ sơ khai `test-posts` trong `paths`, 29 hồ sơ khai tệp KDM. Đã gộp nên lưới trước khi gộp không đòi ghim lại; ai mở lại hồ sơ nào thì phép đo ấy chạy với trần mới.
- Đang ở nhánh chưa gộp: 17 hồ sơ, không hồ sơ nào khai hai tệp này.
- GT6 không sửa trần ở nhánh mình; lấy `main` sau khi hàng này vào là đủ.

## Đo ở bước chấm

Khoảng 40–56 phút cho `pipeline_that` và khoảng 70–80 phút cho tệp KDM, cả hai trên M5 qua khe phụ, DB của lượt. Không chạy trên Mac mini.
