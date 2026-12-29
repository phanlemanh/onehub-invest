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

Trang từng bước cho Mạnh, có nút chép lệnh: `huong-dan-hai-khoa.html` cạnh tệp này.

Đặt trước thì lần deploy của chính PR nhận luôn. Đặt hay thay sau khi gộp thì phải **deploy lại**, vì Vercel chỉ đưa biến mới vào lần deploy kế.

**Cách deploy lại** (mọi chỗ «deploy lại» dưới đây là cách này). Vercel, dự án `onehub-invest`, Deployments, tìm bản Production đang chạy, bấm nút ba chấm, chọn Redeploy. Trong hộp xác nhận, **bỏ chọn «Use project's Ignore Build Step»**: dự án có luật bỏ qua bản dựng khi `app/` không đổi, còn chọn ô ấy thì bản mới có thể bị huỷ (Canceled) và khoá mới không vào. Chờ bản mới ở trạng thái Ready và là bản Current. Bước này suy từ tài liệu Vercel, chưa thử trên dự án.

| Khoá | Để làm gì | Tạo ở đâu | Đặt ở đâu |
|---|---|---|---|
| `CRON_SECRET` | Route biết lời gọi đến từ Vercel | Sinh ngẫu nhiên trên máy Mạnh | Vercel, chỉ môi trường Production, loại Secret (tên cũ: Sensitive) |
| `DEAD_MAN_DISPATCH_TOKEN` | Route gọi GitHub chạy workflow | GitHub, fine-grained token | Như trên |

**`CRON_SECRET`.** Lệnh này sinh khoá thẳng vào bộ nhớ tạm, không in ra màn. Trong lịch sử gõ chỉ có câu lệnh, không có khoá:

```bash
openssl rand -hex 32 | tr -d '\n' | pbcopy
```

Vào Vercel, dự án `onehub-invest`, Environment Variables, thêm biến `CRON_SECRET`, Type chọn Secret, chỉ chọn Production, dán, Save.

**`DEAD_MAN_DISPATCH_TOKEN`.** Vào GitHub, Settings → Developer settings → Fine-grained tokens → Generate new token:

- Tên `onehub-dead-man-timer`. Hạn 365 ngày.
- Repository access: Only select repositories, chỉ chọn `onehub-invest`.
- Permissions: Repository permissions → **Actions: Read and write**. Mục Metadata: Read tự kèm. Không chọn thêm quyền nào.

Bấm nút chép của GitHub rồi dán thẳng vào Vercel như trên. Quyền ấy rộng hơn việc cần: ai có khoá thì chạy, chạy lại, dừng, bật, tắt được workflow, duyệt được lượt chạy của PR từ fork, xoá được nhật ký, tệp kết quả và bộ nhớ đệm của lượt chạy. Không đẩy được mã, không đọc được secret. GitHub không có mức hẹp hơn.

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
| Không có dòng nào của route | Cron không chạy: bị tắt, hay bản đang chạy cũ hơn HT114 | Xem trang Cron Jobs; bản cũ thì deploy lại từ `main` |
| Trả 503 | Thiếu một trong hai khoá, hay `CRON_SECRET` ngắn hơn 16 ký tự, ở lần deploy này | Mạnh đặt khoá, deploy lại |
| Trả 401 đúng mỗi 15 phút | `CRON_SECRET` có dấu cách hay xuống dòng lúc dán | Mạnh sinh và dán lại, deploy lại |
| Trả 401 lẻ tẻ | Người lạ gọi địa chỉ công khai của route | Không làm gì: route đã từ chối |
| `dead-man-timer: 401` | GitHub không nhận khoá gọi: sai hay hết hạn | Mạnh tạo khoá mới, deploy lại |
| `dead-man-timer: 403` hay `404` | Khoá gọi thiếu quyền Actions, hay chọn sai kho | Mạnh sửa quyền của khoá |
| `dead-man-timer: 422` | GitHub không nhận lời gọi: workflow bị tắt, hay `main` không còn khai `workflow_dispatch` | Phiên giữ việc xem trang Actions |
| `dead-man-timer: 410` | GitHub đã bỏ phiên bản API `2022-11-28` (hẹn 10/03/2028) | Sửa mã route |
| `dead-man-timer: 5` và hai số | GitHub lỗi | Chờ nhịp sau |
| `dead-man-timer: het-gio` hay `mang` | GitHub không trả lời; `mang` lặp mãi có thể là kho đã đổi tên | Chờ nhịp sau; lặp quá một giờ thì xem tên kho |

