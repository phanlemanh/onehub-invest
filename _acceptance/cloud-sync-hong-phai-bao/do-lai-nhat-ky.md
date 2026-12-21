# HT27 — số lần báo trước và sau khi tính theo giờ kết thúc

Đo ngày 21/12 trên trọn `pipeline/logs/cloud-sync.log` của máy thu, từ dòng `JOB STEP` đầu tiên (17/11), chỉ đọc. Mỗi phút đưa cho thước
đúng phần nhật ký đã in tới phút ấy. Lệnh và cách lấy bản cũ: đầu tệp `rang/do-lai-nhat-ky.mjs`.

```
nhật ký từ 2026-11-17T02:05:00.000Z tới 2026-12-21T01:49:08.849Z: 1478 lượt, 199 hỏng (34 chết sớm, 1 mất dòng kết)
luật cũ (giờ bắt đầu): 71 đợt báo, 13 ngày, 1481 phút đỏ
luật mới (giờ kết thúc): 70 đợt báo, 14 ngày, 2549 phút đỏ
luật lối đã bỏ (giờ bắt đầu, cửa sổ 90 phút): 39 đợt báo, 15 ngày, 3379 phút đỏ
phút chỉ luật mới đỏ: 1068 · phút chỉ luật cũ đỏ: 0
đợt chỉ luật mới có (6): 2026-11-23T13:27Z → 14:26Z · 2026-11-25T06:58Z → 07:09Z · 2026-11-28T17:58Z → 18:16Z · 2026-11-29T07:25Z → 07:34Z · 2026-11-29T08:06Z → 08:24Z · 2026-12-16T17:07Z → 17:21Z
đợt luật mới bỏ mất (0): không
đợt có lượt treo (0): không
luật cũ (giờ bắt đầu): 127 cặp lượt hỏng liền nhau, 2 cặp không được báo — kết thúc 2026-11-29T06:34Z, 07:24Z · 2026-12-16T16:21Z, 17:06Z
luật mới (giờ kết thúc): 127 cặp lượt hỏng liền nhau, 0 cặp không được báo
luật lối đã bỏ (giờ bắt đầu, cửa sổ 90 phút): 127 cặp lượt hỏng liền nhau, 0 cặp không được báo
đợt luật mới không có đủ 2 lượt hỏng trong 60 phút trước đó: 1 — 2026-11-23T13:27Z → 14:26Z
```

- Không đợt nào của luật cũ bị mất. Số đợt giảm từ 71 xuống 70 vì vài đợt nối liền nhau; số phút đỏ tăng vì lượt hỏng dài giờ được
  giữ đúng 60 phút tính từ lúc nó kết thúc.
- Đợt 23/11 13:27Z có hai lượt hỏng thật: một lượt bị giết (mất dòng kết) và một lượt chết trước dòng giờ. Phép kiểm cuối tính nó là
  «không đủ 2» vì giờ kết của cả hai được ước về phía muộn, sau phút bắt đầu đỏ. Không phải báo thừa.
- Đuôi 2 MB mà lệnh thật đọc có 365 lượt, 17 hỏng (`rang/log-that.mjs`); số ở trên là trọn nhật ký.
- Dòng dùng để đo chưa có trước 17/11, nên giai đoạn đó không đo được.
- Tổng 199 lượt hỏng khớp phép đếm riêng, không qua bộ dựng lượt: 198 dòng `JOB STEP … sync-cloud` mã khác 0 cộng 1 lượt bị giết.
- Giới hạn của phép đo: 34 lượt chết trước dòng giờ không ghi giờ, nên giờ của chúng là ước lượng (giờ «sync bắt đầu» kế tiếp). Phép kiểm
  «báo thừa» dùng cùng cách ước đó, không độc lập với 34 lượt này.
- Nới cửa sổ lên 90 phút mà giữ giờ bắt đầu cũng bắt được hai cặp bị sót, nhưng 3379 phút đỏ, nhiều hơn 830 phút so với luật mới.
