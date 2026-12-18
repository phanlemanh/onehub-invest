# Cổng Phạm vi, duyệt lại: sửa AC-3 của HT14 (nâng Next.js 16.4.6) — khách chỉ nhận br

**Anh quyết một điều:** sửa tiêu chí AC-3 cho đúng việc Next 16.4.6 làm được. Máy khuyên **sửa**.

## Chuyện gì xảy ra

AC-3 anh duyệt ngày 05/12 đòi: API của app trả bản nén `gzip` cho khách nhận gzip, và trả bản nén `br` cho khách nhận br. Lượt chấm
vòng 1 (CG12 chấm trên M5 ở 7a5f43e) ra đúng năm dòng đỏ. Ở cả ba API, khách chỉ nhận br luôn được bản **không nén**.

Đây không phải lỗi của bản nâng. Bộ nén mà Next gắn vào `next start` không biết nén br:

- `app/node_modules/next/dist/server/lib/router-server.js:144`: Next gọi `next/dist/compiled/compression` khi `compress` không tắt.
- Bộ `compiled/compression` chỉ chọn giữa `gzip`, `deflate`, `identity`. Không có br.
- Đo thật bộ nén ấy của Next 16.4.6 ngày 05/12 lúc 06:13:38Z, bằng `probes/do-nen-next.cjs`. Máy chủ http tạm, không chạm DB:

| Khách gửi `accept-encoding` | Nhận | Byte | Giải nén ra đúng JSON |
|---|---|---|---|
| `identity` | không nén | 7891 | đúng |
| `br` | không nén | 7891 | đúng |
| `gzip` | gzip | 1407 | đúng |
| `gzip, deflate, br` (trình duyệt) | gzip | 1407 | đúng |
| `br, gzip` | gzip | 1407 | đúng |

- Lượt chấm vòng 1 trên bản dựng thật cùng kết quả: cả ba API đều trả «không nén» cho khách br và gzip cho khách gzip. Nhật ký trên M5:
  `~/.local/share/onehub/cham/ht14-r1/10/`.
- Trên Vercel, lớp CDN có nén br cho khách hay không: **chưa kiểm**.

Nghĩa là: khách nào đọc được gzip (mọi trình duyệt) đều nhận bản nén; khách chỉ đọc br nhận bản không nén, vẫn đúng dữ liệu.

## Lựa chọn

| Lối | Làm gì | Được | Mất |
|---|---|---|---|
| **1. Sửa AC-3 (khuyến nghị)** | Viết lại tiêu chí theo đúng việc Next làm | Đo đúng thay đổi của 16.4.6, không thêm mã | Không có br ở `next start`; trình duyệt vẫn nhận gzip |
| 2. Tự viết lớp nén br | Thêm mã nén br vào app | Có br | Ngoài vùng của hàng, thêm mã phải giữ; GS không cho |

Đổi sau khi gộp là một PR đảo lại, không mất dữ liệu.

## AC-3 sau khi sửa

Hôm nay (đã duyệt):
> Then … khách `identity` không bị nén; khách `gzip` nhận `gzip`, khách `br` nhận `br`; giải nén một lần ra đúng JSON bản không nén …

Sẽ thành:
> Then cả ba API trả 200 và có dữ liệu; khách `identity` không bị nén; khách chỉ nhận `br` nhận bản không nén, đúng JSON; khách
> `gzip` và khách giống trình duyệt (`gzip, deflate, br`) nhận `gzip`, giải nén một lần ra đúng JSON; `content-length` nếu có khớp số
> byte; `/api/zalo-media` chưa đăng nhập vẫn 404.

Kèm theo, đã duyệt riêng (GS 05/12):
- So «đúng JSON» là so nội dung, bỏ `generatedAt` và thứ tự dòng. Lý do: `/api/v1/asset-stats` ghi giờ của từng lần gọi, và thứ tự dòng
  cùng tên phường đổi giữa hai lần gọi.
- Chiều đỏ trên 16.4.2 giữ nguyên: bản cũ chưa nén nên khách gzip nhận bản không nén, và phép đo đỏ.

## Anh gõ ở phiên P3

```text
HT14 AC-3: duyệt
```

Gõ xong, máy làm tiếp:
1. Sửa `contract.md` AC-3 và câu `expected` của E3, ghi lại chữ duyệt kèm dòng sổ.
2. Sửa probe đo `gzip, deflate, br` → gzip và `br` → không nén.
3. Đẩy nhánh và gửi M5 chấm vòng 2.

Muốn khác thì gõ `HT14 AC-3: sửa: <điều cần đổi>`.
