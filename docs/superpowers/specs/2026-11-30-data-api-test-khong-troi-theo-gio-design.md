# Hàng nền `data-api-test-khong-troi-theo-gio` — test data-api không đỏ ngẫu nhiên theo giờ chạy (30/11, M5)

Hàng nền GS giao 30/11 sau khi PB4 vòng 1 mất một vòng chấm vì một ca chập chờn (mã lộ trình GS cấp sau, dự kiến PB23). T2,
không mặt người nhìn. Nhánh `fix/data-api-test-khong-troi-theo-gio` cắt từ `origin/main` 14a852d3f, không gộp main.

## 1. Đo (S0, bản chép M5 dữ liệu tới 28/11)

| Lượt | Ca đỏ | Số |
|---|---|---|
| PB4 tự kiểm, cả bộ test data-api, 30/11 lần 1 | PB20-AC-2 `minBelowMedianPct=-5 khong-bed` | 24684 ≠ 24683, ca chạy 322 s |
| PB4 tự kiểm, cả bộ test data-api, 30/11 lần 2 | PB20-AC-2 `-5 khong-bed`, `-5 bed-2` | 24680 ≠ 24679, 8630 ≠ 8628, ca chạy 370 s |
| PB4 vòng 1 chấm-1 (GS báo) | PB20-AC-2 `-5 khong-bed` | 24627 ≠ 24624 |
| Riêng `listings-tham-so.test.ts`, cùng cây | — (xanh) | ca chạy 3,0 s |
| Riêng tệp PB20 + tệp PB4 cùng lượt | — (xanh) | ca chạy 3,0 s |

Gốc: route `/v1/listings` ở chế độ căn giá tốt lọc `t.last_seen >= now() - interval '45 days'`
(`data-api/src/routes/listings.ts`, hai nhánh bảng hạng và thước CG8). Ô kẹp của PB20-AC-2 so TRỌN tập listingKey của hai truy
vấn (`-5` với `0`, `60` với `50`) bằng cách đi hết các trang 200 tin — hai lượt quét cách nhau vài trăm ms tới vài phút. Bản chép
dữ liệu là ảnh tĩnh (tin mới nhất 28/11 08:44Z) còn `now()` chạy: tin nằm sát mốc 45 ngày rơi khỏi cửa sổ giữa hai lượt quét.
Đếm lúc S0: 160 tin có `last_seen` trong 3 giờ đầu phía trong mốc (≈ 53 tin/giờ, gần một tin mỗi phút). Ca chạy riêng mất 3 giây
nên hiếm khi trúng; trong cả bộ test ca chậm tới 5–6 phút (vì sao chậm: ngoài phạm vi, §5) nên gần như lượt nào cũng trúng.

Tái hiện (S0): cấy 1.200 tin có hạng giá với `last_seen` trải 100 ms một tin từ mốc 45 ngày (120 giây) rồi chạy riêng tệp PB20 ở
`main` → PB20-AC-2 đỏ «trọn tập khác trọn tập của 0 (8894 ≠ 8871)», «(2900 ≠ 2899)».

Rà mọi ca cùng kiểu (S0):
- `data-api/src/**` chỉ có một điều kiện theo giờ chạy: mốc 45 ngày ở hai dòng của `listings.ts` (cùng mốc).
- `data-api/test/*.test.ts`: chỉ ô kẹp của PB20-AC-2 so hai lượt quét trên dữ liệu thật qua mốc ấy. Các tệp khác cấy tin của riêng
  chúng với `last_seen = now() - 1 ngày` hay `- 3 ngày` — xa mốc, không trôi. `auth-dong.test.ts` có vòng chờ 10 giây theo đồng hồ
  máy, không so dữ liệu.
- Ca PB2-AC-11 đỏ ở một lượt em chạy cả bộ trên mã `main` là do cách chạy: em chép `data-api/` ra ngoài kho git bằng
  `git archive`, ca không đọc được mốc so (`PB2_GIT_ROOT` không đặt), báo «mốc so hỏng» trong 22 ms. Không phải ca chập chờn —
  đính chính lời báo GS trước đó.

## 2. Phương án — đóng băng dải sát mốc trong DB thử

Tệp `data-api/test/listings-tham-so.test.ts` thêm một ca chạy ĐẦU TIÊN, `PB20-DB đóng băng dải sát mốc 45 ngày`:
- Dời mọi tin (`sale_offers`, mọi `kind`) có `last_seen` trong 6 giờ đầu phía trong mốc
  (`now() - 45 ngày ≤ last_seen < now() - 45 ngày + 6 giờ`) vào sâu hơn: `last_seen = now() - 45 ngày + 12 giờ`. Tin đang ở trong
  cửa sổ vẫn ở trong (không đổi tập hôm nay), và không tin nào rơi ra trong 12 giờ tới; tin ngoài cửa sổ không đổi.
