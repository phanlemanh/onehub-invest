# HT111 cảnh báo tới điện thoại — hồ sơ áp

Hai bước tách nhau, mỗi bước lùi được riêng. Không migration, không plist mới, không đổi token, không chạm DB hay cloud.

| Bước | Khi nào | Ai cho phép |
|---|---|---|
| A. Đẩy hai tệp lên kho cảnh báo, thử điện thoại | trước Cổng Bằng chứng | **lời riêng của Mạnh**: «HT111 đẩy workflow và thử: đồng ý» |
| B. Gộp PR, kéo `main` vào checkout chính | sau chữ ký Cổng Bằng chứng | chữ ký ấy; giám sát gộp |

## 1. Lệnh áp

### A. Kho cảnh báo

```bash
gh repo clone phanlemanh/onehub-canh-bao <thư mục tạm>
node scripts/canh-bao-day/cai.mjs xuat-workflow --dich <thư mục tạm>
git -C <thư mục tạm> diff --stat
git -C <thư mục tạm> commit -am "ops: gọi người nhận khi S03 mất phiên (HT111)"
git -C <thư mục tạm> push origin main
```

`diff --stat` phải nêu đúng hai tệp: `.github/canh-bao/xu-ly.mjs` và `.github/workflows/canh-bao.yml`. Thấy tệp thứ ba thì dừng.

Từ lúc đẩy, mọi cảnh báo thật đi qua bộ xử lý mới. Bộ đẩy ở máy thu vẫn là bản cũ nên chưa cảnh báo thật nào gọi điện thoại.

Ngay sau đó, Mạnh kiểm năm chỗ trên điện thoại (`docs/ops/canh-bao-day.md`, mục «Cảnh báo tới điện thoại»), rồi:

1. Điện thoại khoá, gửi `--thu-dien-thoai mo`. Mạnh thả 👍 ở issue.
2. Ít nhất 10 phút sau, điện thoại khoá, gửi `--thu-dien-thoai nhac`. Phải thấy một bình luận mới ở chính issue ấy, không phải
   issue mới. Mạnh thả 👍 ở bình luận.
3. Sau khi có đủ hai 👍, gửi `--thu-dien-thoai dong`.
4. Mạnh nói đã thấy thông báo ở lượt nào. Lời ấy và các giờ vào `evidence/dien-thoai.md`.
5. Chép trả lời thật của lời gọi gán và của 👍 vào `scripts/canh-bao-day/fixtures/kho-nhan/` (lọc, soát tầng A), chạy lại E1, E4, E7.

Điện thoại không rung ở lượt 1 hay lượt 2: ghi đúng như thế, dừng, không trình ký.

### B. Máy thu

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

Lượt kế của bộ đẩy (nhịp 5 phút) là chạy thật. Không khởi động lại gì.

## 2. Số chạy thử

| Phép thử | Số |
|---|---|
| S03 mất phiên 13 giờ, chạy bộ đẩy thật trên gốc tạm | 1 issue, 1 lần gán, 2 bình luận nhắc đều có tên |
| Mười loại khác và S03 lý do khác, 39 ô, so với bản đang chạy (`da9a72909`) | 0 lần gọi, lời gọi giống hệt; S03 thêm đúng dòng `Đỏ từ` |
| Chuỗi tín hiệu 13 giờ có S03, S02, một job hỏng | cùng số lời gọi, cùng thứ tự, cùng giờ với bản đang chạy |
| Lệnh đo trên kho thật, từ 15/12 tới 28/12 | 1 lần cần người (issue 7), 6 issue không cần người, 0 dấu 👍 |

Lúc áp bước B mà không có issue S03 nào mở thì lượt đầu không gọi ai. Có một S03 mất phiên đang mở thì điện thoại rung đúng một lần ở lượt đầu.

## 3. Trạng thái trước

Đọc 28/12/2026. Đọc lại ngay trước khi áp; lệch thì dùng số mới để lùi.

- Kho cảnh báo: `main` ở `a80937be512b8f4af439c5b5ce36ca6406932c85`. Hai tệp trùng băm với `main` của kho này trước hàng: workflow `5ac39083b`, bộ xử lý `b2264fcb2`.
- 0 issue đang mở. Chưa có biến `NGUOI_NHAN`, nên người nhận là chủ kho.
- Tệp trạng thái của bộ đẩy: không phải sao lưu. Bản mới chỉ thêm dấu `canNguoi` vào mục `s03`; bản cũ bỏ qua dấu ấy.

## 4. Lùi

Lùi một bên không cần lùi bên kia: gói cũ với bộ xử lý mới, gói mới với bộ xử lý cũ đều mở, nhắc, đóng được.

- Kho cảnh báo: `git -C <thư mục tạm> revert --no-edit HEAD && git -C <thư mục tạm> push origin main`.
- Máy thu: PR hoàn lại, gộp, kéo `main`.
- Chỉ muốn điện thoại thôi rung: tắt thông báo của app GitHub. Không cần đổi gì ở máy.

## 5. Kiểm sau

Sau bước A:

- Mỗi lượt `--thu-dien-thoai` in `gửi: … thu-dien-thoai`, và lượt workflow tương ứng ở trang Actions xanh.
- `node scripts/canh-bao-day/do-nguoi-biet.mjs --tu <ngày thử> --thu-dien-thoai`: giờ người biết khớp giờ 👍 trên GitHub.

Sau bước B:

- `pipeline/logs/canh-bao-day.log` có `canh-bao-boc: lượt xong mã 0` cách nhau khoảng 5 phút, không có dòng lỗi mới.
- Lần S03 mất phiên kế tiếp: issue có người được gán và có dòng `Đỏ từ`; chạy lệnh đo ra một dòng có số phút.

Mỗi lần đổi người nhận hay đổi điện thoại: chạy lại cả ba lượt thử của bước A.
