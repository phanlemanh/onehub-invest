# Kế hoạch dùng lại — do-mot-can-nha (DO2)

Kế hoạch 7 dòng (reui): bề mặt vận hành · archetype bảng điều khiển (khối thứ tư của /ops/quality) · họ khung Frame-led như
DO1, DO3 · mật độ dense · vùng: đầu khối + lát, bảng bốn hàng, bảng lát, bảng phụ trục · trạng thái: tải, trống, chưa soát,
luật V6 chưa chạy, lỗi · motion: không.

## Screen: /ops/quality khối «Một Căn Nhà»
Pattern: none — khối thứ tư cùng khuôn với «Làm giàu» (lam-giau.tsx), không có block ReUI riêng cho bảng đo

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khung khối | 3 | reui/frame | cùng họ khung với DO1, DO3 |
| chọn lát | 3 | ui/tabs | dùng chung ?lat-do= như khối Làm giàu |
| bảng bốn hàng | 3 | ui/table | khuôn bảng của lam-giau-bang.tsx |
| bảng lát và bảng phụ trục | 3 | ui/table | cùng khuôn bảng |
| ô chưa soát | 4 | reui/badge (variant=secondary) | trạng thái qua Badge, kèm liên kết |
| dấu chênh có ý nghĩa | 4 | reui/badge (variant=info-light) | trạng thái qua Badge |
| cảnh báo luật ngừng rao | 4 | reui/alert (variant=warning) | trạng thái qua Alert |
| đang tải | 3 | ui/skeleton | Skeleton trong khung thật |
| chưa có số | 5 | reui/frame + ui/empty | như LamGiau khi không dòng |
| lỗi + Thử lại | 5 | reui/alert + ui/button | RegionError có sẵn của trang bọc khối |

## Screen: /ops/labels lát do2-tin-can
Pattern: none — màn gắn nhãn sẵn có; chỉ thêm lát vào O_THEO_LAT và LAT_KHAI_O_CO_NHAP

| Slot | Rung | Use | Reason |
|---|---|---|---|
| ba ô Toà, Trục, Tầng | 1 | skip | màn sẵn có tự dựng ô từ O_THEO_LAT, không thêm thành phần |
| huy hiệu nháp | 1 | skip | màn sẵn có hiện khi hienNhap trả true |

## Screen: /ops/review thẻ cặp
Pattern: none — GomCard của GT4

| Slot | Rung | Use | Reason |
|---|---|---|---|
| thẻ cặp | 1 | skip | GomCard sẵn có; chỉ thêm nhãn hai phia vào bảng PHIA |