- Khẳng định dải 6 giờ còn 0 tin; in số tin đã dời. Thông điệp ghim khi đỏ «PB20 đóng băng mốc 45 ngày hỏng: <n> tin còn sát mốc».
- Khẳng định quan hệ trước/sau (gap-probe P1): số tin trước mốc, số tin trong cửa sổ, băm tập (`offer_id`, `last_seen`) của mọi tin
  ngoài dải — ba số bằng nhau trước và sau lượt dời. Bước dời viết thiếu cận dưới (kéo tin cũ vào cửa sổ) hay sai dấu (đẩy tin ra)
  thì đỏ «PB20 đóng băng đổi tin ngoài dải»; probe có ô phá-thử bỏ cận dưới.
- Chỉ chạy được trên DB thử: khoá ở đầu tệp (PB20) ném lỗi lúc nạp mô-đun, TRƯỚC khi định nghĩa ca nào — ca mới không thể chạy
  trước khoá. Probe có ô chạy tệp trên một DB tạm tên không chứa `_suite_`.
- Mốc 45 ngày ở hai nhánh của route (bảng hạng, thước CG8) cùng đọc `t.last_seen` của tập ghép `tapGhep` dựng từ `sale_offers`
  (`listings.ts`), nên một lượt dời trên `sale_offers` phủ cả hai. Trên bản chép, `offer_price_rank` có 159.408 dòng nên PB20-AC-2
  chỉ đi nhánh bảng hạng; nhánh CG8 chỉ chạy khi bảng hạng rỗng.
- Ba ca PB20-AC-1..3 không đổi một dòng: ma trận 22 + 18 + 14 ô, ô kẹp vẫn so TRỌN tập qua mọi trang (lời Mạnh trả lại PB20 ở Cổng
  Bằng chứng: «AC-2 so trọn tập, không so trang đầu»).

Sáu giờ ≫ thời gian cả bộ test (≈ 6 phút trên M5); dời tới +12 giờ để lượt đếm khẳng định (dùng `now()` mới hơn) không đếm nhầm
chính các tin vừa dời.

### Vì sao không lối khác

- **Cho phép lệch vài tin trong phép so** — nới thước: ô `60` so `50` của PB20 bắt lỗi bỏ kẹp bằng chênh nhỏ (0 ≠ 11, 0 ≠ 5 lúc
  phá-thử PB20), và trái lời Mạnh «so trọn tập». Chết.
- **Route nhận «giờ tham chiếu» qua biến môi trường để test cố định `now()`** — lối sống, nhưng GS phán 30/11 (câu cách làm,
  không đem tới Mạnh): «Hỏi-1 chữa ở TEST (đóng băng giờ tham chiếu/ảnh chụp dữ liệu trong test; không thêm tham số giờ vào route
  công khai chỉ để test)». Loại.
- **So hai lượt quét trong cùng một ảnh chụp giao dịch** — route lấy kết nối từ pool, mỗi câu một giao dịch; test không giữ được
  ảnh chụp. Chết.
- **Bản dump đóng băng như E8 của `enrich-nguoi-s03`** — dữ liệu tĩnh nhưng `now()` vẫn chạy, dải sát mốc vẫn trôi. Không chữa gốc.

## 3. Bảng phủ ca

| Chiều | Giá trị | Số ở DB / đo | AC | Ai đọc phía sau |
|---|---|---|---|---|
| dải sát mốc | tin trong 6 giờ đầu phía trong mốc (còn 0) · tin ngoài cửa sổ (đếm + băm không đổi) · tin sâu trong cửa sổ (đếm + băm không đổi) | 160 tin / 3 giờ lúc S0 | AC-1, AC-2 | người chấm mọi hàng data-api |
| ca PB20 | AC-1 (22 ô) · AC-2 (18 ô, ô kẹp so trọn tập) · AC-3 (14 ô) | — | AC-1 | GS gộp |
| chiều đỏ | test ở merge-base · sau hàng · sau hàng bỏ đóng băng · bỏ cận dưới · DB ngoài mẫu thử — bốn ô đầu cấy 1.200 tin trải 120 giây | 8894 ≠ 8871 lúc tái hiện | AC-2 | người chấm |
| không lan | cả bộ test data-api hai lượt liền · ranh giới tệp · `data-api/src/**` không đổi · typecheck | 45 ca trên main 14a852d3f, chạy hai lượt | AC-3, AC-4 | GS gộp |

Ngoài phạm vi, vì sao: ca PB20-AC-2 chậm từ 3 giây (chạy riêng) lên 322–370 giây trong cả bộ — đo được, chưa rõ gốc; đóng băng làm
nó hết đỏ dù chậm. GS phán 30/11: «Hỏi-2 tìm vì sao ca chậm tách HÀNG RIÊNG, hàng này chỉ chữa tính chập chờn». Mã route
không đổi.

## 4. Không chạm UI, không chạm dữ liệu thật

Không mặt người nhìn: bỏ đặc tả UX và design-pass. Bước ghi chỉ chạy trên DB thử của riêng lượt (`db/db-thu.sh --chay`), bị xoá khi
lệnh dừng; DB `oneinvest` dùng chung không bị chạm.
