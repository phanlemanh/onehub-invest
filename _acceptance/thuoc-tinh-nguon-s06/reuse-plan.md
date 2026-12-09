# Kế hoạch dùng lại — thuoc-tinh-nguon-s06

## Screen: Trang tin
Pattern: none — chỉ thêm dòng vào khối «Thông số» sẵn có của Trang tin, không dựng màn hay khối mới

| Slot | Rung | Use | Reason |
|---|---|---|---|
| dòng Hướng, Nội thất, Pháp lý | 5 | reui/frame | cùng lưới dl trong FramePanel mà offerFacts đang vẽ |
| hậu tố «· theo tin đăng» | 1 | skip | chữ nằm trong nhãn dòng, cùng lệ OFFER_BLOCK_LABEL, không cần thành phần |
| trạng thái thiếu trường | 1 | skip | offerFacts bỏ dòng khi giá trị rỗng, không in «chưa có» |
