---
slug: chap-thuan-lo-bo-sung-tin
at: 2026-12-30T02:02:04Z
route: ban-mau/ban-mau.html (dựng bằng node _acceptance/chap-thuan-lo-bo-sung-tin/ban-mau/dung.mjs, không commit tệp HTML)
material: real-components
context: standalone
context_scenes: [khung Hàng duyệt với cột hạng mục thật]
reaction: nac-1 (gói ảnh và bản bấm được gửi cùng thẻ)
options:
divergence: skipped — mục 61 đã chốt bảng lô là bề mặt duyệt của nấc 2
ds_skill: onehub-ui
states: [cac-lo, soat-lo, dat-nguong, soat-lai, bi-tra, da-duyet]
breakpoints: [mobile-375, desktop-1280]
themes: [light, dark]
patched: 5
deferred: 2
---
# design-pass — chap-thuan-lo-bo-sung-tin

## Ma trận capture

| state | breakpoint | theme | file |
|---|---|---|---|
| cac-lo | desktop-1280 | light | evidence/design-pass/cac-lo--1280--sang.png |
| cac-lo | mobile-375 | light | evidence/design-pass/cac-lo--375--sang.png |
| soat-lo | desktop-1280 | light | evidence/design-pass/soat-lo--1280--sang.png |
| soat-lo | desktop-1280 | dark | evidence/design-pass/soat-lo--1280--toi.png |
| soat-lo | mobile-375 | light | evidence/design-pass/soat-lo--375--sang.png |
| dat-nguong | desktop-1280 | light | evidence/design-pass/dat-nguong--1280--sang.png |
| soat-lai | desktop-1280 | light | evidence/design-pass/soat-lai--1280--sang.png |
| bi-tra | desktop-1280 | light | evidence/design-pass/bi-tra--1280--sang.png |
| da-duyet | desktop-1280 | light | evidence/design-pass/da-duyet--1280--sang.png |

## Cảnh ngữ-cảnh

- Khung Hàng duyệt dựng bằng PageHeader và ReviewHopHangMuc thật; thanh bên Ops không có trong bản mẫu.

## Findings

- Đã sửa: bảng mặc định cắt 10 dòng một trang, 18 dòng bị ẩn mà nút «Soát xong» vẫn bấm được. Thành một vế của AC-3 và chiều đỏ của E3.
- Đã sửa: ở 375 nút Sai rơi ngoài khung; bỏ cột «Đang có» (tin trong lô luôn trống ô ấy), mã thẻ xuống dưới câu trích.
- Đã sửa: bảng các lô ở 375 quá cao vì cột Ngưỡng; gộp vào dòng tên lô.
- Đã sửa: sau khi chốt chỉ hiện dòng đánh sai và thẻ cài, không bắt cuộn lại 82 dòng.
- Đã sửa: bắt thiếu thẻ cài thì không có nút Chấp thuận, chỉ có Soát lại; lối mở bài không hiện giá trị của thẻ.
- Để lại: trạng thái đang tải và lỗi chưa dựng trong bản mẫu, dùng khung chờ và RegionError đang có.
- Để lại: số và câu trích trong bản mẫu đều giả; độ dài câu trích thật chưa biết.
