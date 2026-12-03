# Thẻ sửa lời AC-1 và AC-8 — VH1 (chờ Mạnh)

**Đây là sửa tiêu chí SAU KHI đã thấy số đo.** Hợp đồng, evals và ngưỡng trong mã chưa đổi; chờ anh chọn.

Mã VH1 ở `b0bfce1cd`: 15/15 test xanh, 8 nhát phá thử đều đỏ đúng chỗ, phát lại sự cố 13/11 (AC-7) ĐẠT — issue `s03` mở
01:05Z (11′ sau lúc rơi), đúng 1 issue, nhắc 5 lần cách 6 giờ, đóng 11:20Z sau dòng `up` 11:13Z.

Phát lại tuần khoẻ (AC-8) trên bản chép log thật, khoảng 23/11 10:00Z → 30/11, ra **33 issue** (trần ≤ 5):

| Loại | Số issue | Căn cứ |
|---|---|---|
| `facts-cu` | 25 | Báo ĐÚNG theo định nghĩa hiện tại nhưng vô dụng: một lượt cloud-sync mất ~38′ (bước `sync-cloud` 1.883–1.891 giây, đo ở log 26/11), nên hai lần đẩy facts cách nhau ~53′ > ngưỡng 45′. Theo ngày: 23/11 4 · 24/11 5 · 25/11 3 · 26/11 11 · 28/11 1 · 29/11 1. |
| `s03` | 7 | 6 issue trong tối 23/11 — ngày chuyển máy thu sang Mac mini — là sự cố THẬT (chuỗi heartbeat DOWN dài, kênh đứt rồi nối lại nhiều lần). 1 issue 26/11 02:40–03:00Z (xem dưới). |
| `auth-fail-S02` | 1 | THẬT: S02 hỏng đăng nhập từ 13/11, dòng `AUTH FAIL [S02]` mỗi đêm 12:05Z. Một issue mở suốt khoảng, nhắc mỗi 6 giờ. |

## Câu 1. Ngưỡng `facts-cu` (lời AC-1: «mở ở 45′01″ mà không ở 45′00″»)

- **(A) — GS khuyên.** Đặt ngưỡng theo chu kỳ đẩy thật: báo khi facts cũ hơn HAI chu kỳ (≈ 110′, làm tròn **120′**), tức
  «lỡ trọn một lượt đẩy» mới là sự cố. Giữ được tín hiệu thật.
- **(B)** Hạ `facts-cu` thành WARN cục bộ, không mở issue, cho tới khi cloud-sync < 45′/lượt. Đây là tắt còi.
- **(C)** Giữ 45′, chấp nhận báo kinh niên (~25 issue/tuần).

## Câu 2. Khoảng «tuần khoẻ» (lời AC-8: «7 ngày gần nhất»)

- **(A) — GS khuyên.** Đo trên khoảng không có sự cố thật đã ghi sổ: **24/11 00:00Z → 30/11**. Số issue ngày 23/11 ghi riêng
  làm bằng chứng báo đúng (6 issue `s03` trong tối chuyển máy).
- **(B)** Giữ 7 ngày gần nhất, nâng trần từ 5 lên số anh chọn.

## Đếm thử theo (1A) + (2A)

Chạy thật trên bản chép (sửa tạm trong cây, đã hoàn lại, không commit): **2 issue — KẾT: đạt.**

| Issue | Mở → đóng | Thật hay giả |
|---|---|---|
| `auth-fail-S02` | 24/11 00:00Z (còn đỏ từ dòng 23/11) → 28/11 14:15Z | Thật — S02 hỏng đăng nhập. Đóng 28/11 vì 26 giờ không có dòng mới (bộ thu S02 thôi chạy). |
| `s03` | 26/11 02:40Z → 03:00Z | Chưa rõ, nghiêng về giả của phép đo: heartbeat DOWN 02:22Z và 02:37Z với `accs=0/0 reason=unknown` (lệnh trạng thái quá giờ, không phải kênh báo mất nối), up lại 02:53Z; bộ canh L6(d) cũng báo 02:38Z. |

Không có issue `facts-cu` nào trong khoảng ở ngưỡng 120′.

## Ghi thêm (chuyển GS cho mốc MSV2)

cloud-sync 38′/lượt làm dữ liệu trên cloud cũ ~53′ ở mọi lúc. Số này là việc riêng, không phải của VH1.

## Trả lời mẫu

```text
Câu 1: A; Câu 2: A
```