## 4. Bật canh bộ hẹn giờ

Chỉ bật khi mục 3 đủ 7 nhịp:

```bash
gh variable set DEAD_MAN_HEN_GIO -R phanlemanh/onehub-invest --body 1
```

Ghi giờ đặt, rồi xem các lượt **bắt đầu sau giờ ấy và đã chạy xong** (thay giờ trong lệnh):

```bash
gh run list -R phanlemanh/onehub-invest --workflow dead-man.yml --created ">2026-12-30T04:00:00Z" --status completed --json databaseId,conclusion,createdAt
```

Chưa có lượt nào thì chờ; lượt cũ hơn giờ đặt không có dòng cần tìm nên không được dùng để kết luận. Có rồi thì đọc nhật ký của lượt ấy (thay số):

```bash
gh run view 123456789 -R phanlemanh/onehub-invest --log | grep dm-hen-gio
```

Phải thấy lượt **xanh** và dòng `dead-man: dm-hen-gio · song · giu`.

Lượt ấy đỏ, lượt ấy xanh mà không có dòng trên, hay quá 40 phút không có lượt nào: đặt lại 0 ngay rồi tìm nguyên nhân. Việc này cần kiểm thật vì khoá của bước chạy chỉ được cấp cho kho cảnh báo; tài liệu GitHub nói nó vẫn đọc được kho công khai, nhưng chưa thử.

```bash
gh variable set DEAD_MAN_HEN_GIO -R phanlemanh/onehub-invest --body 0
```

## 5. Sau bảy ngày

Thay ngày bằng ngày sau ngày bật:

```bash
node scripts/do-nhip-dead-man.mjs --tu 2026-12-31
```

Đạt khi đủ **ba** điều: dòng `mọi đường` có ít nhất **95%** khoảng cách không quá 20 phút; khoảng dài nhất không quá 60 phút; và dòng cuối `lượt xanh cuối cách lúc cuối của khoảng đo` không quá 20 phút. Thiếu điều thứ ba thì bộ hẹn giờ vừa chết vẫn đọc ra 100%. Trước khi có bộ hẹn giờ: giữa 6,1 giờ, dài nhất 18,0 giờ, 0%.

## 6. Khi khoá gọi hết hạn

Cron vẫn chạy nhưng GitHub từ chối: route trả 502, nhật ký Vercel có `dead-man-timer: 401`. Job chỉ còn chạy theo lịch cũ của GitHub. Lượt lịch cũ đầu tiên sau 60 phút mở issue `dm-hen-gio` ở kho cảnh báo; thường mất 4,5 giờ, dài nhất 19 giờ.
Trong lúc ấy máy thu chết thì vẫn báo, nhưng chậm như trước. Mạnh tạo khoá mới theo mục 1, thay trong Vercel, rồi deploy lại theo mục 1. Hai nhịp liền nhau tới thì issue tự đóng.

Bấm chạy workflow bằng tay hai lần cách nhau dưới 20 phút cũng làm issue đóng, dù bộ hẹn giờ còn chết; 60 phút sau nó mở lại. Muốn thử khoá mới thì chờ nhịp của Vercel, đừng bấm tay.

**Lùi bản deploy (Instant Rollback)** về bản trước HT114 cũng làm cron mất theo, vì khai báo cron và khoá đi cùng bản deploy. Lùi xong thì xem lại trang Cron Jobs.

## 7. Cách lùi, không cần deploy

1. Phiên giữ việc đặt `DEAD_MAN_HEN_GIO` về 0 (lệnh ở mục 4). Issue `dm-hen-gio` còn mở thì lượt sau tự đóng.
2. Mạnh vào Vercel, dự án `onehub-invest`, trang Cron Jobs (tài liệu hiện ghi ở thanh bên, mục Schedules; bản cũ nằm trong Settings), bấm Disable Cron Jobs.
3. Mạnh thu hồi token `onehub-dead-man-timer` trên GitHub.

Job dead-man về đúng như trước: lịch `*/30` của GitHub, ba cảnh báo cũ.

## 8. Chưa có trong hàng này

Issue mở đúng giờ nhưng **điện thoại chưa rung**: job mở issue bằng khoá của chính Mạnh nên GitHub không báo cho Mạnh. Việc làm rung đi theo HT111 cảnh báo tới điện thoại.
