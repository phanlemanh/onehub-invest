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
`do-lai-0312.mjs`: một lượt chuẩn và mỗi phần một lượt (bốn lượt), trong BEGIN … ROLLBACK; từ chối DB tên `oneinvest`.
Đã thử ba hàm trên mười câu mẫu, chưa chạy trên DB nào. Hợp đồng và ngưỡng viết sau khi có số.

## Số đo 03/12 (chấm-2 chạy ở 17e6b7e4a, GS chuyển; bản chép máy thu 12:41Z 02/12)
Bài S03 14 ngày: 141.236. Bài thiếu giá được điền: A1 111, A2 93, B 87 (có thể trùng nhau).
| Phần | Tin mới | Tin mất | Đổi giá | Đổi loại |
|---|---|---|---|---|
| A1 | 24 | 0 | 0 | 0 |
| A2 | 22 | 0 | 0 | 0 |
| B | 20 | 0 | 0 | 0 |

Nền 10.228 tin. Tối đa 66 tin mới trên toàn kho, chưa đo chung một lượt. Lượt đo không in chữ bài, nên chưa biết đọc sai bao nhiêu.

## Đọc mẫu 03/12 (theo bài, KHÔNG theo 66 tin)
Lấy một lần trên DB máy thu, 17:14 VN, sha a841c565d, 0,53 giây, READ ONLY, không lỗi. Phiên P3 (máy) đọc, chưa có người đọc lại. A1, A2: tối đa 700 ký tự
đầu mỗi bài. B: 60 ký tự đầu và đoạn quanh «TTS»; bài nhiều căn đếm bằng mã. Mẫu bỏ trùng chữ, phủ mọi ngày trong kho, kể cả bài
không thành tin, nên lớn hơn 66.
| Phần | Bài | Một căn, đọc đúng số viết | Nhiều căn, giá gán nhầm chung |
|---|---|---|---|
| A1 «3.5xx» | 34 | 33 | 1 |
| A2 «9.xx tỷ» | 31 | 30 | 1 |
| B «TTS: 9,382 tỷ» | 125 | 92 | 33 |

- A2: số sàn thấp hơn giá thật tới gần 1 tỷ. 13 trong 31 bài có sàn từ 5 tỷ trở xuống, nên lệch có thể vượt 16%; «1.x tỷ» có thể lệch
  gần một nửa giá thật. Sai kiểu này có thể làm tin trông rẻ giả trong xếp «giá tốt».
- A1: lệch dưới 0,1 tỷ.
- B: 124 trong 125 bài thuộc một cụm dự án, lặp lại nhiều. Chặn bài có hơn một «TTS:» hay hơn một mã căn thì bỏ được 33 bài sai.
- A1 + B tối đa 44 tin (24 + 20), chưa trừ phần bị chặn và phần trùng; nền 10.228 tin.

Khuyến nghị: không làm GT10 trọn gói. Nếu làm, chỉ làm A1 và chặn bài nhiều căn.
