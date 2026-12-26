# HT27 — số lần báo của ba đời luật trên nhật ký thật

Đo ngày 21/12 trên trọn `pipeline/logs/cloud-sync.log` của máy thu, từ dòng `JOB STEP` đầu tiên (17/11), chỉ đọc. Mỗi phút đưa cho thước
đúng phần nhật ký đã in tới phút ấy. Lệnh và cách lấy hai bản cũ: đầu tệp `rang/do-lai-nhat-ky.mjs`.

| | Cửa sổ 60 phút, giờ bắt đầu | Cửa sổ 60 phút, giờ kết thúc | Giữ đỏ tới lượt tốt (đang dùng) |
|---|---|---|---|
| Đợt đỏ | 71 | 70 | 14 |
| Phút đỏ | 1481 | 2549 | 3588 |
| Cặp lượt hỏng liền nhau không được báo (trên 127) | 2 | 0 | 0 |

- So với bản cửa sổ, luật đang dùng mất đúng một đợt: 07/12 13:05Z, hỏng–tốt–hỏng trong một giờ. Không có đợt nào mới ngoài các sự cố
  bản cửa sổ đã thấy; phần tăng là các khoảng bản cửa sổ nói «ổn» giữa sự cố.
- Đợt duy nhất «mở khi hai lượt xong gần nhất không cùng hỏng» là 23/11 13:27Z: một lượt bị giết rồi một lượt chết trước dòng giờ, cả hai
  hỏng thật. Phép kiểm tính nó lệch vì giờ của hai lượt ấy không ghi lại được, chỉ biết trước 22:14Z.
- Số phút đỏ chính thức là của `do-nhip-doc.md` (tính tới giây): 2489 với luật cửa sổ, 3059 với luật đang dùng, tức cái giá của việc đổi là
  thêm 570 phút. Bản này đếm từng phút nguyên và cao hơn chỉ vì ca 23/11: nó coi lượt bị giết là hỏng từ 13:27Z, bản kia chỉ tính từ
  22:14Z là lúc có giờ thật. Luật cửa sổ thêm 60 phút (2549), luật đang dùng thêm 529 phút (3588).
- Tổng 199 lượt hỏng khớp phép đếm riêng, không qua bộ dựng lượt: 198 dòng `JOB STEP … sync-cloud` mã khác 0 cộng 1 lượt bị giết.
- 34 lượt chết trước dòng giờ không ghi giờ, nên giờ của chúng là ước lượng (giờ «sync bắt đầu» kế tiếp); đỏ có thể sớm hơn thật vài phút
  hoặc muộn hơn một nhịp. Trước 17/11 chưa có dòng dùng để đo.

```
nhật ký từ 2026-11-17T02:05:00.000Z tới 2026-12-21T02:02:46.849Z: 1479 lượt, 199 hỏng (34 chết sớm, 1 mất dòng kết)
luật đầu (cửa sổ, giờ bắt đầu): 71 đợt báo, 13 ngày, 1481 phút đỏ
luật cửa sổ (giờ kết thúc): 70 đợt báo, 14 ngày, 2549 phút đỏ
luật mới (giữ đỏ tới lượt tốt): 14 đợt báo, 12 ngày, 3588 phút đỏ
phút chỉ luật mới đỏ: 1227 · phút chỉ luật cửa sổ đỏ: 188
đợt luật mới không chạm đợt cửa sổ nào (0): không
đợt cửa sổ mà luật mới không đỏ (1): 2026-12-07T13:06Z → 13:15Z
đợt có lượt treo (0): không
luật đầu (cửa sổ, giờ bắt đầu): 127 cặp lượt hỏng liền nhau, 2 cặp không được báo — kết thúc 2026-11-29T06:34Z, 07:24Z · 2026-12-16T16:21Z, 17:06Z
luật cửa sổ (giờ kết thúc): 127 cặp lượt hỏng liền nhau, 0 cặp không được báo
luật mới (giữ đỏ tới lượt tốt): 127 cặp lượt hỏng liền nhau, 0 cặp không được báo
đợt luật mới mở khi hai lượt xong gần nhất không cùng hỏng: 1 — 2026-11-23T13:27Z → 22:32Z
```
