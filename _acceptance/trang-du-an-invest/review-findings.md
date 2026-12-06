# Review findings: trang-du-an-invest (round 2)

Người chấm: M5.chấm-2, làn tay, run-log ghi lúc chạy, tại `5f49fa38a4880aeaef54b4eb50067d1f19aa7ec3`. Đo trên DB riêng lượt
`oneinvest_suite_da13ui` (TEMPLATE `oneinvest_may_thu` lúc 14:57:26–14:57:38Z, áp migration 164; đã xoá 15:52Z).

## Đính chính vòng 1

- **Mục «AC-3 / E17: hai chữ tiến độ S08 chưa có dòng ánh xạ» của vòng 1 là SAI.** Câu soát của người chấm cắt chữ ở dấu phẩy nên
  một chữ dài thành hai mảnh lạ. Thước E17 (tự so chữ nguyên vẹn) ở lượt thử 0d1820ae và ở vòng 2 đều ra chữ lạ = 0 (13 chữ tiến độ,
  1 chữ trạng thái bán). Đề xuất sửa `pipeline/mappings.yaml` của vòng 1 không cần làm.

## Trong hợp đồng

Không còn mục nào. Hai lỗi vòng 1 đã sửa và đo lại:
- AC-4 / E4: dòng nguồn in «cập nhật 2026-12-03.» trên dữ liệu thật (E9-step1, step3), đáp án ca E4 viết tay và có ca đòi không in «—».
- AC-12 / E17: thước dùng một mốc `now()` trong giao dịch REPEATABLE READ; 417 dự án, 10.106 tin khớp; đối chứng đột biến 2/2 lệch.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Toà khác lối viết vẫn hiện hai lần**
  Người dùng thấy gì: Danh sách toà của một dự án còn cặp trùng khác cách viết, kiểu «HAIAU1» cạnh «Hải Âu 01», «SAOBIEN1» cạnh «Sao Biển 01» (E9 bước 1). Bản giống chữ sau khi bỏ dấu thì đã gộp.
  Căn cứ: Người xem tưởng dự án có nhiều toà hơn thật nhưng không mất dữ liệu; gộp bí danh khác chữ là việc của danh bạ, sửa ở đó một lần thì mọi trang hưởng.
  file: `app/src/lib/projects-public.ts`
  severity: low
  Đề xuất: new-contract — gộp bí danh toà ở dãy danh bạ
- **Phân khu có mục không phải phân khu và bản trùng có hay không «The»**
  Người dùng thấy gì: Danh sách phân khu lẫn mục không phải phân khu, và có cặp trùng chỉ khác chữ «The» ở đầu (tác tử E19 thấy trên E9 bước 1).
  Căn cứ: Cùng gốc dữ liệu danh bạ với mục toà trùng; người xem đọc thừa vài dòng, không sai số liệu giá hay quỹ căn.
  file: `app/src/lib/projects-public.ts`
  severity: low
  Đề xuất: new-contract — cùng hàng gộp bí danh ở dãy danh bạ
- **Số căn chủ đầu tư còn bằng tổng quỹ**
  Người dùng thấy gì: Ô quỹ căn ghi «Căn chủ đầu tư còn 342 — Trên 342 căn trong quỹ», như vòng 1: số còn bằng tổng quỹ.
  Căn cứ: Có thể đúng với bản chụp hiện có hoặc là cách tính; người xem có thể hiểu sai mức còn hàng, chưa soát nên chưa biết sửa rẻ hay đắt.
  file: `app/src/components/project/project-body.tsx`
  severity: low
  Đề xuất: soát ở vòng sau hoặc khi nạp bản chụp mới
- **Huy hiệu «Đang mở bán» cạnh ô «Tình trạng: Chưa có thông tin»**
  Người dùng thấy gì: Trang cùng lúc hiện huy hiệu «Đang mở bán» và ô «Tình trạng: Chưa có thông tin», hai tín hiệu trông như lệch nhau.
  Căn cứ: Đúng thiết kế đã duyệt (chữ tiến độ của nguồn không lên cloud, chỉ «Đã bàn giao» có chữ), người xem vẫn thấy trạng thái bán; ghi rõ là giới hạn đã biết là đủ.
  file: `app/src/lib/projects-public.ts`
  severity: low
  Đề xuất: known-limits
- **Dấu thập phân trước «m²» chưa đổi sang kiểu Việt**
  Người dùng thấy gì: Quy mô dạng «12.5 m²» vẫn giữ dấu chấm thay vì «12,5 m²»; dạng «ha» đổi đúng.
  Căn cứ: Trên DB lượt 0/62 quy mô có dạng này nên hôm nay không ai thấy; sửa rẻ khi chạm lại tệp.
  file: `app/src/lib/projects-public.ts`
  severity: low
  Đề xuất: sửa khi chạm lại tệp

## Không do hàng này

- **E9 lần chụp bước 3 đầu tiên ra trang lỗi** «Không tải được dữ liệu». Log dev server: Postgres «could not resize shared memory
  segment … No space left on device» — `/dev/shm` của container `one-invest-db` chỉ 64 MB và lúc đó E17 đang chạy song song. Chụp lại
  sau khi E17 xong: tab Cho thuê chạy bình thường. Đây là giới hạn hạ tầng M5 (cỡ shm), không phải code. Người chấm không giữ ảnh lỗi.
- Số tin trên trang dự án đổi giữa hai lần chụp (1.650 lúc ~14:59Z, 1.646 lúc 15:47Z): mốc 30 ngày trôi theo giờ, dữ liệu đúng.

Cụm ngoài vùng phủ: cluster: n-a.
