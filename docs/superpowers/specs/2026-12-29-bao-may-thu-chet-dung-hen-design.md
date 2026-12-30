# HT114 báo máy thu chết đúng hẹn — thiết kế

Hồ sơ: `_acceptance/bao-may-thu-chet-dung-hen/`. Hàng HT114 của `docs/plan/lo-trinh.json`. Đứng trên VH4 (`dead-man-ngoai-may`).

## Vấn đề

Job dead-man (VH4) chạy ngoài máy thu, ở GitHub. Nó mở issue khi máy thu ngừng đẩy số liệu quá 90 phút, và đóng issue khi có lại. Lịch khai 30 phút một lượt, nhưng GitHub không chạy đúng lịch ấy.

Đo ngày 29/12, 62 lượt theo lịch trong 17,4 ngày:

| | Khai | Thật |
|---|---|---|
| Lượt mỗi ngày | 48 | 3,6 |
| Khoảng cách giữa hai lượt | 30 phút | giữa 6,1 giờ · p90 13,3 giờ · dài nhất 18,0 giờ |
| Khoảng cách không quá 90 phút | mọi khoảng | 0 trong 61 |

Thử máy thu chết ở mọi phút của 17,4 ngày ấy, tính từ lần đẩy cuối tới lúc issue mở: trung vị 297 phút, p90 693, dài nhất 1.167; chỉ 7,3% trong 120 phút. VH4 hứa 120 phút, nhưng phép đo của VH4 chạy trên đồng hồ giả.

Ca thật sáng 29/12: lần đẩy cuối 06:44, issue mở 09:46, tức 182 phút. Số liệu đẩy lại từ 11:59 mà tới 14 giờ issue vẫn mở, vì chưa có lượt nào sau 09:45.

## So các lối

Đích: issue mở trong 120 phút sau lần đẩy số liệu cuối, và đóng trong 20 phút sau lần đẩy đầu tiên khi hồi. Trượt một nhịp thì mở chậm nhất 121 phút.

| Lối | Số đo | Chết tới lúc có issue | Khoá mới | Chết cùng máy thu? |
|---|---|---|---|---|
| Hôm nay: lịch GitHub `*/30` | 3,6 lượt mỗi ngày | giữa 297 phút, dài nhất 1.167 | không | không |
| A. Đổi phút cron sang `7,37` | xem dưới | không đổi, trừ khi may | không | không |
| **B. Vercel Cron gọi workflow, 15 phút một lần** | gọi tới lúc xong nhiều nhất 35 giây (35 lượt gọi thật) | dài nhất 106 phút, trượt một nhịp thì 121 | hai | không |
| C. Supabase hẹn giờ rồi gọi GitHub | cùng độ trễ gọi | như B | một | không |
| D. Dịch vụ canh nhịp bên ngoài (Healthchecks.io) | chưa đo | như B | một | không |
| E. Hẹn giờ trên Mac mini khác hay M5 | — | — | một | **có**: chung điện và mạng trong nhà |

**Lối A không giữ được mức hẹn.** Đo 589 lịch thật ở kho công khai khác, trong ba ngày 26–29/12:

- Lịch viết `*/n`: 2 trong 99 kho chạy đủ. Lịch liệt kê phút (`7,37`, `0,30`, `13,43`…): 126 trong 490 kho chạy đủ. Phần còn lại chạy khoảng 4 lượt mỗi ngày, đúng như kho mình.
- Chỉ tính tài khoản cá nhân như của mình, lịch liệt kê phút: 28 trong 276 chủ kho chạy đủ, tức 10%.
- 41 chủ kho có từ hai kho được đo thì 40 chủ có mọi kho cùng đủ hoặc cùng thiếu. Vậy GitHub cấp nhịp chủ yếu theo tài khoản, không theo cách viết phút. Tài khoản của mình đang ở nhóm thiếu.
- Phép đo này là so sánh giữa các kho, không phải thử trên kho mình. Đổi phút còn phải sửa tiêu chí AC-8 đã ký của VH4, và tài liệu GitHub nói lịch có thể trễ hay bị bỏ.

**Vì sao B hơn C và D.** B dùng chỗ đang chạy cổng Ops, gói Pro (lịch tới từng phút), không thêm nhà cung cấp, đổi bằng PR. C cần DDL trên cloud và chép khoá đã giải mã vào bảng hàng đợi. D cần thêm một tài khoản, một nơi giữ khoá.

