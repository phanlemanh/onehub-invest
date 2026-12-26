# HT93 bỏ lịch S16 khỏi cảnh báo — thiết kế

Hồ sơ: `_acceptance/bo-lich-s16-khoi-canh-bao/`. Hàng HT93 của `docs/plan/lo-trinh.json`.

## Vấn đề

Lịch `s16-thuoc-tinh` đã gỡ khỏi máy thu lúc 00:13 ngày 24/12. Bảng job của bộ cảnh báo vẫn liệt nó. Mỗi 5 phút nhật ký bộ cảnh báo thêm một dòng «job
s16-thuoc-tinh không đo được», và lượt khô của VH5 trên máy thu đỏ vì dòng ấy. Người đọc nhật ký quen mắt với một dòng báo sai thì dễ bỏ qua dòng thật.

## Cách làm

| Tệp | Sửa |
|---|---|
| `scripts/lib/canh-bao/job.mjs` | bỏ hai dòng: dòng S16 của `BANG_JOB` và chú thích mã 40 ngay trên nó; không thêm dòng nào |
| `scripts/canh-bao-job.test.mjs` | bỏ dòng S16 của bảng viết tay và của ca «mã không tính»; hai ca đọc bản chụp cũ («23 nhãn chụp 21/12», «chuỗi trích» 14 ngày) khai S16 là job đã gỡ, giữ nguyên số của lúc chụp |
| `scripts/canh-bao-bo-lich-s16.test.mjs` | tệp mới, ca `HT93-AC-1` và `HT93-AC-3` |
| `docs/ops/canh-bao-day.md` | bỏ dòng S16 của bảng; thêm mục «Bật lại một lịch đã bỏ» |

Bảng còn 19 job. Ngưỡng, mã không tính và thứ tự của 19 job kia giữ nguyên. Ca mới nằm ở tệp riêng vì phép đo của `theo-doi-job-db-tu-len` đòi mọi ca trong
`scripts/canh-bao-job.test.mjs` mang tên `VH5-`.

## Bật lại S16 thì sao

- Lịch vừa nạp lại mà chưa ai thêm dòng: mỗi lượt bộ cảnh báo in «nhãn launchd com.oneinvest.s16-thuoc-tinh không ở bảng bật hay chưa bật — chưa theo dõi».
  Cơ chế này đã có. Nó chỉ ghi nhật ký, không mở issue, nên người bật lịch phải thêm dòng.
- Dòng cần thêm lại, chép nguyên vào `BANG_JOB`: `{ nhan: "s16-thuoc-tinh", ten: "s16-thuoc-tinh", nguong: 1, boQua: [40] }`. Mã 40 là mất phiên đăng nhập, đã
  có cảnh báo đăng nhập riêng. Test và sổ tay thêm dòng tương ứng.
- Cảnh báo đăng nhập của S16 không nằm ở bảng job nên không đổi.

## Hai hồ sơ đã ký bị đụng chữ

| Hồ sơ | Điều đã ký | Sau hàng này |
|---|---|---|
| `don-bao-dong-gia` (VH5) | AC-3 nêu `s16-thuoc-tinh` mã 40 không tính là đỏ | lịch không còn được theo dõi; mã không tính của `thu-so-s06` còn nguyên |
| `theo-doi-job-db-tu-len` (HT82) | lượt khô đọc đủ 20 job; phép đo so tên ca và đếm cứng 25 dòng của hai bảng | còn 19 job, 24 dòng; phép đo ấy đỏ nếu chạy lại |

Không sửa hai hồ sơ ấy. Lưới trước khi gộp chỉ xét hồ sơ có tệp trong PR, nên hàng này không bị chặn. Ai ghim lại `theo-doi-job-db-tu-len` về sau sẽ gặp phép đo đỏ
và phải sửa nó khi ấy.

## Lối đã loại

- **Chuyển S16 sang bảng «chưa bật» kèm lý do:** hết dòng báo sai, nhưng khi lịch chạy lại thì cũng không còn dòng «chưa theo dõi» nào nhắc, tức là câm.
- **Cho bộ cảnh báo bỏ qua mọi nhãn vắng:** một lịch rơi khỏi máy ngoài ý muốn sẽ không ai biết.

## Bảng phủ

| Cảnh | Mong | Tiêu chí |
|---|---|---|
| S16 không ở máy (hôm nay) | không dòng nào về S16, 19 job đọc đủ | AC-1, AC-2 |
| S16 bật lại, chưa thêm dòng | mỗi lượt một dòng «chưa theo dõi», không báo đỏ | AC-3 |
| S16 bật lại, đã thêm dòng | mã 1 báo đỏ, mã 40 không | AC-3 |
| 19 job khác | giữ ngưỡng, mã không tính, thứ tự | AC-1 |
