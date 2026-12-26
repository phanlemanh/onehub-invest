# HT27 — nơi đọc thước có kịp thấy lúc đỏ không

Đo ngày 21/12, chỉ đọc nhật ký thật ở máy thu. Lệnh và cách lấy bản cửa sổ: đầu tệp `rang/do-nhip-doc.mjs`.

## Ai gọi thước, bao lâu một lần

| Nơi đọc | Nhịp | Căn cứ |
|---|---|---|
| `check-freshness`, `audit-all`, `bao-cao-ngay --audit`, skill `ops-check` | người gõ tay, không có nhịp | không plist nào trong `~/Library/LaunchAgents` và không dòng crontab nào gọi các lệnh này |
| `push-ops-facts` và trang Ops | không đọc thước này | chúng dùng `scripts/lib/freshness.mjs`, trong đó không có thước đồng bộ cloud |
| VH18 (chưa làm), qua job `canh-bao-day` | khai 300 giây; đo thật giữa hai lượt: giữa 302, dài nhất 322 giây, trừ một lần nghỉ 6384 giây | plist `com.oneinvest.canh-bao-day`, 2809 lượt từ 11/12 |

Tới khi VH18 vào main, HT27 một mình chưa báo được cho ai.

## Kết quả

| | Cửa sổ 60 phút (đã bỏ) | Giữ đỏ tới lượt tốt (đang dùng) |
|---|---|---|
| Đợt đỏ | 70 | 14 |
| Phút đỏ | 2489 | 3059 |
| Đợt lọt, nhịp 300, 302, 322 giây, pha tệ nhất | 0 | 0 |
| Cặp lượt hỏng liền nhau lọt (trên 127), cùng nhịp | 0 | 0 |
| Lần nói «ổn» khi hai lượt gần nhất đều hỏng | 60 lần, 757 phút | 0 |
| Issue VH18 đóng rồi mở lại giữa cùng một sự cố | 38 tới 43 lần | 0 |

Trên giờ job `canh-bao-day` đã chạy thật (11/12 tới 21/12), cả hai luật lọt 0 trên 5 đợt và 0 trên 11 cặp. Khoảng đỏ của thước khớp phép
tính riêng không qua hàm của thước (14 đợt). Đợt ngắn nhất dài 9,7 phút.

Giới hạn:

- Hỏng–tốt–hỏng trong một giờ không đỏ. Đếm thẳng: 7 bộ ba hỏng–tốt–hỏng, 1 bộ có hai lượt hỏng cách nhau dưới 60 phút (07/12 13:05Z).
- Luật cửa sổ đỏ thêm 187 phút mà luật đang dùng không đỏ: 176 phút là phần còn đỏ sau khi đã có lượt tốt, 10 phút là ca 07/12.
- Người gõ tay một lần mỗi ngày thì gần như luôn trượt lúc đỏ. Báo tới người phải chờ VH18.
- Nơi đọc có nhịp 10 phút có thể lọt 1 đợt, 15 phút lọt tới 2 đợt. Job cảnh báo nghỉ dài (đã có một lần 106 phút) thì đợt nằm trọn trong
  lúc nghỉ sẽ lọt.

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
  giờ chạy thật của canh-bao-day (2812 lượt, 12-11T04:53:20Z → 12-21T02:12:26Z): đợt lọt 0/5, cặp lọt 0/11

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
  giờ chạy thật của canh-bao-day (2812 lượt, 12-11T04:53:20Z → 12-21T02:12:26Z): đợt lọt 0/5, cặp lọt 0/11

đợt chỉ «cửa sổ» có: 12-07T13:05:37Z 10.3′ · đợt chỉ «giữ đỏ» có: 0
đợt «cửa sổ» dưới 10 phút: 11-29T07:24:54Z 9.2′
«cửa sổ» nói ổn khi hai lượt xong gần nhất đều hỏng: 60 lần (55 lần đỏ lại sau đó), 757 phút, dài nhất 34.3 phút
issue đóng rồi mở lại giữa cùng một sự cố, nhịp 302 giây: 38–43 lần với «cửa sổ», 0 lần với «giữ đỏ» (14 sự cố)
đối chiếu độc lập «giữ đỏ»: khớp (14 đợt)
từng sự cố: 11-23T22:14:09Z 18.6′ · 11-25T00:11:24Z 627.3′ · 11-26T20:09:30Z 36.7′ · 11-28T17:57:57Z 339.2′ · 11-29T02:44:22Z 543.2′ · 12-05T09:42:36Z 309.7′ · 12-05T17:21:50Z 704.7′ · 12-09T12:59:32Z 9.7′ · 12-10T02:58:58Z 212.9′ · 12-11T04:54:39Z 161.2′ · 12-16T17:06:52Z 28.1′ · 12-17T06:04:25Z 9.9′ · 12-17T18:07:35Z 29.7′ · 12-18T01:36:59Z 27.6′
bộ ba hỏng–tốt–hỏng: 7, trong đó hai lượt hỏng kết thúc cách nhau dưới 60 phút: 1 (12-07T13:05:37Z)
phút chỉ «cửa sổ» đỏ: 187, gồm 176 phút sau khi đã có lượt tốt và 10 phút của hỏng–tốt–hỏng
lượt hỏng dài từ 60 phút hay bị giết: 1
```
