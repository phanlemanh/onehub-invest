# HT27 — nơi đọc thước có kịp thấy lúc đỏ không

Đo ngày 21/12, chỉ đọc nhật ký thật ở máy thu. Lệnh: `node _acceptance/cloud-sync-hong-phai-bao/rang/do-nhip-doc.mjs`.

## Ai gọi thước, bao lâu một lần

| Nơi đọc | Nhịp | Căn cứ |
|---|---|---|
| `check-freshness`, `audit-all`, `bao-cao-ngay --audit`, skill `ops-check` | người gõ tay, không có nhịp | không plist nào trong `~/Library/LaunchAgents` và không dòng crontab nào gọi các lệnh này |
| `push-ops-facts` và trang Ops | không đọc thước này | chúng dùng `scripts/lib/freshness.mjs`, trong đó không có thước đồng bộ cloud |
| VH18 (chưa làm), qua job `canh-bao-day` | khai 300 giây; đo thật giữa hai lượt: giữa 302, dài nhất 322 giây, trừ một lần nghỉ 6384 giây | plist `com.oneinvest.canh-bao-day`, 2809 lượt từ 11/12 |

## Kết quả

Ở nhịp 300, 302 và 322 giây, thử mọi pha: lọt 0 trên 70 đợt đỏ và 0 trên 127 cặp lượt hỏng liền nhau. Trên giờ job đã chạy thật
(11/12 tới 21/12): lọt 0 trên 5 đợt và 0 trên 11 cặp. Đợt đỏ ngắn nhất dài 9,2 phút. Giữ luật cửa sổ 60 phút.

Giới hạn:

- Người gõ tay một lần mỗi ngày thì hầu như luôn trượt lúc đỏ, với luật nào cũng vậy. Báo tới người phải chờ VH18.
- Nơi đọc có nhịp từ 10 phút trở lên thì có thể lọt; 15 phút lọt tới 3 đợt.
- Khi job cảnh báo nghỉ dài (đã có một lần 106 phút) thì đợt đỏ nằm trọn trong lúc nghỉ sẽ lọt.

## Điều phép đo thấy thêm, chưa đổi luật

Luật cửa sổ tắt đỏ giữa sự cố: 60 lần thước nói «ổn» trong khi hai lượt xong gần nhất đều hỏng, tổng 757 phút, dài nhất 34,3 phút.
Với nhịp VH18 và luật đóng issue sau hai lượt không đỏ của VH1, cùng 14 sự cố ấy sẽ làm issue đóng rồi mở lại 38 tới 43 lần. Luật «giữ đỏ
tới khi có một lượt tốt» cho 14 đợt, 3059 phút đỏ (luật cửa sổ 2489), 0 lần đóng mở lại, và cũng lọt 0 ở nhịp 5 phút.

## Số in ra

```
nhật ký 11-17T02:17:27Z → 12-21T02:02:46Z: 1479 lượt đã kết thúc, 127 cặp lượt hỏng liền nhau

luật «cửa sổ 60 phút»: 70 đợt đỏ, 2489 phút đỏ, đợt ngắn nhất 9.2 · 10.3 · 11.9 · 13.7 · 14.7 · 18.7 phút, dài nhất 258.6 phút
  phần đỏ ngắn nhất của một cặp: 9.2 · 11.9 · 13.7 · 14.7 · 18.7 · 19 phút
  nhịp 60 giây: đợt lọt tệ nhất 0/70 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 300 giây: đợt lọt tệ nhất 0/70 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 302 giây: đợt lọt tệ nhất 0/70 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 322 giây: đợt lọt tệ nhất 0/70 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 600 giây: đợt lọt tệ nhất 1/70 (trung bình 0.1), cặp lọt tệ nhất 1/127 (trung bình 0.1)
  nhịp 900 giây: đợt lọt tệ nhất 3/70 (trung bình 1.0), cặp lọt tệ nhất 2/127 (trung bình 0.7)
  nhịp 1800 giây: đợt lọt tệ nhất 17/70 (trung bình 13.5), cặp lọt tệ nhất 16/127 (trung bình 12.8)
  nhịp 3600 giây: đợt lọt tệ nhất 40/70 (trung bình 37.3), cặp lọt tệ nhất 41/127 (trung bình 38.9)
  nhịp 86400 giây: đợt lọt tệ nhất 70/70 (trung bình 68.3), cặp lọt tệ nhất 127/127 (trung bình 121.8)
  giờ chạy thật của canh-bao-day (2810 lượt, 12-11T04:53:20Z → 12-21T02:02:21Z): đợt lọt 0/5, cặp lọt 0/11

luật «giữ đỏ tới lượt tốt»: 14 đợt đỏ, 3059 phút đỏ, đợt ngắn nhất 9.7 · 9.9 · 18.6 · 27.6 · 28.1 · 29.7 phút, dài nhất 704.7 phút
  phần đỏ ngắn nhất của một cặp: 9.7 · 9.9 · 18.6 · 18.6 · 18.6 · 18.6 phút
  nhịp 60 giây: đợt lọt tệ nhất 0/14 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 300 giây: đợt lọt tệ nhất 0/14 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 302 giây: đợt lọt tệ nhất 0/14 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 322 giây: đợt lọt tệ nhất 0/14 (trung bình 0.0), cặp lọt tệ nhất 0/127 (trung bình 0.0)
  nhịp 600 giây: đợt lọt tệ nhất 1/14 (trung bình 0.0), cặp lọt tệ nhất 1/127 (trung bình 0.0)
  nhịp 900 giây: đợt lọt tệ nhất 2/14 (trung bình 0.7), cặp lọt tệ nhất 2/127 (trung bình 0.7)
  nhịp 1800 giây: đợt lọt tệ nhất 3/14 (trung bình 1.9), cặp lọt tệ nhất 32/127 (trung bình 12.8)
  nhịp 3600 giây: đợt lọt tệ nhất 6/14 (trung bình 4.3), cặp lọt tệ nhất 40/127 (trung bình 27.3)
  nhịp 86400 giây: đợt lọt tệ nhất 14/14 (trung bình 11.9), cặp lọt tệ nhất 127/127 (trung bình 110.2)
  giờ chạy thật của canh-bao-day (2810 lượt, 12-11T04:53:20Z → 12-21T02:02:21Z): đợt lọt 0/5, cặp lọt 0/11

đợt chỉ «cửa sổ» có: 1 · đợt chỉ «giữ đỏ» có: 0
đợt «cửa sổ» dưới 10 phút: 11-29T07:24:54Z 9.2′
«cửa sổ» nói ổn khi hai lượt xong gần nhất đều hỏng: 60 lần (55 lần đỏ lại sau đó), 757 phút, dài nhất 34.3 phút
issue đóng rồi mở lại giữa cùng một sự cố, nhịp 302 giây: 38–43 lần với «cửa sổ», 0 lần với «giữ đỏ» (14 sự cố)
```

Số phút đỏ ở đây (2489) thấp hơn `do-lai-nhat-ky.md` (2549) đúng 60 phút: ca 23/11 có một lượt bị giết không rõ giờ, bản kia ước thêm một
khoảng đỏ 60 phút lúc 13:27Z, bản này không tính.
