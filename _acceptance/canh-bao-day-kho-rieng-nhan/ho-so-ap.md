# Hồ sơ áp lên máy thu — canh-bao-day-kho-rieng-nhan (VH17)

**Khi nào và ai làm.** Chuyển đích cảnh báo từ `phanlemanh/onehub-coord` sang kho nhận SAU khi PR gộp. Đích gửi là hằng trong mã;
launchd chạy mã từ checkout chính `~/dev/onehub-invest`, nên đổi kho xảy ra đúng lúc GS kéo `main` — không cài lại plist (lượt cài
lại duy nhất là của VH15). Việc của từng người:

- Mạnh: tạo kho nhận (Hỏi-1), tạo token mới, thay tệp token, thu hồi token cũ (Hỏi-2). Đây là cam kết ra ngoài kho, cần lời riêng
  của Mạnh; chữ ký Cổng Bằng chứng không thay lời ấy.
- Người vận hành (ZV qua tin GIAO của LL): đẩy workflow lên kho nhận, chạy phép thử quyền và diễn tập, gỡ workflow cũ ở kho điều
  phối.
- GS: gộp PR, kéo `main` vào checkout chính đúng lúc Mạnh sẵn sàng thay tệp token.

Agent và ZV không tạo, không đọc, không in, không cầm token. Lệnh dưới chỉ trỏ ĐƯỜNG tệp qua `CANH_BAO_TOKEN_TEP`. Không có bước
DB hay cloud.

Tên kho nhận dưới đây là khuyến nghị `phanlemanh/onehub-canh-bao`. Mạnh đặt tên khác ở Hỏi-1 thì đổi hằng `KHO_MAC_DINH` trong
`scripts/lib/canh-bao/gui.mjs` trước khi gộp (một dòng, cùng PR này).

## 1. Trạng thái trước (ghi lại trước khi áp)

```bash
node scripts/canh-bao-day/cai.mjs kiem
```

Mong đợi: `com.oneinvest.canh-bao-day: đã nạp` (VH1b đã cài với `onehub-coord`). Ghi dòng log cuối.

```bash
gh issue list -R phanlemanh/onehub-coord --label canh-bao --state open --limit 50
```

Ghi số issue `canh-bao` đang mở ở kho điều phối. Issue đang mở ở đó KHÔNG tự chuyển sang kho nhận: lượt đầu sau khi đổi thấy tệp
trạng thái ghi kho cũ, ghi dòng `canh-bao: đổi kho …`, bỏ phần điều kiện cũ và mở issue mới ở kho nhận cho mọi điều kiện còn đỏ
(thiết kế §2.3); issue cũ ở kho điều phối đóng tay (bước 9) chỉ sau khi issue mới đã có ở kho nhận.

Ghi `ls -l ~/.config/onehub/canh-bao-day.token` (chỉ quyền và giờ sửa, không mở tệp).

## 2. Số chạy thử

- Giả lập, đo bằng ca `VH17-AC-1` (`scripts/canh-bao-day/kho-nhan.test.mjs`, xanh ở mọi vòng chấm, gần nhất là làn ghim M5
  `repin-20261206T144857Z-36947` trên `1b4c43ce9`):
  - Đầu-cuối: soát 22 lời gọi `gh`, 0 lời gọi mang `onehub-coord`; issue mở ở kho nhận 34′ sau cấy (nhịp 300 giây); issue đóng sau 2 lượt hồi.
  - Đổi kho giữa sự cố: khoảng hở 2 lượt thoát 4; issue ở kho nhận mở ngay lượt đầu có token đúng, đóng sau 2 lượt hồi; bản mới
    gọi `gh` 10 lần, 0 lời gọi mang `onehub-coord`.
- Ma trận phép thử quyền `VH17-AC-3`, đủ 10 ô: hai ô ĐẠT (404, 404, 404, 204) và (404, 403, 403, 204) thoát 0; bốn ô lệch
  ((200,…) «đọc được kho điều phối», (…204…) «ghi được kho điều phối», (…201…) «ghi được nội dung kho điều phối», (…, 404)
  «không gửi được kho nhận») và bốn ô lỗi mạng (một ô cho mỗi lời gọi, «không kiểm được») thoát 6. `--kiem-thu-hoi`: 401 thoát 0,
  200 thoát 6, lỗi mạng thoát 6.

## 3. Lệnh áp

1. **Mạnh tạo kho nhận** riêng tư `phanlemanh/onehub-canh-bao`, không mẫu, không mã. Settings → Actions → cho phép Actions. Watch
   → Custom → Issues, để thông báo issue tới máy và điện thoại như ở kho điều phối.
2. **Người vận hành đẩy workflow lên kho nhận** (trước gộp được — job thật chưa gửi tới kho này):

   ```bash
   node scripts/canh-bao-day/cai.mjs xuat-workflow --dich <bản sao onehub-canh-bao>
   ```

   Commit và đẩy hai tệp `.github/workflows/canh-bao.yml`, `.github/canh-bao/xu-ly.mjs` lên kho nhận.
3. **Mạnh tạo token mới** theo `docs/ops/canh-bao-day.md` mục Token (chỉ kho nhận; Contents đọc-ghi, Issues chỉ đọc, Metadata chỉ
   đọc). Giữ sẵn, CHƯA thay tệp. Trên trang token, đọc «Repository access» và ghi số kho đã chọn — phải là 1, đúng kho nhận.
   Phép thử quyền ở bước 6 không thấy được kho thứ hai nếu lỡ chọn thêm (GitHub không cho token tự liệt kê kho của nó).