**Biến thể B2: Vercel tự đọc số liệu và tự mở issue**, không gọi GitHub Actions. Khoá hẹp hơn: chỉ quyền issue ở kho cảnh báo riêng. Đổi lại phải viết lần thứ hai phần mở, đóng, chống trùng của VH4; lịch cũ vẫn chạy song song, hai chương trình không
chung khoá lượt nên có thể mở hai issue cho một sự cố.

**Đưa workflow sang kho cảnh báo riêng** thì khoá không chạm kho chính, nhưng kho riêng tính phút chạy, mỗi lượt làm tròn lên 1 phút: 96 lượt mỗi ngày là khoảng 2.900 phút mỗi tháng.

## Cách làm (lối B)

1. `app/vercel.json` thêm đúng một cron: `*/15 * * * *` gọi `/api/v1/ops/dead-man-timer`. Vercel chỉ chạy cron ở bản production, nên bản xem thử của PR không gọi gì.
2. Route `GET /api/v1/ops/dead-man-timer`:
   - thiếu một trong hai khoá ở môi trường → 503, không gọi ra ngoài;
   - sai hay thiếu `Authorization: Bearer <CRON_SECRET>` → 401, không gọi ra ngoài; phiên đăng nhập của người và khoá Ops chung cũng không qua;
   - đúng → một lời gọi `workflow_dispatch` tới `dead-man.yml` trên `main`, trần 10 giây. Trả lời 2xx thì 200; còn lại thì 502 kèm mã. Tài liệu GitHub hiện ghi mã 200, bản trước là 204, nên nhận mọi 2xx;
   - không đọc DB: DB cloud hỏng thì bộ hẹn giờ vẫn gọi, và job dead-man mở issue «không đọc được route» như VH4 đã định;
   - không gọi lại khi hỏng: lượt sau cách 15 phút.
   Kho, tên workflow, nhánh ghi cứng trong mã; không nhận tham số nào từ lời gọi.
3. Sổ bề mặt API thêm chế độ `cron`: route phải gọi hàm kiểm khoá cron, không nhận phiên người, không nhận khoá Ops chung. Bộ kiểm sổ đỏ khi route khai `cron` mà thiếu cổng. Danh sách chế độ ở `scripts/check-mcp-tools.mjs` và bảng kiểm kê route của bộ test app đổi theo.
4. Lịch GitHub `*/30` giữ nguyên làm đường dự phòng, nên AC-8 của VH4 không đổi. Hai đường cùng một nhóm chạy tuần tự, không mở trùng.
5. **Canh chính bộ hẹn giờ.** `scripts/dead-man.mjs`, sau khi xét xong ba khoá cũ, đọc các lượt `workflow_dispatch` của `dead-man.yml` (kho công khai). Lượt gọi gần nhất cũ hơn 60 phút (trượt bốn nhịp) → mở một issue `dm-hen-gio`. Hai lượt gọi gần nhất cách nhau không quá 20 phút → đóng. Còn lại thì giữ nguyên: một lượt chạy tay không đóng nhầm, nhịp đầu tiên sau khi sống lại không mở nhầm.
   Vẫn canh cả ở lượt không đọc được route. Chỉ bật khi biến kho `DEAD_MAN_HEN_GIO` là `1`; chưa bật thì không gọi thêm gì, và issue `dm-hen-gio` còn mở thì đóng. Bộ hẹn giờ chết thì chỉ còn lịch cũ phát hiện: giữa 4,5 giờ, p90 11 giờ, dài nhất 19 giờ (tính trên giờ của 62 lượt cũ).
6. Workflow thêm đúng một dòng `env` đưa biến ấy vào bước chạy. **PR chạm `.github/workflows` nên người bấm gộp.**
7. Lệnh đo chỉ đọc `node scripts/do-nhip-dead-man.mjs --tu <ngày> [--den <ngày>]`: số lượt theo từng đường, khoảng cách giữa, p95, dài nhất, tỉ lệ không quá 20 phút. Chỉ tính lượt chạy xong và xanh; lượt hỏng, bị bỏ, bị huỷ đếm riêng.

Vì sao 15 phút: nhịp 30 phút thì dài nhất 121 phút, vượt mức hẹn; 20 phút được 111; 15 phút được 106, còn chỗ gần đủ cho một nhịp trượt. 96 lượt mỗi ngày, kho công khai không tính phút chạy.

## Khoá

