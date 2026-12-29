# Hồ sơ áp: HT114 báo máy thu chết đúng hẹn

Không migration, không ghi cơ sở dữ liệu, không đổi gì trên máy thu. Gộp PR là deploy lên production. Nơi đổi: Vercel (hai khoá, một cron) và một biến kho trên GitHub.

| Bước | Việc | Ai làm |
|---|---|---|
| 1 | Tạo hai khoá, đặt vào Vercel | **Chỉ Mạnh** |
| 2 | Bấm gộp PR (PR chạm `.github/workflows`) | **Chỉ Mạnh** |
| 3 | Đọc hai giờ đầu | Phiên giữ việc |
| 4 | Bật canh bộ hẹn giờ, kiểm lượt kế | Phiên giữ việc, sau khi Mạnh ký Cổng Bằng chứng |
| 5 | Đọc lại sau bảy ngày | Phiên giữ việc |

Agent không tạo, không đọc, không giữ khoá nào trong hai khoá này.

## 1. Hai khoá, đặt trước khi gộp

Đặt trước thì lần deploy của chính PR nhận luôn. Đặt sau khi gộp thì phải bấm Redeploy, vì Vercel chỉ đưa biến mới vào lần deploy kế.

| Khoá | Để làm gì | Tạo ở đâu | Đặt ở đâu |
|---|---|---|---|
| `CRON_SECRET` | Route biết lời gọi đến từ Vercel | Sinh ngẫu nhiên trên máy Mạnh | Vercel, chỉ môi trường Production, loại Sensitive |
| `DEAD_MAN_DISPATCH_TOKEN` | Route gọi GitHub chạy workflow | GitHub, fine-grained token | Như trên |

**`CRON_SECRET`.** Lệnh này sinh khoá thẳng vào bộ nhớ tạm, không in ra màn. Trong lịch sử gõ chỉ có câu lệnh, không có khoá:

```bash
openssl rand -hex 32 | tr -d '\n' | pbcopy
```

Vào Vercel, dự án `onehub-invest`, Settings → Environment Variables, thêm biến `CRON_SECRET`, chỉ chọn Production, bật Sensitive, dán.

**`DEAD_MAN_DISPATCH_TOKEN`.** Vào GitHub, Settings → Developer settings → Fine-grained tokens → Generate new token:

- Tên `onehub-dead-man-timer`. Hạn 365 ngày.
- Repository access: Only select repositories, chỉ chọn `onehub-invest`.
- Permissions: Repository permissions → **Actions: Read and write**. Mục Metadata: Read tự kèm. Không chọn thêm quyền nào.

Bấm nút chép của GitHub rồi dán thẳng vào Vercel như trên. Quyền ấy rộng hơn việc cần: ai có khoá thì chạy, dừng, bật, tắt được workflow và xoá được nhật ký chạy. Không đẩy được mã, không đọc được secret. GitHub không có mức hẹp hơn.

Đặt xong cả hai thì xoá bộ nhớ tạm:

```bash
pbcopy < /dev/null
```

**Hạn và ngày nhắc.** Khoá tạo quanh ngày gộp nên hết hạn khoảng cuối tháng 12/2027. Ngày nhắc gia hạn: **30/11/2027**. Phiên giữ việc ghi hạn thật vào nhật ký áp khi Mạnh báo đã tạo.

## 2. Gộp

Mạnh bấm gộp khi CI xanh. Vercel deploy xong thì trang Cron Jobs của dự án có đúng một dòng `/api/v1/ops/dead-man-timer`, `*/15 * * * *`.

## 3. Đọc hai giờ đầu

Thay giờ bằng giờ deploy xong:

```bash
node scripts/do-nhip-dead-man.mjs --tu 2026-12-30T02:00:00Z
```

Dòng `bộ hẹn giờ hay gọi tay` phải có **ít nhất 7 lượt sau hai giờ** (đủ là 8), khoảng giữa 15 phút.

Không có lượt nào thì xem nhật ký của route trên Vercel:

| Thấy | Nghĩa là | Làm gì |
|---|---|---|
| Trả 503 | Thiếu một trong hai khoá ở lần deploy này | Mạnh đặt khoá, bấm Redeploy |
| Trả 401 | Khoá cron của lần deploy khác khoá Vercel đang gửi | Mạnh bấm Redeploy |
| `dead-man-timer: 401` | GitHub không nhận khoá gọi: sai hay hết hạn | Mạnh tạo khoá mới |
| `dead-man-timer: 403` hay `404` | Khoá gọi thiếu quyền Actions, hay chọn sai kho | Mạnh sửa quyền của khoá |
| `dead-man-timer: het-gio` hay `mang` | GitHub không trả lời | Chờ nhịp sau |

## 4. Bật canh bộ hẹn giờ

Chỉ bật khi mục 3 đủ 7 nhịp:

```bash
gh variable set DEAD_MAN_HEN_GIO -R phanlemanh/onehub-invest --body 1
```

Lượt kế (trong 15 phút) phải **xanh** và nhật ký có dòng `dead-man: dm-hen-gio · song · giu`:

```bash
gh run view "$(gh run list -R phanlemanh/onehub-invest --workflow dead-man.yml -L 1 --json databaseId --jq '.[0].databaseId')" -R phanlemanh/onehub-invest --log | grep dm-hen-gio
```

Lượt đỏ, hay không có dòng ấy: đặt lại 0 ngay rồi tìm nguyên nhân. Việc này cần kiểm thật vì khoá của bước chạy chỉ được cấp cho kho cảnh báo; tài liệu GitHub nói nó vẫn đọc được kho công khai, nhưng chưa thử.

```bash
gh variable set DEAD_MAN_HEN_GIO -R phanlemanh/onehub-invest --body 0
```

## 5. Sau bảy ngày

Thay ngày bằng ngày sau ngày bật:

```bash
node scripts/do-nhip-dead-man.mjs --tu 2026-12-31
```

Dòng `mọi đường`: ít nhất **95%** khoảng cách không quá 20 phút, và khoảng dài nhất không quá 60 phút. Trước khi có bộ hẹn giờ: giữa 6,1 giờ, dài nhất 18,0 giờ, 0%.

## 6. Khi khoá gọi hết hạn

Cron vẫn chạy nhưng GitHub từ chối: route trả 502, nhật ký Vercel có `dead-man-timer: 401`. Job chỉ còn chạy theo lịch cũ của GitHub. Lượt lịch cũ đầu tiên sau 60 phút mở issue `dm-hen-gio` ở kho cảnh báo; thường mất 4,5 giờ, dài nhất 19 giờ.
Trong lúc ấy máy thu chết thì vẫn báo, nhưng chậm như trước. Mạnh tạo khoá mới theo mục 1, thay trong Vercel, bấm Redeploy. Hai nhịp liền nhau tới thì issue tự đóng.

## 7. Cách lùi, không cần deploy

1. Phiên giữ việc đặt `DEAD_MAN_HEN_GIO` về 0 (lệnh ở mục 4). Issue `dm-hen-gio` còn mở thì lượt sau tự đóng.
2. Mạnh vào Vercel, dự án `onehub-invest`, Settings → Cron Jobs, bấm Disable Cron Jobs.
3. Mạnh thu hồi token `onehub-dead-man-timer` trên GitHub.

Job dead-man về đúng như trước: lịch `*/30` của GitHub, ba cảnh báo cũ.

## 8. Chưa có trong hàng này

Issue mở đúng giờ nhưng **điện thoại chưa rung**: job mở issue bằng khoá của chính Mạnh nên GitHub không báo cho Mạnh. Việc làm rung đi theo HT111 cảnh báo tới điện thoại.
