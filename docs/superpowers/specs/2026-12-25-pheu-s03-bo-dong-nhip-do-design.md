# HT102 phễu S03 bỏ qua dòng nhịp dò — thiết kế

## Vấn đề

ZC7 (chưa gộp) cho nhịp tim của máy thu gửi thêm một lời gọi «đã kiểm, không có tin mới» mỗi 15 phút. Lời gọi hỏng thì nhật ký hook có thêm
một dòng `<mốc giờ> beat lan-thu <mã>` (400, 401, 500, hoặc 000 khi không nối được). Hai bộ đọc nhật ký không biết loại dòng này nên đếm nó
thành một tin S03 và lấy giờ của nó làm giờ tin cuối.

Đo ngày 25/12 trên mã `67c46ff78`, nhật ký thử có 1 tin và 5 dòng nhịp tim, rồi thêm 4 dòng nhịp dò:

| Bộ đọc | Tin 7 ngày | Tin hôm nay | Giờ tin cuối (UTC) |
|---|---|---|---|
| Bản tin gửi cloud (`parseLog`) | 1 → 5 | 1 → 5 | 05:00 → 10:00 |
| Trang Thu thập ở máy thu (`readGateFunnel`) | 1 → 5 | 1 → 5 | 05:00 → 10:00 |

Nhật ký thật hôm nay có 659.761 dòng và chưa có dòng nhịp dò nào, vì ZC7 chưa chạy.

## Cách sửa

Mỗi bộ đọc thêm một phép bỏ dòng, đặt cạnh phép bỏ dòng `kev null` đang có: từ đứng ngay sau mốc giờ là `beat` thì bỏ dòng.

- `pipeline/lib/ops-flow.mjs`, hàm `parseLog`.
- `app/src/lib/collections-queries.ts`, hàm `readGateFunnel`.

Không thêm `beat` vào mẫu `/ (heartbeat|alert) /` đang có: mẫu ấy khớp ở bất kỳ đâu trong dòng, nên tin của một nhóm tên «Hội beat Hà Nội» sẽ
bị bỏ. Hàm đếm theo nhóm của trang Thu thập (`gateByGroup`) chỉ đọc dòng có `group=`, dòng nhịp dò không có, nên không sửa.

Tệp test mới của pipeline khai vào `pipeline/test-nua.json`. Test của app được bộ chạy tự nhận.

## Khác nhau có sẵn giữa hai bộ đọc, giữ nguyên

- Dòng không có mốc giờ: trang Thu thập đếm vào 7 ngày, bản tin bỏ. Nhật ký thật có 0 dòng như vậy.
- Dòng có mốc giờ hỏng: trang Thu thập lấy mốc hỏng làm giờ tin cuối và đếm vào nhóm, bản tin bỏ cả dòng.
- Tin có từ «alert» hay «heartbeat» trong tên nhóm hoặc nội dung: cả hai phễu bỏ; số theo nhóm của trang Thu thập vẫn đếm, của bản tin thì không.