| Khoá | Để làm gì | Nằm ở đâu | Ai tạo |
|---|---|---|---|
| `CRON_SECRET` | route biết lời gọi đến từ Vercel | biến production của Vercel | Mạnh |
| `DEAD_MAN_DISPATCH_TOKEN` | gọi chạy workflow | biến production của Vercel | Mạnh |

Khoá thứ hai là fine-grained token, chỉ kho `onehub-invest`, chỉ quyền Actions ghi. Quyền ấy rộng hơn việc cần: lộ khoá thì người khác chạy hay dừng được workflow, bật tắt workflow, xoá nhật ký chạy. Không đẩy được mã, không đọc được secret. GitHub không có mức hẹp hơn cho việc này. Đặt hạn một năm và ghi ngày nhắc vào hồ sơ áp; hết hạn mà quên thì issue `dm-hen-gio` báo. Agent không tạo, không đọc, không giữ hai khoá.

Hai khoá đặt trước lúc gộp thì lần deploy của chính PR nhận luôn. Đặt sau thì phải deploy lại, vì Vercel chỉ đưa biến mới vào lần deploy kế.

## Sau khi gộp

Gộp là deploy lên production. Thứ tự: Mạnh đặt hai khoá → Mạnh gộp → đọc hai giờ đầu bằng lệnh đo → đủ 7 trong 8 nhịp thì đặt `DEAD_MAN_HEN_GIO=1` → lượt kế phải xanh và có dòng `dm-hen-gio … giu`, không thì đặt lại 0. Khoá đang có của bước chạy chỉ được cấp cho kho cảnh báo; tài liệu GitHub nói mọi token đều đọc được kho công khai, nhưng chưa thử thật. Bảy ngày sau đọc lại lệnh đo cho dòng «bật khi» của hàng.

Lùi: tắt cron bằng nút trong Vercel (không cần deploy), đặt `DEAD_MAN_HEN_GIO=0`, thu hồi token. Job dead-man về như hôm nay.

## Phát lại trên số liệu thật

Nhịp 15 phút trên nhật ký máy thu từ 11/12 tới 29/12, 1.694 lượt, chưa trừ issue của bộ cảnh báo trên máy thu:

| Cảnh báo | Nhịp 15 phút | 62 lượt lịch cũ |
|---|---|---|
| Số liệu ngừng | 2 lần: 17/12 (đứt 161 phút) và 29/12 (đứt 316 phút, mở sau 91 phút) | 1 lần; bỏ sót 17/12 |
| S03 đứt | 2 lần: 27/12 và 29/12 | 1 lần |

Khoảng đẩy dài nhất mà máy vẫn sống: 88,6 phút ngày 25/12 và 85,5 phút ngày 26/12. Ngưỡng 90 phút vì vậy sát mép: lượt đồng bộ chậm thêm vài phút là có báo nhầm. Hàng này không đổi ngưỡng; nếu bảy ngày đầu có báo nhầm thì đo lại rồi xin đổi.

## Bảng phủ ca

| Chiều | Giá trị (số đếm thật) | Ai đọc đầu ra |
|---|---|---|
| Khoảng đẩy số liệu, 820 khoảng từ 11/12 | ≤ 60 phút: 815 · 60–90: 3 · trên 90: 2 | job dead-man → issue |
| Kết cục đọc số liệu, 55 lượt cũ | đọc được 55 · hỏng 0 | job dead-man → issue «không đọc được» |
| Kết cục lượt canh, 65 lượt cũ | xanh 63 · hỏng 2 (chạy tay) · bị bỏ, bị huỷ 0 | lệnh đo, phần canh bộ hẹn giờ |
| GitHub trả lời lời gọi | nhận · từ chối · lỗi · treo (chưa có số, dùng đồ giả) | route → nhật ký Vercel |

## Ngoài phạm vi

- Điện thoại rung khi có issue này. Job dead-man mở issue bằng khoá của chính Mạnh, nên GitHub không báo cho Mạnh. Hàng này chỉ làm issue mở đúng giờ. Nối vào đường gọi của HT111 là việc riêng, sau khi thử điện thoại xong.
- Ngưỡng 90 phút và 60 phút của VH4 giữ nguyên.
- Vercel và GitHub cùng hỏng thì không có cảnh báo.
- Vercel ghi Cron Jobs sẽ được thay bằng Schedules, chưa có ngày. Khi ấy đổi chỗ khai, route giữ nguyên.
