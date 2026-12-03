# GT10: làm lại S1 ngày 03/12 (sau khi gộp main 798a7c734)

## Phần đã có trên main, đọc từ mã
- Chữ kiểu Unicode (GC1G): PL46 cho transform S03 đọc qua NFKC (`chuDocS03`). Còn lại của GC1G chỉ là số trong ô phím («1️⃣»), chưa đo.
- «2PN2w», «2 ngủ»: PL43 đã nhận trong dấu hiệu nhà đất.
- Rổ hàng, quảng cáo, câu tìm: GT8 gỡ trước khi thành tin.
- Vì vậy +93 tin (19/11) và 303 bài của GC1G KHÔNG dùng làm đích. Số mới: chưa đo.

## Phần còn thiếu (kiểm bằng mã, chưa đếm trên DB)
| Phần | Ví dụ | Vì sao chưa đọc |
|---|---|---|
| A1 số thập phân che, trần | «3.5xx» | `docGiaChe` đòi chữ tỷ, nhãn giá hoặc «thu về» |
| A2 che hết phần thập phân | «9.xx tỷ», «7,X tỷ», «5.x tỉ» | `GIA_CHE` đòi ít nhất một chữ số sau dấu |
| B nhãn thanh toán | «TTS: 9,382 tỷ» | «tts» là từ ngữ cảnh (SV1 AC-4) |

## Bảng phủ ca (số: chờ đo trên bản chép M5)
| Chiều | Giá trị | Kết quả muốn | Số bài |
|---|---|---|---|
| Ô giá trước đó | đã có | không đổi | chờ đo |
| Ô giá trước đó | trống | được điền nếu khớp A1, A2 hoặc B | chờ đo |
| Che, trần | «3.5xx» | 3,5 tỷ | chờ đo |
| Che, trần | «36xx», «Tầng 3.5xx», «dt 6.5xx» | trống | chờ đo |
| Che hết | «9.xx tỷ» | 9 tỷ | chờ đo |
| TTS | «TTS: 9,382 tỷ» | 9,382 tỷ | chờ đo |
| TTS | «tts 800tr», «tts 9,382 tỷ» | trống | chờ đo |
| Ngữ cảnh | «vốn 1.4xx» | trống | chờ đo |
| Loại tin | bán, thuê, chưa rõ | chờ đo: A1 ở tin thuê có ra giá tỷ sai không | chờ đo |

Ai đọc đầu ra: gom tin (khoá có giá), `suyLoai`, `chinhLoaiThueTy`, `lyDoGiaPhiLy`, thước giá, cổng Invest qua `sale_offers`.

## Đo lại
`do-lai-0312.mjs`: chạy transform cũ hai lượt rồi luật mới, từng phần và cả ba, trong BEGIN … ROLLBACK; từ chối DB tên `oneinvest`.
Đã thử ba hàm trên mười câu mẫu, chưa chạy trên DB nào. Hợp đồng và ngưỡng viết sau khi có số.