4. **GS gộp PR và kéo `main`** khi Mạnh báo sẵn sàng thay tệp:

   ```bash
   git -C ~/dev/onehub-invest pull --ff-only origin main
   ```

5. **Mạnh thay tệp token** ngay sau bước 4, cùng khung 5′. Trước khi thay, Mạnh chép tệp token cũ sang
   `~/.config/onehub/canh-bao-day.token.cu` quyền `0600` (dùng ở bước 8 để chứng đã thu hồi; không ai mở tệp này). Rồi dán token
   mới vào `~/.config/onehub/canh-bao-day.token`, giữ quyền `0600`.

   **Khoảng hở.** Từ bước 4 tới bước 5, mã mới gửi tới kho nhận bằng token cũ (chỉ có quyền trên kho điều phối): lượt gửi lỗi,
   thoát 4. Bộ đẩy giữ việc `mo` để lượt sau gửi lại (luật VH1), nên cảnh báo trễ chứ không mất. Ghi số dòng `LỖI GỬI` trong
   khoảng này.
6. **Phép thử quyền lần một:**

   ```bash
   CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token node scripts/canh-bao-day/cai-boc.mjs --kiem-quyen
   ```

   Mong đợi: bốn dòng — đọc kho điều phối 404, gửi dispatch kho điều phối 404 hoặc 403, tạo blob ở kho điều phối 404 hoặc 403,
   gửi kho nhận 204 — rồi `kiem-quyen: ĐẠT`, thoát 0. Bước 6 là lần đầu mã đọc đầu ra `gh` thật cho 204 và 404: lệch khuôn thì
   thoát 6 «không kiểm được»; dừng và báo nguyên dòng, không sửa tay.
   Thoát 6 → dừng, báo dòng lệch, không đi tiếp. Lúc này token cũ chưa thu hồi nhưng đã rời máy: phép thử chứng token ĐANG dùng.
7. **Diễn tập sự cố thật qua kho nhận** — bốn bước của `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md` mục 5, thay
   `phanlemanh/onehub-coord` bằng kho nhận ở mọi lệnh `gh issue list`. Mong đợi: đúng 1 issue `canh-bao` khoá `s03` mở ở kho
   nhận, giờ mở − giờ cấy ≤ 35′; đóng sau hai lượt hồi; 0 issue mới ở kho điều phối.
8. **Mạnh thu hồi token cũ** có quyền trên kho điều phối (GitHub → Fine-grained tokens → chọn token tạo cho VH1b → Revoke), và mọi
   token khác còn quyền Contents trên `onehub-coord` tạo theo runbook VH1b. Rồi chứng đã thu hồi:

   ```bash
   CANH_BAO_TOKEN_TEP=~/.config/onehub/canh-bao-day.token.cu node scripts/canh-bao-day/cai-boc.mjs --kiem-thu-hoi
   ```

   Mong đợi: `token đã thu hồi` (HTTP 401), thoát 0. Thoát 6 «token cũ còn sống» → Mạnh thu hồi lại đúng token rồi chạy lại.
   Xanh thì Mạnh xoá `~/.config/onehub/canh-bao-day.token.cu`.
9. **Người vận hành gỡ workflow cũ ở kho điều phối:** xoá `.github/workflows/canh-bao.yml` và `.github/canh-bao/xu-ly.mjs` khỏi
   `phanlemanh/onehub-coord` (commit, đẩy). Đóng tay các issue `canh-bao` còn mở ở đó, bình luận «chuyển sang kho nhận».
10. **Phép thử quyền lần hai** — cùng lệnh bước 6. Mong đợi: `kiem-quyen: ĐẠT`.

## 4. Cách lùi

- Trước bước 8 (token cũ chưa thu hồi): Mạnh dán lại token cũ vào tệp; GS mở PR đảo commit đổi hằng (`git revert`), gộp, kéo
  `main`. Bộ đẩy gửi lại tới kho điều phối, workflow cũ ở đó vẫn còn.
- Sau bước 8: lùi cần token mới trên kho điều phối — chính điều vòng này gỡ — nên lùi chỉ khi Mạnh chấp nhận lại rủi ro ấy; mặc
  định sửa tiến ở kho nhận.
- Kho nhận hỏng (Actions tắt, workflow lỗi): sửa ở kho nhận; bộ đẩy giữ việc `mo` và gửi lại mỗi lượt.

## 5. Lệnh kiểm sau

Bước 6, 7, 8 và 10 ở trên là lệnh kiểm. Báo XONG kèm số thật cạnh số chạy thử: bốn mã HTTP của mỗi lượt phép thử quyền (so
404, 404/403, 404/403, 204), mã của `--kiem-thu-hoi` (so 401), số kho token mới đã chọn (so 1), số phút từ cấy tới issue mở ở kho nhận (so số giả lập ở mục 2, ngưỡng 35′), số lượt hồi tới khi đóng (so 2), số
dòng `LỖI GỬI` trong khoảng hở, số issue mới ở kho điều phối (so 0). Lệch thì dừng và báo, không tự sửa cho khớp.
