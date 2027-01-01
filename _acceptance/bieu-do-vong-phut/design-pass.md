---
slug: bieu-do-vong-phut
at: 2027-01-01T02:05:00Z
route: _acceptance/bieu-do-vong-phut/discovery/ban-mau.html
material: static
context: static-frame
context_scenes: []
reaction: nac-2 (bản mẫu bấm được gửi kèm thẻ Cổng Phạm vi)
options: _acceptance/bieu-do-vong-phut/discovery/ban-mau.html
divergence: opened
ds_skill: onehub-ui
states: [so-that, truc-cat, co-anh-so-gia, trong, hong]
breakpoints: [mobile-375, desktop-1280]
themes: [light, dark]
patched: 9
deferred: 1
---
# design-pass — bieu-do-vong-phut

Bản mẫu là một tệp tĩnh dùng token màu của app, không phải trang thật: lời giao là chưa viết mã trước khi duyệt phạm vi. Số của tình huống «Số thật» đo trên bản chép DB ở M5
(chép 30/12 13:18, chỉ đọc), tin đăng 02–29/12, cắt ở hết ngày kế tiếp. Tình huống «Khi có đủ ảnh» là số giả, ghi ngay trên hình.

## Hướng

Giám sát phán 01/01: lấy A, máy quyết, Mạnh lật được. Nút B vẫn còn trên bản mẫu.

| Tên | Trục | Động cơ | Đánh đổi |
|---|---|---|---|
| A: trục nén phút, giờ, ngày (khuyên) | thấy trọn đường | số thật trải từ 24 phút tới hơn một ngày | khoảng cách trên trục không đều, phải có chữ nói rõ |
| B: trục đều, cắt ở 180 phút | đọc độ cao trực tiếp | gần đích thì dễ so | ô 90% mất 10 trên 28 ngày, chữ trên mũi tên đè nhau |

## Ma trận capture

| state | breakpoint | theme | file |
|---|---|---|---|
| so-that | desktop-1280 | light | evidence/design-pass/so-that--desktop-1280--light.png |
| so-that | desktop-1280 | dark | evidence/design-pass/so-that--desktop-1280--dark.png |
| so-that | mobile-375 | light | evidence/design-pass/so-that--mobile-375--light.png |
| so-that | mobile-375 | dark | evidence/design-pass/so-that--mobile-375--dark.png |
| truc-cat | desktop-1280 | light | evidence/design-pass/truc-cat--desktop-1280--light.png |
| co-anh-so-gia | desktop-1280 | light | evidence/design-pass/co-anh-so-gia--desktop-1280--light.png |
| co-anh-so-gia | mobile-375 | light | evidence/design-pass/co-anh-so-gia--mobile-375--light.png |
| trong | desktop-1280 | light | evidence/design-pass/trong--desktop-1280--light.png |
| hong | desktop-1280 | light | evidence/design-pass/hong--desktop-1280--light.png |

## Cảnh ngữ-cảnh

- Không cần: `context: static-frame`, khối nằm trong khung trang Dòng chảy dữ liệu, chỗ của các khối khác vẽ bằng ô nét đứt.

## Findings

### Nhóm 1 — vá-được-trong-từ-vựng-token (đã vá tại chỗ)

- Đường 90% dốc đều xuống vì tin cũ lên muộn: đổi sang tính mọi ngày ở cùng một tuổi.
- Trục cắt ở 180 phút làm mất đường: thêm trục nén và đặt làm mặc định.
- Số phút bốn, năm chữ số khó đọc: ghi giờ hay ngày khi dài.
- Tên trang ghi sai «Luồng dữ liệu»: sửa thành «Dòng chảy dữ liệu».
- Ngày 28/12 thiếu bài nhìn như ngày thường: thêm dải xám và chữ.
- Câu tả trục nói sai tỉ lệ giữa các vạch: viết lại.
- Mặc định bảy ngày không thấy diễn biến: đã có 28 ngày số thật nên mở ở 30 ngày.

- Điểm đẹp che tin chậm: thêm dải số và tỉ lệ tin muộn của từng ngày, hiện sẵn.
- Điểm dưới vạch đích mà ngày chưa đạt: vẽ dấu ✕ đỏ; bỏ vòng rỗng.

### Nhóm 2 — đòi-đổi-DS/component (chờ Gate 1)

- Danh mục chưa có hình đường có đích và vạch sự kiện; ghép từ ChartContainer trong thư mục của trang rồi ghi vào `catalog.md`.
