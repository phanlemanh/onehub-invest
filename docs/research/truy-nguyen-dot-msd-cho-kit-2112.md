# Truy nguyên đợt MSD: thời gian mất vào đâu, và kit cần sửa gì

Đợt Delivery Loop `msd-nam-vong`, kit 3.10.0, mở 20/12/2026 13:43Z. **Số chốt lúc 21/12/2026 08:22Z; đợt khi đó vẫn đang chạy.**
Mục K9, K13 tới K16 và «Khoá có sẵn mà chưa bật» có thêm sự việc sau mốc, tới 11:48Z, ghi rõ từng chỗ; các bảng phút không đổi. Chỉ đọc và đo: không sửa kit, không sửa mã sản phẩm. Mọi giờ là UTC. Số liệu thô: `truy-nguyen-dot-msd-cho-kit-2112.json`.

## Kết luận

1. **59% thời gian chấm không cho kết quả dùng được.** 35 lượt chấm đã kết thúc tốn 3.482 phút; 2.059 phút là phí. Chỉ 2 lượt
   tới được bước chờ người ký (NG5, BT9), thêm NK2 sau mốc chốt. Cả ba vẫn còn ca đỏ trong bộ test `scripts/`, bộ mà CI chạy
   còn lượt chấm thì không (K9).
2. **Trần thời gian là chỗ mất lớn nhất: 12 lượt, 1.150 phút.** Bộ test `pipeline_that` cần 71–113 phút. Kit mặc định cắt ở
   30 phút; kho nâng lên 90 phút, vẫn dưới mức cần. Kit có sẵn số đo thời lượng nhưng không dùng để báo trước.
3. **Sự cố 06:24Z ngày 21/12 gần như chắc chắn do một lệnh `pkill` của tác tử chấm.** Lệnh ấy trên macOS khớp vỏ lệnh nền của mọi
   phiên Claude Code cùng máy. Đã tái hiện phần khớp mẫu. Cộng một lần `kill` nhầm khác, mất 286 phút.
4. **Khe chấm gần như luôn có chủ (92–98%), nên cấp khe nhanh hơn không giúp nhiều.** Muốn nhanh phải bớt phút phí trong lượt.
5. **Một phần lớn là việc của kho này, không phải của kit**: 5 lượt, 619 phút hỏng vì test dùng chung (đụng vai DB, ca treo, bản
   chép dữ liệu cũ). Mục «Việc của kho này» tách riêng.
6. **Khoá có sẵn đáng bật nhất là `suites_from_ci`: mô phỏng bớt 1.037 phút, tức 30% thời gian chấm.** Khoá đứng kế trong thứ tự bật,
   `pre_push_premerge`, thì chưa nên bật: nó không tránh được lần đỏ nào của đợt và sẽ chặn đẩy hồ sơ đang chờ ký (K13).
   Sau khi viết ý này, Mạnh đã quyết không bật `suites_from_ci`, và `pre_push_premerge` đã bật trên `main` (xem mục «Khoá có sẵn»).

So với chạy tay: chưa có số đo chạy tay của cùng bảy hàng, nên tài liệu này không kết luận kit nhanh hay chậm hơn. Nó cho biết trần
cải thiện: bỏ được phần phí thì cùng số lượt có ích chỉ cần khoảng 1.422 phút chấm.

## Phút phí theo nhóm

Quy tắc: mỗi lượt vào đúng một nhóm theo nguyên nhân chính khiến lượt không dùng được. Lượt trả về lỗi thật của hàng, hoặc đạt,
tính là có ích. Phút là số đo; việc xếp nhóm là phán đoán của người đọc hồ sơ.

| Nhóm | Lượt | Phút | Chủ của việc sửa |
|---|---:|---:|---|
| Có ích: bắt đúng lỗi của hàng (7 lượt) hoặc đạt (2 lượt) | 9 | 1.422,3 | — |
| Chạm trần 30′ mặc định | 7 | 534,2 | kit; kho cũng thiếu khai `long_running` |
| Lỗi trong test dùng chung | 5 | 618,9 | kho |
| Chạm trần 90′ do kho khai | 5 | 615,4 | kho chọn số; kit không kiểm số ấy |
| Bị phiên khác giết | 3 | 285,7 | kit (2 lượt, 160,2′); thao tác của phiên (1 lượt, 125,5′) |
| Khởi rồi dừng trong hai phút | 6 | 5,1 | điều phối |
| **Tổng** | **35** | **3.481,6** | **phí 2.059,3 (59%)** |

Bốn lượt chạm trần 30′ cũng có lỗi thật của hàng (NG5 18:06, NK2 16:36, DO2 00:23, HT68 18:06), nên phần 534,2′ là mức cao nhất
quy được cho trần, không phải mức chắc chắn tiết kiệm. Hai lượt có ích của GT6 cũng lẫn lỗi test chung.

## Câu 1: mỗi hàng mất thời gian vào đâu

Phút, từ lúc hàng được giao cho dãy tới mốc chốt. Mỗi phút chỉ tính một lần, ưu tiên: chấm, rồi chờ người, rồi chờ khoá, phần còn
lại là viết mã và mọi việc khác. Đoạn 13:43–15:17Z là dựng đợt, chưa dãy nào nhận hàng nên không nằm trong bảng.

| Hàng | Tổng | Viết mã và việc khác | Chờ khoá | Chấm có ích | Chấm phí | Đang chấm lúc chốt | Chờ người |
|---|---:|---:|---:|---:|---:|---:|---:|
| HT68 | 1025 | 72 | 21 | 199 | 545 | 74 | 115 |
| NG5 | 1025 | 179 | 233 | 320 | 200 | 0 | 93 |
| GT6 | 1025 | 44 | 29 | 436 | 2 | 83 | 432 |
| HT27 | 1025 | 130 | 262 | 0 | 552 | 81 | 0 |
| NK2 | 1002 | 278 | 94 | 0 | 479 | 101 | 51 |
| DO2 | 961 | 171 | 129 | 157 | 89 | 0 | 415 |
| BT9 | 961 | 234 | 141 | 312 | 193 | 82 | 0 |
| **Cả bảy** | **7.023** | **1.108 (16%)** | **907 (13%)** | **1.422 (20%)** | **2.059 (29%)** | **421 (6%)** | **1.106 (16%)** |

- HT27 và NK2 chưa có lượt chấm nào có ích: 552′ và 479′.
- Chờ người đo từ lúc sổ đợt ghi câu hỏi tới lúc sổ quyết định ghi lời đáp. Dài nhất: DO2 415′ và GT6 281′ (qua đêm), GT6 151′,
  HT68 101′, NG5 93′.
- «Viết mã và việc khác» là phần dư, suy ra chứ không đo trực tiếp.

Tên hàng: NK2 thẻ vận hành nguồn kho · HT68 test nhịp sống không ghi vào cây kho · HT27 đồng bộ cloud hỏng phải báo · GT6 đổi giá
cùng căn · BT9 một cửa gọi model · DO2 đo Một Căn Nhà · NG5 danh bạ Người lên cloud.

### Dòng thời gian 35 lượt

| Hàng | Bắt đầu | Kết thúc | Phút | Kết cục | Nhóm | Vì sao |
|---|---|---|---:|---|---|---|
| HT68 | 20/12 15:38 | 20/12 16:36 | 58,3 | REJECT | có ích | AC-2 dùng now() trong thước (lỗi có từ trước), app_ui |
| GT6 | 20/12 15:48 | 20/12 18:54 | 186 | REJECT | có ích | phép đo E1, E8, E9 của hàng; kèm bản chép DB M5 cũ |
| HT27 | 20/12 16:06 | 20/12 17:11 | 64,9 | BLOCKED | trần 30′ | trần 30 phút; kèm bản chép DB M5 cũ |
| NK2 | 20/12 16:36 | 20/12 17:48 | 71,2 | BLOCKED | trần 30′ | trần 30 phút; kèm E13 và ba suite đỏ thật |
| HT68 | 20/12 16:42 | 20/12 18:01 | 78,8 | BLOCKED | trần 30′ | pipeline_that chạm trần mặc định 30 phút |
| NK2 | 20/12 18:00 | 20/12 20:05 | 124,8 | REJECT | lỗi test chung của kho | bản chép DB trên M5 cũ (13/12) |
| HT68 | 20/12 18:06 | 20/12 19:08 | 62,2 | BLOCKED | trần 30′ | pipeline_that chạm trần 30 phút trên nhánh chưa có PR 810; kèm một phép đo của hàng sai |
| NG5 | 20/12 18:06 | 20/12 19:14 | 67,7 | BLOCKED | trần 30′ | trần 30 phút; kèm đỏ thật agent, app_ui, pipeline_a, pipeline_b |
| HT68 | 20/12 19:13 | 20/12 21:29 | 136,4 | BLOCKED | trần 90′ | pipeline_that chạm trần 90 phút của kho |
| HT27 | 20/12 19:23 | 20/12 21:34 | 130,5 | BLOCKED | trần 90′ | trần 90 phút; kèm app_ui treo |
| BT9 | 20/12 19:30 | 20/12 19:30 | 0,9 | dừng giữa chừng | khởi rồi dừng ngay | đổi khe s4 sang phu |
| BT9 | 20/12 19:33 | 20/12 21:13 | 100 | BLOCKED | trần 30′ | trần 30 phút |
| NG5 | 20/12 19:33 | 20/12 21:45 | 131,9 | dừng giữa chừng | trần 90′ | trần 90 phút, phiên dừng lượt |
| NK2 | 20/12 20:10 | 20/12 22:16 | 125,7 | dừng giữa chừng | trần 90′ | trần 90 phút, phiên dừng lượt |
| BT9 | 20/12 21:16 | 20/12 22:47 | 90,9 | dừng giữa chừng | trần 90′ | E11 chạm trần 90 phút |
| HT68 | 20/12 21:47 | 21/12 00:07 | 140,5 | REJECT | có ích | số 24 giờ tính theo mốc, lỗi thật |
| HT27 | 20/12 21:47 | 21/12 00:01 | 134,7 | REJECT | lỗi test chung của kho | pipeline_a: ci-db-init đụng vai toàn cụm |
| NG5 | 20/12 21:48 | 21/12 00:26 | 158,6 | REJECT | có ích | test của hàng và rào AC-9 |
| NK2 | 20/12 22:18 | 21/12 00:36 | 138,3 | REJECT | lỗi test chung của kho | app_ui SD-AC-6 treo khoá |
| BT9 | 20/12 22:49 | 21/12 01:41 | 172,1 | REJECT | có ích | E8, AC-5; kèm app_ui treo |
| GT6 | 21/12 00:09 | 21/12 04:19 | 249,6 | REJECT | có ích | số nền, E9, test của hàng; kèm app_ui treo |
| DO2 | 21/12 00:23 | 21/12 01:52 | 89,4 | BLOCKED | trần 30′ | trần 30 phút; kèm E3, E11, pipeline_a đỏ thật |
| HT27 | 21/12 00:30 | 21/12 01:50 | 80 | dừng giữa chừng | lỗi test chung của kho | app_ui SL1-AC-8 treo |
| HT68 | 21/12 00:40 | 21/12 02:46 | 125,5 | BLOCKED | bị phiên khác giết | phiên khác kill nhầm tiến trình ở phút 79 |
| BT9 | 21/12 01:49 | 21/12 01:50 | 1 | dừng giữa chừng | khởi rồi dừng ngay | giám sát bảo dừng |
| NG5 | 21/12 01:53 | 21/12 01:54 | 0,4 | dừng giữa chừng | khởi rồi dừng ngay | giám sát bảo khoan |
| BT9 | 21/12 02:38 | 21/12 04:58 | 139,6 | PENDING-JUDGMENT | có ích | đạt; sau đó CI đỏ CKNG-1 |
| NG5 | 21/12 02:38 | 21/12 05:19 | 161 | PENDING-JUDGMENT | có ích | đạt |
| HT68 | 21/12 02:50 | 21/12 02:50 | 0,7 | dừng giữa chừng | khởi rồi dừng ngay | tự dừng để đổi tham số chay_rieng |
| DO2 | 21/12 02:50 | 21/12 05:27 | 156,6 | REJECT | có ích | lỗi của hàng |
| HT68 | 21/12 02:53 | 21/12 05:14 | 141,1 | REJECT | lỗi test chung của kho | ci-db-init đụng vai toàn cụm, trần 120 giây của SLT-DC-10 |
| HT27 | 21/12 04:27 | 21/12 06:48 | 141,3 | BLOCKED | bị phiên khác giết | pkill của tác tử chấm NK2 giết vỏ bọc lệnh; suite thật 37/37 xanh |
| NK2 | 21/12 06:20 | 21/12 06:39 | 18,9 | dừng giữa chừng | bị phiên khác giết | pkill của chính tác tử chấm lượt này giết suite, lượt phải dừng |
| GT6 | 21/12 06:56 | 21/12 06:57 | 1,7 | dừng giữa chừng | khởi rồi dừng ngay | dừng để lấy bản nới trần |
| HT27 | 21/12 06:57 | 21/12 06:57 | 0,4 | dừng giữa chừng | khởi rồi dừng ngay | dừng để lấy bản nới trần |

Đang chạy lúc chốt: HT68 (từ 07:07), GT6 (06:59), HT27 (07:00), NK2 (06:41), BT9 ghim lại (khoảng 07:00). DO2 và NG5 đang chờ khe.

## Câu 3: khe và máy

| Khe | Phút mở | Có chủ | Có lượt chạy | Giữ mà không thấy lượt | Trống | Trống khi có đơn nhận được | Trống khi có đơn bất kỳ |
|---|---:|---:|---:|---:|---:|---:|---:|
| `s4` | 1024,9 | 98% | 79% | 188,5 | 24,6 | 3,2 | 3,2 |
| `phu` | 1020,1 | 98% | 94% | 40,3 | 23,3 | 0,3 | 15,5 |
| `phu-2` | 997,8 | 92% | 88% | 48 | 75 | 0,4 | 42,9 |
| `phu-3` | 968,5 | 94% | 83% | 104,7 | 58,6 | 0,5 | 26 |
| `phu-4` | 957,7 | 97% | 91% | 56,3 | 29,1 | 0,4 | 19,5 |

- **Giữ mà không thấy lượt: 438′**, trong đó `s4` 188,5′. Đây là mức cao nhất: lệnh chạy tay trên máy chính không để dấu trong sổ,
  nên một phần có thể vẫn đang làm việc. Hai khoảng dài nhất đều của NG5: 05:19–06:25 (65,9′) và 01:54–02:38 (44,6′).
- **Trống trong khi có đơn chờ: khoảng 107′**, gần như trọn vì đơn đánh dấu chỉ nhận máy chính. Đơn nhận được khe thì khe trống
  chưa tới 5′ cả đợt: bộ phát lịch cấp nhanh.
- **CPU của máy phụ khoảng 34% khi đủ bốn khe** là số giám sát đưa, phiên này không đo lại (không được chạm máy phụ). Nếu đúng thì
  nút thắt là các suite chạy nối đuôi trong từng lượt, không phải sức máy.
- Bốn khe phụ là một máy và một cụm Postgres. Lệnh đụng vai toàn cụm của hai lượt va nhau: đó là lỗi `ci-db-init` (2 lượt, 275,8′).

## Câu 4: chấm lại trọn khi đổi một chỗ nhỏ

- `pipeline_that` khởi 27 lần có đo phút, tốn **1.986′, 57% tổng thời gian chấm**. 13 lần chạy trọn (70,9–113,5′), 12 lần bị cắt ở
  trần, 1 lần bị giết, 1 lần được bỏ qua đúng.
- Suite chạy lại dù vùng đọc không đổi so với lần xanh gần nhất: **395,5′**. Trong đó `pipeline_that` 279,3′ (3 lần), `pipeline_a`
  46,4′, `app_ui` 32,8′, `pipeline_b` 17,1′, `agent` 13,9′, còn lại 6′.
- Lượt chạy tiếp sau khi đã có suite đỏ: **1.555′ ở 18 lượt**. `app_ui` là suite đỏ đầu tiên ở 14 trong 18 lượt ấy.
- `scripts/suite-neu-doi.mjs` so với gốc chung với `main`, không so với lượt xanh trước. Vì vậy hàng đã chạm vùng một lần thì mọi lượt
  sau đều chạy lại suite ấy.

Các con số ở câu 4 chồng lên nhau và chồng lên bảng phút phí. Không cộng chúng lại.

## Câu 5: việc giám sát làm tay

Đếm từ sổ đợt và nhật ký phiên giám sát, 13:43Z tới mốc chốt.

| Việc | Số lần | Kit làm được không |
|---|---:|---|
| Đơn xin gia hạn phải trả lời tay | 24 trong 30 | Được: dùng ước trong đơn lúc cấp (K6) |
| Đơn gia hạn ghi sai tên tài nguyên khi giữ khe phụ | 9 | Được: suy từ khoá đang giữ |
| Dựng hoặc sửa tay tệp đơn để chỉ nhận máy chính | 5 | Được: thêm cờ (K7) |
| Đặt lại Monitor vì hết hạn 30′ | 28 lần hết hạn | Chủ yếu là giới hạn của ứng dụng |
| Giải thích «ssh thoát 255» là chạm trần 90′ | 4 | Được: in đúng lý do (K10) |
| Dừng lượt vừa khởi để lấy bản sửa hay đổi khe | 6 | Một phần |
| Tin nhắn gửi các dãy | 160 | Có 47 tin nhắc tới lấy main hay cherry-pick, 18 tin gia hạn, 18 tin lệnh chờ, 17 tin chọn khe |
| Lệnh shell | 496 | 135 lệnh đọc khoá hay sổ đợt |

Số tin theo chủ đề đếm bằng từ khoá, một tin có thể vào hai chủ đề.

## Phát hiện cho kit, xếp theo phút

Đường dẫn tính từ thư mục plugin `delivery-loop`; `D` = `dispatch/3.10.0/scripts`, `F` = `feature-loop/3.10.0`. «Phút» là mức cao nhất
có thể tránh trong đợt này; các dòng có thể chồng nhau.

| Mã | Phát hiện | Lần | Phút tối đa | Kết luận |
|---|---|---:|---:|---|
| K1 | Lượt chạy tiếp mọi suite sau khi đã đỏ | 18 | 1.555 | thiết kế có chủ ý, đắt với suite dài |
| K2 | Trần thời gian không đối chiếu với thời lượng đã đo | 12 | 1.150 | lỗi kit và kho cùng góp |
| K3 | Suite không đổi vùng đọc vẫn chạy lại | 8 suite | 396; riêng khai khoá được 97 | kho thiếu khai; kit im lặng |
| K4 | Tác tử chấm được tự gõ `pkill`, `kill` | 1 | 160 | lỗi kit |
| K5 | Đỏ hạ tầng của test bị tính là lỗi của hàng | 4 lượt | 539 | thiếu ở kit; gốc lỗi ở kho |
| K6 | Khoá luôn cấp 90′ dù đơn ghi ước dài hơn | 24 đơn | không đo được | lỗi kit |
| K7 | Lệnh xin không đặt được «chỉ nhận máy chính» | 5 | 107 | lỗi kit |
| K8 | Lượt BLOCKED dù suite xong, mã 0 | 1 | 141 | lỗi kit, lộ ra do K4 |
| K9 | Lượt chấm đạt nhưng bộ test CI vẫn đỏ | 3 trên 3 lượt đạt | hơn 130 đo được, thêm khoảng 170 ước | chủ yếu là kho; kit không cảnh báo |
| K10 | Chẩn đoán và thông báo sai | nhiều | không đo được | lỗi kit |
| K11 | Bộ phát lịch chết ở nhịp đầu do vòng nạp module | 1 | 1,3 | lỗi kit, đã tái hiện |
| K12 | Tác tử chép sai `verified_commit` | 1 | sửa tay | lỗi kit |
| K13 | `pre_push_premerge` xếp hồ sơ làn V chờ ký vào lớp phải chặn | 4 trên 7 lần CI đỏ | chưa xảy ra; khoá đã bật từ 11:21Z | lỗi kit, đã gọi thử hàm |
| K14 | Nguồn đo không hợp lệ chỉ bị chặn sau khi người ký | 11 eval ở 4 hàng | chưa biết, tới 137 | lỗi kit; kho né được bằng cách khai |
| K15 | Tác tử tự dừng bộ test ở phút 30 dù đề bài ghi 180 | 1 trên 30 lần | 81, chưa kể chờ khoá | lỗi kit: đề bài có hai câu trái nhau |
| K16 | Chấm lại sau BLOCKED mang nhầm kết quả của lượt trước nữa | 1 lần thật (HT68), 1 lần P2 chặn kịp | lỗ an toàn, không tính bằng phút | lỗi kit, đã dựng lại |

### K1. Chạy tiếp sau khi đã đỏ

- **Bằng chứng:** 18 lượt REJECT hay BLOCKED chạy thêm 1.555′ sau suite đỏ đầu tiên. NK2 18:00 thêm 106′, GT6 00:09 thêm 134′, DO2
  02:50 thêm 132′.
- **Đánh đổi:** chạy hết thì gom được mọi lỗi trong một lượt. Dừng ngay thì có thể cần thêm lượt.
- **Đề nghị:** xếp suite ngắn trước. Trước khi vào suite khai `long_running`, nếu đã có đỏ không phải hạ tầng thì dừng và trả
  REJECT; cho kho tắt bằng cấu hình.
- **Đo đã sửa:** chạy `dodau.mjs` ở phụ lục trên đợt sau, so 1.555′ trên 18 lượt.

### K2. Trần thời gian mù số đo

- **Triệu chứng:** 7 lượt chết ở 30′, 5 lượt chết ở 90′. Suite bị cắt không để lại kết quả nào dùng được, phải chạy lại từ đầu.
- **Bằng chứng:** mặc định 30′ nằm ở `acceptance-gate/3.10.0/skills/acceptance/references/tool-kill-rule.md`, nạp qua
  `F/scripts/s4-args.mjs:997`; chỉ là lời trong đề bài, không có cảnh báo trước khi chạy. Lệnh chờ quá hạn thì giết cả cây:
  `F/workflows/acceptance-verify.js:1066-1096`. Trong khi đó sổ đợt đã có thời lượng thật từng lệnh (`D/may-phu.mjs:474`, trường `chang`).
- **Tái hiện:** khai suite cần 100′ với `long_running` 90; lượt chạy đủ 90′ rồi BLOCKED.
- **Đề nghị:** trước khi chạy, so trần với thời lượng dài nhất đã thấy của cùng lệnh; trần thấp hơn thì báo và đề nghị số mới.
  Chạm trần mà nhật ký vẫn có dòng mới thì gia hạn thay vì giết.
- **Giới hạn:** lần đầu chưa có số đo thì không cảnh báo được. Lượt chạy thử một lần trước khi mở đợt sẽ lấp chỗ này.
- **Đo đã sửa:** số lượt có `__QUA_HAN` bằng 0 ở đợt có suite trên 60′.

### K3. Mang suite xanh sang lượt sau

- **Bằng chứng:** `F/scripts/carry-plan.mjs:345-384` mang được suite khi kho khai `feature_loop.suite_paths`. Kho này không khai, và
  `F/scripts/s4-args.mjs:781` không báo gì. Danh sách suite mang sang rỗng ở cả 35 lượt.
- **Chia phút:** 286,7′ là giữa hai round. Mô phỏng bằng hàm `planSuites` của kit cho thấy khai khoá chỉ lấy lại được 97,2′, vì phần lớn
  lần sửa chạm vùng đọc hoặc suite lượt trước đỏ (mục «Khoá có sẵn mà chưa bật»). 108,8′ là thử lại cùng
  round: `carry-plan.mjs` chỉ nhìn round trước nên không mang được dù đã khai.
- **Đề nghị:** báo một dòng khi kho không khai và suite trên 10′. Cho phép mang cả từ lượt BLOCKED cùng round, khi suite xanh ở sha cũ và
  phần đổi không chạm vùng của nó.

### K4. Tác tử chấm giết lệnh của mọi phiên

- **Triệu chứng:** 21/12 06:24:18Z, sáu lệnh nền của năm phiên cùng dừng (năm lệnh mã 144, một lệnh mã 143). HT27 mất lượt 141,3′,
  NK2 mất lượt 18,9′. Giám sát, DO2 và NG5 mất lệnh chờ hay Monitor.
- **Nguyên nhân:** lúc 06:24:11,952Z tác tử chấm E13 của NK2 gửi chuỗi lệnh có đoạn:

  ```text
  kill 28599; sleep 2; pkill -f "next-server" -P 28599
  ```

  `pkill` của macOS ngừng đọc cờ sau mẫu đầu tiên, nên `-P` và `28599` thành hai mẫu nữa. Vỏ của mọi lệnh nền Claude Code có chuỗi
  `pwd -P` trong dòng lệnh, nên khớp mẫu `-P`.
- **Đo được:** trên macOS 27.2.1, `pgrep -f "<mẫu không tồn tại>" -P 999999` trả 14 tiến trình, cả 14 là zsh có `pwd -P`. Đặt cờ trước
  mẫu thì trả 0. Trong nhật ký phiên chính, không lệnh nền nào khởi trước 06:24:18 còn sống qua giờ ấy.
- **Suy ra:** lệnh nằm đúng trong khoảng chạy của nó (gửi 06:24:11,952, trả về 06:24:19,104) khi các tiến trình chết. Không có dấu
  vết hệ điều hành ghi ai gửi tín hiệu, nên đây là kết luận rất chắc chứ không phải bản ghi trực tiếp. Chưa giải thích được vì sao
  mã là 144 thay vì 143.
- **Đã loại trừ:** ứng dụng khởi động lại, máy ngủ, thiếu bộ nhớ, người bấm dừng.
- **Vì sao là lỗi kit:** đề bài của tác tử chấm cấm đổi nhánh và sửa mã (`F/workflows/acceptance-verify.js:1469`) nhưng không cấm giết tiến
  trình theo mẫu; `F/agents/cham-ui.md` chỉ cấm công cụ sửa tệp. Trường hợp thứ hai cùng loại: 02:37:00Z phiên DO2 chạy `kill` nhầm
  pid của HT68, mất 125,5′; đó là thao tác tay, không phải tác tử của kit.
- **Đề nghị:** kit tự dựng và tự dọn máy chủ xem thử, giữ pid của mình. Hook chặn `pkill`, `killall` và `kill` với pid không có thư mục làm việc
  trong worktree của phiên.
- **Đo đã sửa:** một tác tử chấm gõ lệnh trên bị chặn, lệnh nền của phiên khác còn sống.

### K5. Đỏ hạ tầng của test bị tính là lỗi của hàng

- **Bằng chứng:** bốn lượt có kết cục REJECT chỉ vì test chung: NK2 18:00 (124,8′), HT27 21:47 (134,7′), NK2 22:18 (138,3′), HT68 02:53 (141,1′).
  Luật miễn đếm ở `F/scripts/s4-args.mjs:594-633` chỉ nhận BLOCKED, nên REJECT loại này vẫn ăn vào trần ba round. NK2 phải
  xin lượt thứ tư, HT68 xin lượt thứ tư và thứ năm.
- **Về nghi vấn «trần ba round tính cả lượt hỏng hạ tầng»:** đúng một phần. BLOCKED do hạ tầng không bị đếm, nhưng chỉ được miễn một lần.
- **Kit đã biết mà không dùng:** đường nền của HT27 và BT9 ghi `app_ui` đỏ sẵn trước khi viết mã. `F/skills/feature-loop/SKILL.md:310`
  nói đỏ ấy không phải lỗi của vòng, nhưng `s4-args.mjs` không đọc kết quả đường nền.
- **Đề nghị:** khi suite đỏ, so tên ca đỏ với đường nền; mọi ca đều đỏ sẵn thì ra nhãn riêng, không đếm round. Trước khi vào suite dài,
  nếu có ca đỏ sẵn chưa gỡ thì hỏi giám sát.
- **Giới hạn:** `ci-db-init` chỉ đỏ khi hai lượt chạm nhau, đường nền không thấy trước được.

### K6. Hạn khoá bỏ qua ước của đơn

- **Bằng chứng:** `D/ghi.mjs:109` ghi `uoc_phut` vào đơn. `D/phat-lich.mjs:211` đặt hạn bằng `cfg.han_thue_phut[don.loai]`, không đọc ước.
  Sau đó `D/yeu-cau.mjs:66-78` chỉ tự duyệt gia hạn tới 60′, nên 24 trong 30 đơn phải chờ giám sát.
- **Đề nghị:** hạn = số lớn hơn giữa mặc định và ước của đơn, có trần do đợt đặt.
- **Đo đã sửa:** đơn ước 200′ nhận hạn 200′; số đơn gia hạn giám sát phải trả lời gần 0.

### K7. Lệnh xin không đặt được «chỉ nhận máy chính»

- **Bằng chứng:** `D/lich.mjs:31-35` đọc `khong_phu`, nên đơn có chỗ khai. Nhưng `D/ghi.mjs:104-116` và lệnh `xin` ở `D/dieu-phoi.mjs:437`
  không có cờ nào ghi trường ấy; trong kit chỉ `D/may-phu.mjs:396` tự đặt nó khi máy phụ hỏng. Dãy chỉ còn cách sửa tệp đơn sau khi xin, mà NG5 xin
  lúc 19:29:50Z thì 19:29:54Z đã bị cấp khe phụ.
- **Hậu quả:** NG5, BT9, HT27 nhận khe phụ rồi phải nhả ngay; giám sát sửa tay tệp đơn 5 lần. Một cờ đặt tay không ai gỡ làm HT27 chờ 125′
  (17:15–19:21Z).
- **Đề nghị:** thêm `--chi-may-chinh "<lý do>"`, in lý do ở lệnh trạng thái và nhắc khi khe phụ trống mà đơn còn mang cờ.

### K8. Có mã thoát mà vẫn BLOCKED

- **Bằng chứng:** HT27 04:27. Vỏ bọc trên máy chính chết lúc 06:24:18Z, suite trên máy phụ chạy tiếp, xong 06:44:17Z với 37/37 ca xanh.
  Sổ đợt có `may-phu-xong` mã 0. Lượt vẫn BLOCKED vì chỉ tin dòng `__EXIT` do vỏ bọc ghi (`F/workflows/acceptance-verify.js:1066-1096`).
- **Đề nghị:** thiếu `__EXIT` thì đọc `may-phu-xong` cùng khe, slug, sha và mã lệnh. Hiện sự kiện chưa mang sha và lệnh
  (`D/may-phu.mjs:474`), nên phải thêm hai trường ấy trước.

### K9. Chấm đạt mà bộ test CI vẫn đỏ

CI chạy trọn `scripts/*.test.mjs`. `_acceptance/config.yaml:12` khai chín suite cho lượt chấm, không có bộ này.

| Hàng | Lúc lộ ra | Ca đỏ | Dòng gây đỏ có từ | Lượt chấm đầu tiên sau đó | Hậu quả |
|---|---|---|---|---|---|
| BT9 | sau lượt đạt (02:38Z), CI của PR [813](https://github.com/phanlemanh/onehub-invest/pull/813) | CKNG-1 | 20/12 16:52Z | 19:30Z | ghim lại từ khoảng 07:00Z, chưa xong lúc 09:12Z |
| NG5 | sau lượt đạt (02:38Z), dãy tự chạy bộ `scripts/` lúc 06:30Z | CKNG-1, S4V-AC-5 | 20/12 19:29Z (CKNG-1) | 19:33Z | gộp vào vòng 4, vốn đã cần vì lỗi khác |
| NK2 | sau mốc chốt: lượt 06:41Z đạt lúc 09:08Z, 13/13 eval | DT-AC-7 | 20/12 16:03Z | 16:36Z | phải sửa rồi ghim lại, giám sát ước 170′ |
| HT27 | giữa lượt 04:27Z, giám sát soát nhánh; hàng chưa có lượt nào đạt | CKNG-1 | 20/12 15:44Z | 16:06Z | sửa giữa hai lượt, không thêm lượt chấm |

- **Cả bốn dòng đều có trước lượt chấm kế tiếp của hàng.** Ba ca đỏ CKNG-1 và ca DT-AC-7 là phép quét chữ trong mã, đã có trên `main` từ
  trước đợt. Chạy bộ `scripts/` một lần trước khi chấm là thấy. DT-AC-7 của NK2 đi qua sáu lượt chấm mà không ai thấy.
- **Kho đã có lệnh chạy khô cho đúng việc này**: `node scripts/suite-neu-doi.mjs --chay-scripts --ho-so <slug>`, hồ sơ
  `suite-scripts-vao-luot-cham` (17/11), làm sau ba PR đỏ cùng kiểu. Tám lượt chạy còn ghi trong kho mất 53–131 giây.
- **Vì sao không dãy nào chạy.** Đo được:
  - Trong nhật ký của mọi dãy và của giám sát từ lúc mở đợt không có lần gọi nào. Bảy nhánh không thêm dòng `scripts-ci` nào; dòng cuối cùng
    trong kho là 19/11.
  - Hợp đồng của hồ sơ giao «giám sát đưa lệnh vào LUAT.md». `LUAT.md` của đợt này và `docs/plan/dot/msd-nam-vong/LUAT-rieng.md` không nhắc tới
    lệnh; `AGENTS.md`, skill và luật của kho cũng không. Chỉ bản thiết kế và kế hoạch của chính hồ sơ ấy nhắc.
  - `LUAT-rieng.md:42` cấm chạy test chạm DB máy chính khi không giữ `s4`, còn lệnh này dựng DB trống trên đúng cụm ấy và được thiết kế để chạy
    ngoài `s4`. Hai luật trái nhau.
- **Suy ra:** lệnh bị rơi vì chỉ được nhớ bằng một dòng luật chép tay cho từng đợt, và đợt mới dựng `LUAT.md` từ mẫu. Không có chỗ nào ghi một dãy
  biết lệnh mà chọn không chạy.
- **Lần soát đầu tiên của đợt** là 06:30Z ngày 21/12, gần 15 giờ sau lượt chấm đầu. Sau đó GS và các dãy soát trên máy phụ, nơi bộ này đỏ sẵn
  khoảng 50 ca vì môi trường, nên phải so với một danh sách nền dựng tay.
- **Dấu hiệu kit đã có mà bỏ qua:** tác tử soát của HT27 nêu ở cả bốn lượt có bước soát rằng thay đổi làm đỏ ca VH2-AC-4 trong `scripts/`, mức cao, ngoài hợp
  đồng. Lượt cuối ghi «vẫn chưa sửa». Kit không chạy ca ấy và không chặn.
- **Việc của kho:** đưa bộ `scripts/` vào `suite_keys`, hoặc bắt buộc có dòng `scripts-ci` xanh ở đúng sha trước khi xin khoá. Chọn một, và gỡ chỗ
  trái luật về DB.
- **Đề nghị cho kit:** `s4-args` liệt kê lệnh test trong workflow CI không có trong `suite_keys`. Cho kho khai một lệnh «chạy trước khi xin khoá», và lệnh
  `xin s4` từ chối khi chưa có kết quả xanh ở sha hiện tại. Finding mức cao nêu tên ca test thì chạy đúng ca ấy trước khi kết luận.
- **Đo đã sửa:** số lượt đạt mà PR đỏ ở job test bằng 0.

### K10. Chẩn đoán và thông báo sai

- **`mo-chip` cho phiên còn sống:** `D/tiep-tuc.mjs:120-160` chỉ coi phiên sống khi có nhịp gọi công cụ. DO2 lúc 07:21Z đang chờ khe bằng
  lệnh nền còn sống từ 07:08Z vẫn bị báo mở phiên mới. Đề nghị: lệnh chờ sống tính là phiên sống.
- **`ssh thoát 255`:** `may-phu-dung` ghi chuỗi này 6 lần; bốn lần đầu thật ra là lệnh bị cắt ở trần 90′. Đề nghị: ghi `qua-han`.
- **`thieu-cho` gây hiểu nhầm:** 31 sự kiện ở 20 nhịp, tất cả ghi khi `s4` đang có chủ, nên không làm mất phút khe nào.
  - *Lặp:* bộ nhớ trống của máy chính dao động 23,7–25,6 GB quanh ngưỡng 25,9 GB. Danh sách đã báo chỉ giữ đơn đang thiếu ở nhịp ấy
    (`D/phat-lich.mjs:788-791`, `:816`), nên mỗi lần lên rồi xuống ngưỡng lại ghi mới. Có lúc ba lần trong 45 giây (07:47Z).
  - *Thiếu nghĩa:* phép vừa bộ nhớ chỉ chặn khoá máy chính (`capLuot` trong `D/lich.mjs` xét khe phụ trước), nhưng dòng lý do ở
    `D/suc-khoe.mjs:102-107` không nói vậy, dễ đọc thành cả đợt bị chặn.
  - *Ngưỡng:* nhu cầu lấy theo mức bộ nhớ cả máy đổi trong các lượt trước, rồi nhân 1,5 (`D/do-lan.mjs:57-60`).
  - *Đề nghị:* chỉ ghi khi nó thật sự chặn một lần cấp, tức khoá máy chính đang trống; thêm khoảng đệm trước khi báo lại; ghi rõ «chỉ chặn
    máy chính».
- **Gọi script chấm bị từ chối:** 9 lần đầu phiên, công cụ Workflow từ chối đường trong bộ đệm plugin; mỗi phiên tự chép script về worktree.

### K11. Vòng nạp module làm chết bộ phát lịch

- **Bằng chứng:** `D/phat-lich.mjs:910` chờ `vong()` ở mức module. Nhịp ấy nạp `gop.mjs` (`D/phat-lich.mjs:537`), và `D/gop.mjs:28` nạp ngược
  `phat-lich.mjs`. Hai bên chờ nhau; Node in «Detected unsettled top-level await» và thoát mã 13.
- **Điều kiện:** nhịp đầu có việc gộp để xét, tức có tệp chờ người bấm gộp, hoặc `auto_merge` bật và có hàng đã ký.
- **Tái hiện:** hai tệp. `a.mjs`: `export const X=1; async function v(){await import('./b.mjs')} await v();`. `b.mjs`: `import {X} from './a.mjs';`.
  Chạy `node a.mjs` ra mã 13.
- **Mất:** bộ phát lịch chết 15:17:04, chạy lại 15:18:23. Giám sát phải tắt `auto_merge` lúc khởi để đi vòng.
- **Đề nghị:** chuyển hằng và hàm dùng chung sang tệp thứ ba; bọc phần chạy trong `main()`.

### K12. Sai `verified_commit`

- **Bằng chứng:** `F/workflows/acceptance-verify.js:2594` tính đúng mã commit bằng máy, rồi đề bài ở dòng 2616 giao tác tử chép lại. Bước sửa sau cùng
  (dòng 2679) ép lại trường người ký và `verifier`, không ép `verified_commit`. HT27 bị chép sai hai ký tự, phiên sửa tay và ghi sổ.
- **Đề nghị:** ghi đè dòng `verified_commit` bằng giá trị đã tính ở đúng bước ấy.

### K13. `pre_push_premerge` sẽ chặn hồ sơ làn V đang chờ ký

- **Bằng chứng:** từ lúc mở đợt tới 09:18Z ngày 21/12, job `gate` của CI đỏ 7 lần. 4 lần (BT9 ×3, NK2) là hồ sơ đã chấm, đang chờ người ký:
  `status=verified but approved_by is empty — làn V đòi xanh-sạch hoặc chữ ký`. 3 lần còn lại là `PRODUCT-MAP.md` và `LO-TRINH.html` chưa
  sinh lại.
- **Nguyên nhân:** bảng «dở theo thiết kế» ở `F/scripts/truoc-khi-day.mjs:36-43` không có mẫu câu này, nên kit xếp nó vào lớp «tránh được» và
  chặn đẩy. Đã gọi đúng hàm `phanLop` của kit với hai dòng thật: cả hai ra `null`, tức chặn; dòng chờ ký Cổng 2 thường thì ra `cho-ky`.
  Chưa bật khoá để thử trọn đường.
- **Khoá nay đã bật** trên `main` từ 11:21Z ngày 21/12 (PR [820](https://github.com/phanlemanh/onehub-invest/pull/820)). Nhánh nào đã lấy `main` ấy mà có hồ sơ
  làn V chờ ký thì có thể gặp; chưa thấy ca nào.
- **Hệ quả khi bật:** hồ sơ làn V không đẩy lên được để người xem và ký. Ba lần đỏ vì bản đồ thì móc không bắt, vì nó không chạy
  `product-map.mjs --check`.
- **Đề nghị:** thêm hàng làn V chờ ký vào bảng; chạy thêm bước kiểm bản đồ sản phẩm khi kho có tệp ấy.

### K14. Nguồn đo không hợp lệ chỉ bị chặn sau khi người đã ký

Giám sát nêu ca này lúc 10:17Z ngày 21/12; phiên truy nguyên đã kiểm lại trên mã kit và báo cáo của bảy hàng.

- **Nguyên nhân:** luật «nguồn đo phải là khoá config hoặc tệp lệnh» (`isAuthenticVerifier`,
  `acceptance-gate/3.10.0/lib/evidence-core.cjs:1163`) chỉ áp khi báo cáo mang kết luận PASS. Trước đó báo cáo là `PENDING-JUDGMENT`, nên
  `recheck-evidence.cjs:82` thoát 0 ngay. Lượt ghim lại của BT9 vì vậy vẫn in «recheck-evidence xanh» dù báo cáo có sáu nguồn không hợp
  lệ. Thẻ Cổng Bằng chứng (`gate-card.js`) cũng không hỏi luật này.
- **Dạng 1, lệnh chữ kiểu `cd X && node --test …`:** `s4-args` tìm tệp lệnh từ gốc kho nên không thấy tệp nằm trong `X`, và đuôi `.ts`
  không được nhận. Nó in một dòng cảnh báo rồi vẫn sinh tệp (`F/scripts/s4-args.mjs:234-243`); lượt chấm ghi `verifier: không có nguồn`
  (`F/workflows/acceptance-verify.js:488`). Gặp ở BT9 E1–E6 và GT6 E10.
- **Dạng 2, eval `ui-check` không khai `ref`:** nhánh trên chỉ xét eval có `cmd`, nên dạng này không có cả cảnh báo. Tác tử tổng hợp tự
  điền. NK2 E13 và DO2 E3, E11, E16 được điền `config:executors.ui-check`, khoá không tồn tại. NG5 E10 cùng dạng nhưng tác tử điền một tệp
  lệnh có thật, nên qua. Cùng một cách khai mà kết quả tuỳ tác tử.
- **Diễn biến ở BT9:** cảnh báo in ra lần đầu 19:24Z ngày 20/12 và lặp lại ở các lần sinh args sau; phiên không nhắc tới. Mạnh ký, rồi hook
  chặn lúc 10:12Z ngày 21/12, tức 14,8 giờ sau. Khi đó đã xong hai vòng chấm và lượt ghim lại 136,8′.
- **Kiểm sớm được không:** gọi đúng hàm của kit trên `evals.yaml` của bảy hàng, không chạy phép đo nào, thì chỉ ra 12 eval. 11 eval trong đó
  đúng là bị từ chối, eval thứ 12 là NG5 E10. Không sót eval nào.
- **Phút mất:** chưa biết. Phép đo của BT9 đã chạy thật và xanh; lúc 10:19Z hàng đang khai lại sáu khoá và chạy lại sáu lệnh. Nếu phải ghim
  lại trọn thì mất thêm khoảng 137′.
- **Đề nghị:** `s4-args` dừng, gọi tên eval, khi nguồn đo không hợp lệ; xét cả `ui-check`. Tốt hơn nữa là kiểm lúc duyệt evals ở Cổng Phạm
  vi, bằng một lệnh nhẹ riêng, vì móc `chan-s4` không cho chạy `s4-args` khi phiên chưa giữ khoá `s4`. Thẻ Cổng Bằng chứng nên gọi cùng
  hàm này trước khi mời ký.
- **Kho làm được ngay:** khai `ref:` cho mọi eval `ui-check` (bộ đọc của `s4-args` nhận trường này; chưa chạy thử), và trỏ `cmd` qua khoá
  config hoặc một tệp `.sh`, `.mjs`.

### K15. Tác tử chấm tự dừng bộ test ở phút 30 dù đề bài ghi 180

Giám sát nêu ca này và ca K16 lúc 11:46Z ngày 21/12; phiên truy nguyên đã kiểm lại trên nhật ký lượt, bản ghi tác tử và mã kit.

- **Bằng chứng:** NK2 lượt 5, `pipeline_that` khởi chạy 11:04:22Z. Đề bài kit sinh ghi 180 phút bốn lần, trong đó có `HAN_PHUT=180` của lệnh
  chờ. Lúc 11:18Z và 11:34Z tác tử tìm chữ `long_running` trong hồ sơ, không thấy số phút nào, rồi tự gõ `kill` cả cây lệnh lúc 11:34:33Z.
  Lệnh chờ của kit khi đó vẫn báo chưa xong, chưa hề báo quá hạn. Lượt thành BLOCKED với lý do «khai long_running trong evals.yaml».
- **Nguyên nhân:** đề bài có hai câu trái nhau. Phần đầu ghi đúng 180 phút lấy từ `suite_long_running`. Phần cuối chép nguyên khối luật chung,
  có câu «số phút eval khai ở long_running (vắng thì 30 phút)» (`acceptance-gate/3.10.0/skills/acceptance/references/tool-kill-rule.md:34`,
  nối vào đề ở `F/workflows/acceptance-verify.js:1469-1475`). Bộ test không phải eval nên luôn «vắng».
- **Tần suất:** từ 14/12 tới 11:48Z ngày 21/12 có 30 lần `pipeline_that` chạy quá phút 30 và đã có kết luận, cùng loại đề, cùng model. 29 lần
  tác tử chờ tới khi lệnh kết thúc hoặc hết hạn khai; 1 lần tự dừng. NK2 lượt 4 chờ 96′, DO2 lượt 3 chờ 104′, cả hai xanh.
- **Phút mất:** 30,5′ chạy dở. Cả lượt 5 dài 80,9′ phải chấm lại gần trọn (xem K16). Chưa kể thời gian chờ khoá: từ 11:47Z hàng đứng chờ
  khoá `s4`, giám sát dự kiến khoảng 13:45Z mới có.
- **Đề nghị:** đề bài cho lệnh dài chỉ mang một số phút: bỏ câu «vắng thì 30 phút», hoặc thay bằng số đã khai. Và để máy bắt: tác tử khai
  «không chạy được» khi lệnh chờ chưa báo quá hạn và chưa tới số phút khai thì chạy lại riêng lệnh ấy, không kết luận cả lượt.
- **Kho làm được ngay:** thêm một dòng chú thích số phút vào `evals.yaml` để tác tử tìm thấy. NK2 đã thêm lúc 11:47Z; chưa có lượt nào chứng
  minh cách này đủ.

### K16. Chấm lại sau BLOCKED có thể mang nhầm kết quả của lượt trước nữa

- **Nguyên nhân:** `s4-args` tính «tệp đã sửa» từ mốc người gọi đưa vào `--carry-anchor` (`F/scripts/s4-args.mjs:687-692`). `carry-plan` thì lấy
  kết quả cũ theo số lượt, `round − 1` (`F/scripts/carry-plan.mjs:238-242`; bộ test cũng vậy, dòng 347). Chấm lại sau BLOCKED giữ nguyên số
  lượt, nên nếu neo ở sha của lượt BLOCKED thì hai bên nói về hai sha khác nhau: kit so tệp từ lượt 5 nhưng mang kết quả của lượt 4.
  `carry-plan` có in ra `anchorSha` là sha thật của kết quả nó mang (dòng 274), nhưng không chỗ nào so với mốc đã đưa vào.
- **Dựng lại:** gọi đúng `carry-plan` của kit trên bản chép nhánh NK2, không chạy phép đo nào.

  | Mốc đưa vào | Mang sang | Đúng hay nhầm |
  |---|---|---|
  | sha lượt 5 (BLOCKED) | 11 eval, đều từ lượt 4 | 10 nhầm: tệp trong `paths` của chúng đã đổi từ lượt 4. Chỉ E8 đúng |
  | sha lượt 4 | E8 | đúng |

  Kết quả khớp với hai tệp args mà P2 sinh thử. P2 nhận ra và không dùng mốc sai.
- **Đã xảy ra thật ở HT68:** lần chấm lại lượt 4 lúc 02:51Z ngày 21/12 neo ở sha lượt BLOCKED. E1 mang từ lượt 2, E2 từ lượt 3, dù
  `scripts/lib/ops-local.mjs` và `pipeline/push-ops-facts.mjs` đã đổi. Hai eval ấy có chạy xanh ở chính lần BLOCKED, nên kết luận không sai,
  nhưng dòng bằng chứng trỏ về lần chạy trên mã cũ. Lượt 5 của HT68 chạy lại mọi eval, nên bằng chứng cuối không dính.
- **Vì sao dễ mắc:** hướng dẫn chấm lại sau BLOCKED (`F/skills/feature-loop/SKILL.md:522`) không nói neo vào đâu; thông báo của `s4-args` chỉ
  ghi «sha dòng round trước». Không thấy lưới nào phía sau đối chiếu lại: trong gói `acceptance-gate`, chỉ `acceptance-gold.mjs` đọc trường
  `carried_from_round`.
- **Sửa đúng thì còn nhanh hơn:** cho `carry-plan` đọc kết quả theo sha của mốc, kể cả của lần BLOCKED cùng lượt. Mô phỏng trên NK2: mang được cả
  13 eval, hợp lệ, gồm E13, eval mà theo P2 buộc phải chờ khoá `s4`. Hiện neo đúng thì chỉ mang được E8.
- **Đề nghị tối thiểu:** `s4-args` dừng, gọi tên hai sha, khi mốc đưa vào khác `anchorSha`.
- **Bật `suite_paths` thì lỗi lan sang bộ test:** gọi thử `planSuites` với vùng `app/**`, neo ở lượt BLOCKED thì `app_ui` được mang từ lượt 4 dù
  `app/tests/nguon-kho.test.tsx` đã đổi. Nên sửa lỗi này trước khi bật khoá ấy.
- **Cách né ngay:** sau BLOCKED, neo ở sha của lượt có số nhỏ hơn một, không neo ở sha của lượt BLOCKED; không chắc thì dùng `--no-carry`.

## Khoá có sẵn mà chưa bật

Thêm chiều 21/12 theo câu hỏi của Mạnh. Kit 3.10.0 có 99 khoá trong sổ (`acceptance-gate/3.10.0/scripts/so-khoa.cjs`); kho và đợt đã khai
46, còn 53 vắng. Phần lớn khoá vắng thuộc thiết kế, tri thức, trợ lý quyết định, không liên quan các mục K ở trên. Bảng dưới chỉ giữ
khoá chạm đúng vấn đề đã đo.

**Cập nhật 11:21Z:** PR [820](https://github.com/phanlemanh/onehub-invest/pull/820) đã gộp, theo lời Mạnh lúc 10:21Z. Trong bảng dưới, bốn khoá
`suites_after_evals`, `repin_scope: diff`, `pre_push_premerge`, `duong_nen_doc_lai` nay đã bật. Mạnh cũng nói rõ **không bật `suites_from_ci`**,
nên 1.037 phút ở dòng đầu chỉ còn là số tham khảo. Cột «Hiện tại» giữ trạng thái trước 11:21Z.

Số phút là **mô phỏng trên 35 lượt đã chạy**, chưa bật thật khoá nào. Các dòng có phần chồng nhau, không cộng thẳng.

| Khoá | Hiện tại | Trị | Được bao nhiêu | Giá phải trả |
|---|---|---|---|---|
| `suites_from_ci`, kèm khoá suite cho `scripts/` | vắng | K9; 4/5 lượt hỏng vì lỗi test chung (K5); phần suite của K1 | **1.036,9′ trên 28 lượt** (3.481,6 còn 2.444,7) | cần lời riêng của Mạnh; PR nháp mở từ cuối S3; 22 ca CI bỏ qua (app 21, agent 1) không còn chạy ở lượt chấm |
| `suite_long_running` | đã bật giữa đợt | K2 | 1.149,6′ là phần đã mất vì bật muộn và đặt thấp | xong, PR [811](https://github.com/phanlemanh/onehub-invest/pull/811) |
| `suite_paths` | vắng | K3 | 97,2′ ở 3 lượt, không phải 286,7′ như ước cũ | phải giữ danh sách vùng đọc đúng cho từng suite |
| `han_thue_phut`, `s4_tran_gom_phut` | 90 và 60 | K6 | hạn 240′: bớt 15/29 lần gia hạn; trần 240′: máy tự duyệt ít nhất 14/21 đơn đã phải chờ giám sát | khoá của phiên chết được thu về muộn hơn |
| `suc_khoe.he_so_cho` | vắng, mặc định 1,5 | một ý của K10 | 1,3 thì 31 sự kiện `thieu-cho` còn 0 | biên bộ nhớ hẹp hơn |
| `kiem_moi_truong` | vắng | bản chép DB cũ ở máy phụ (124,8′, đã sửa) | chỉ phòng tái diễn; chỉ báo, không chặn | kho phải viết lệnh kiểm |
| `lan_db` | vắng | va vai `ci-db-init` (275,8′, đã sửa) | chỉ phòng tái diễn | kho phải viết lệnh dựng và hạ cụm DB |
| `suites_after_evals` | vắng | K1 | **0′** | lượt xanh dài thêm chút ít |
| `pre_push_premerge` | vắng, đứng kế trong thứ tự bật | CI đỏ tránh được | **0/7 lần đỏ**, và sẽ chặn đẩy hồ sơ chờ ký (K13) | chưa nên bật |
| `repin_scope: diff` | vắng | ghim lại | khoảng 0,6′ trên 136,8′ của lượt ghim BT9 | không đáng kể |
| `repin_parallel_suites` | vắng | ghim lại | nhiều nhất 39,5′ mỗi lượt ghim | chín suite chạy cùng lúc; chưa biết còn va nhau không |
| `duong_nen_doc_lai` | vắng | đo đường nền | chưa đo; ba hàng HT68, NK2, HT27 cùng commit gốc nên có chỗ dùng lại | cần lời riêng của Mạnh |
| `tep_chu_ho_so`, nhóm `gop_*`, `chuyen_gop` | vắng | lúc gộp | không đo được: chưa hàng nào của đợt gộp ở mốc chốt | |

**Đếm trên 16 phát hiện K:** khoá trị trọn 2 (K2 đã bật, K9), trị một phần 5 (K1, K3, K5, K6, K10), không trị 9 (K4, K7, K8, K11, K12, K13,
K14, K15, K16; phải sửa kit). **Đếm trên 8 việc của kho ở mục dưới:** 5 việc đã xong; trong 3 việc còn mở, khoá trị 2 (`suite_paths`, bộ `scripts/`) và
không trị được việc lớn nhất là `pipeline_that`.

Ghi chú cách đo:

- **`suites_from_ci`:** cộng thời gian thật của sáu suite có job CI tương ứng: app_ui 412,0 · pipeline_a 310,8 · agent 181,4 · pipeline_b
  111,9 · app 15,2 · ui_lint_rules 5,6. `pipeline_that`, `portal_static` và `dc1` ở lại máy. 34 ca pipeline mà CI bỏ qua vẫn chạy trong
  `pipeline_that`. Lượt HT68 02:53Z vẫn hỏng dù bật, vì `pipeline_that` cũng đỏ. Phần «4/5 lượt» là suy ra: CI có DB riêng cho mỗi job.
- **`suites_from_ci` không giúp lượt ghim lại:** `F/scripts/repin-lane.mjs` không đọc khoá này, nên ghim lại vẫn chạy đủ suite. Ở BT9 năm
  suite đã có trên CI chiếm 38,5′.
- **`suite_paths`:** chạy đúng hàm `planSuites` của kit trên nhật ký thật. 90,3′ là một lần `pipeline_that` của NK2. Lý do không mang được
  suite sang: lần sửa chạm vùng đọc 76 · nhật ký lượt trước có hai sha 32 · suite lượt trước đỏ 30 · `cannot_run` 8 · lần sửa đổi
  `config.yaml` 7 · thiếu dòng suite 3.
- **`suites_after_evals`:** kit chỉ chờ nhóm eval chạy song song (`F/workflows/acceptance-verify.js:1600-1650`). Mọi eval máy đỏ của đợt
  đều khai `chay_rieng`, nhóm này chạy sau suite. Nếu kit cho nhóm ấy chạy trước, 6 lượt bớt được 358,9′, đổi lại 12,9′ chờ thêm trên
  toàn đợt.
- **Ghim lại BT9** (sau mốc chốt, xong 09:15Z): 136,8′, trong đó suite 136,2′ và riêng `pipeline_that` 96,7′.
- **`s4_tran_gom_phut`:** 30 đơn gia hạn, 24 đơn chờ giám sát phán, 21 trong số đó vì ước dài hơn 60′. 14 đơn ghi đúng khoá đang giữ;
  6 đơn ghi nhầm khoá nên vẫn phải chờ; 1 đơn không đọc lại được.

## Việc của kho này

| Việc | Phút mất | Trạng thái ở mốc chốt |
|---|---:|---|
| `ci-db-init` đụng vai toàn cụm khi hai lượt chạy cùng máy phụ | 275,8 | đã gộp PR [814](https://github.com/phanlemanh/onehub-invest/pull/814) |
| `app_ui` treo ở SD-AC-6 và SL1-AC-8 | 218,3 | đã gộp PR [812](https://github.com/phanlemanh/onehub-invest/pull/812) |
| Bản chép DB trên máy phụ cũ từ 13/12, làm đỏ ON12-AC-5 | 124,8 | chép mới 20/12 19:14Z; chưa có bước kiểm tuổi trước đợt |
| Khai `pipeline_that` 90′ khi thực cần 71–113′ | 615,4 | đã nâng 180′, PR [811](https://github.com/phanlemanh/onehub-invest/pull/811) |
| Chưa khai `feature_loop.suite_paths` | 97,2 (mô phỏng) | chưa làm |
| Bộ test `scripts/` không vào lượt chấm; lệnh chạy khô có sẵn nhưng không luật nào của đợt nhắc | 3 trên 3 lượt đạt (K9) | chưa làm |
| `pipeline_that` nối đuôi, chiếm 57% thời gian chấm | 1.986 tổng | chưa làm; tách hay rút ngắn là việc lợi nhất của kho |
| Trần 120 giây của ca SLT-DC-10 | gộp trong 141,1 của HT68 | đã nới 240 giây, PR [815](https://github.com/phanlemanh/onehub-invest/pull/815) |

## Điều chưa xác minh

- Ai gửi tín hiệu lúc 06:24:18Z: không có bản ghi trực tiếp, chỉ có trùng giờ, phép khớp mẫu và việc không lệnh nào sống sót.
- CPU máy phụ 34%: số của giám sát.
- Lợi ích của mọi khoá ở mục «Khoá có sẵn mà chưa bật»: mô phỏng trên dữ liệu đã có, chưa bật thật.
- `duong_nen_doc_lai`: chưa đo được giờ bắt đầu của từng lượt đường nền. Móc `chan-s4` chặn cả lệnh chỉ đọc nhật ký vì trong lệnh có tên
  script đo đường nền.
- K15: vì sao đúng lần ấy tác tử theo câu 30 phút còn 29 lần khác thì không: bản ghi không giữ phần suy nghĩ của nó.
- K16: mới gọi `carry-plan` và `planSuites`; phần `s4-args` đọc từ mã và từ hai tệp args P2 đã sinh, vì phiên này không giữ khoá để chạy lệnh ấy.
- Phần giữ khe không thấy lượt: không biết bao nhiêu là lệnh chạy tay.
- Kết quả của bốn trong năm lượt đang chạy lúc chốt (lượt của NK2 đã đạt lúc 09:08Z, xem K9).
- Số 170′ ghim lại của NK2: ước của giám sát.
- So sánh với chạy tay: chưa có số nền.

Ba việc đã gửi kit trước đó (delivery-loop#156, #157, #158 và tệp đề nghị chấm trọn trên máy phụ) không nhắc lại ở đây.

## Phụ lục: script đo

Đầu vào trong thư mục `$S`: `wf/<HÀNG>--<mã lượt>.json` là bản ghi Workflow của từng phiên chấm; `snap/su-kien.jsonl` là bản chép sổ sự kiện của đợt.
Chạy từ gốc kho, ví dụ `S=<thư mục> node $S/khe.mjs`. Giờ xin khoá trong `khe.mjs` và giờ chờ người trong `q1.mjs` gõ từ sổ đợt; đợt khác phải thay.
Kit ghi sự kiện `xin` vào sổ thì bỏ được phần gõ tay ấy.

### tong.mjs

```js
import fs from 'fs';import {execFileSync} from 'child_process';
const S=process.env.S; // thư mục tạm chứa wf/ và snap/
const {quyetDinh,VUNG,trongVung}=await import(process.cwd()+'/scripts/suite-neu-doi.mjs');
const MOC=Date.parse('2026-12-21T08:22:00Z');const T=x=>Date.parse(x);const ph=x=>Math.round(x/6000)/10;
const DAY={HT68:'LL',NG5:'N1',GT6:'U1',HT27:'P1',NK2:'P2',DO2:'P4',BT9:'P5'};
const L=[];for(const f of fs.readdirSync(S+'/wf')){const o=JSON.parse(fs.readFileSync(S+'/wf/'+f));L.push({h:f.split('--')[0],id:o.runId,o,t0:o.startTime,t1:o.startTime+o.durationMs})}
L.sort((a,b)=>a.t0-b.t0);
const ten=l=>{const lab=l.label||'';let m;return lab};
// prompt co lenh? 
const suiteCua=(o)=>{const R={};for(const a of o.workflowProgress.filter(x=>x.type=='workflow_agent'&&/suite-neu-doi/.test(x.label||''))){R[a.label]??=[];R[a.label].push(a)}return R};
export {S,L,DAY,MOC,T,ph,quyetDinh,VUNG,trongVung,suiteCua};
if(process.argv[2]=='nhan'){const s=new Set();for(const l of L)for(const a of l.o.workflowProgress)if(a.label&&/machine/.test(a.label))s.add(l.h+'|'+a.label);console.log([...s].join('\n'));const o=L[6].o;console.log(JSON.stringify(o.result.runLog||[]).slice(0,3000));console.log(Object.keys(o.result),Object.keys(o.args||{}))}
```

### luot.mjs

```js
import {S,L,MOC,T,ph,quyetDinh,VUNG,trongVung} from './tong.mjs';import fs from 'fs';import {execFileSync} from 'child_process';
const TEN=['agent','app','app_ui','pipeline_a','pipeline_b','pipeline_that','ui_lint_rules','portal_static'];
const lenh=a=>(a.promptPreview||'');
export const X=[];
for(const l of L){const o=l.o;const su={};
 for(const a of o.workflowProgress.filter(x=>x.type=='workflow_agent'&&/^machine/.test(x.label||''))){
  const m=lenh(a).match(/suite-neu-doi\.mjs (\w+) --/)||(a.label.match(/suite-neu-doi\.mjs (agent|app|app_ui) --/));let k=m?m[1]:/ui_lint_r/.test(a.label)?'ui_lint_rules':/portal_st/.test(a.label)?'portal_static':/cd app && bash/.test(a.label)?'dc1':null;
  if(!k){if(/suite-neu-doi/.test(a.label))k='?pipeline';else continue}
  const t0=a.startedAt,d=a.durationMs??null;(su[k]??=[]).push({t0,phut:d?ph(d):null,state:a.state})}
 const rl=(o.result?.runLog||[]).map(x=>{try{return JSON.parse(x)}catch{return{}}});
 const sha=rl.find(x=>x.sha)?.sha||o.args?.generated_sha||(typeof o.args==='string'?(JSON.parse(o.args).generated_sha):null);
 const ma={};for(const r of rl){const m=(r.cmd||'').match(/suite-neu-doi\.mjs (\w+) --/);if(m)ma[m[1]]=r.exit_code??(r.cannot_run?'cr':null)}
 X.push({h:l.h,id:l.id,t0:l.t0,t1:l.t1,phut:ph(l.t1-l.t0),status:o.status,verdict:o.result?.verdict||null,sha,su,ma,rl:rl.length,round:rl.find(x=>x.round)?.round})}
if(process.argv[2]!=='im'&&process.argv[1].endsWith('luot.mjs'))for(const x of X)console.log(x.h,x.id.slice(0,11),'r'+x.round,new Date(x.t0).toISOString().slice(5,16),x.phut,x.verdict||x.status,(x.sha||'').slice(0,8),Object.entries(x.su).map(([k,v])=>k+':'+v.map(z=>z.phut).join('+')+'('+(x.ma[k]??'')+')').join(' '));
```

### q4.mjs

```js
import {X} from './luot.mjs';import {quyetDinh,VUNG,trongVung,ph} from './tong.mjs';import {execFileSync} from 'child_process';import fs from 'fs';
const git=(...a)=>{try{return execFileSync('git',a,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return null}};
for(const x of X){const p=x.su['?pipeline'];if(p){const dau=p[0].t0-x.t0<60000&&(x.h=='GT6'||x.h=='BT9');const k=dau?['pipeline_that','pipeline_a','pipeline_b']:['pipeline_a','pipeline_b','pipeline_that'];p.forEach((q,i)=>x.su[k[i]]=[q]);delete x.su['?pipeline']}}
const tong={},that=[];let R=[];
for(const h of [...new Set(X.map(x=>x.h))]){let xs=X.filter(x=>x.h==h).sort((a,b)=>a.t0-b.t0);const xanh={};
 for(const x of xs){const full=x.sha&&git('rev-parse','--verify',x.sha+'^{commit}');
  for(const [k,v] of Object.entries(x.su)){if(!VUNG[k])continue;const m=v.reduce((s,z)=>s+(z.phut||0),0);
   tong[k]??={lan:0,phut:0,thua:0,phutThua:0,xanhtruoc:0};if(m>0.05){tong[k].lan++;tong[k].phut+=m}
   if(k=='pipeline_that'&&m)that.push([h,new Date(x.t0).toISOString().slice(5,16),m,x.ma[k]??null]);
   if(xanh[k]&&full&&m>0.05){tong[k].xanhtruoc++;const d=(git('diff','--no-renames','--name-only',xanh[k].sha,full)||'').split('\n').filter(Boolean);const cham=d.filter(t=>trongVung(t,['scripts/suite-neu-doi.mjs',...VUNG[k]]));
     if(!cham.length){tong[k].thua++;tong[k].phutThua+=m;}
     R.push([h,k,xanh[k].khi,new Date(x.t0).toISOString().slice(5,16),m,cham.length,cham.slice(0,3).join(' ')])}
  }
  for(const k in x.ma)if(x.ma[k]===0&&full)xanh[k]={sha:full,khi:new Date(x.t0).toISOString().slice(5,16)};
 }}
if(process.argv[1].endsWith('q4.mjs')){console.table(tong);for(const r of R.filter(r=>r[1]=='pipeline_that'||r[5]==0))console.log(r.join(' | '));console.log(that.map(x=>x.join(' ')).join('\n'));
const gs={};for(const x of X)gs[x.h]=(gs[x.h]||0)+x.phut;console.log(gs)}
export {X,tong,R,that};
```

### khe.mjs

```js
import fs from 'fs';import {S,L,DAY,MOC,T,ph} from './tong.mjs';
const E=fs.readFileSync(S+'/snap/su-kien.jsonl','utf8').trim().split('\n').map(JSON.parse);
const KHE=['s4','phu','phu-2','phu-3','phu-4'];const MO={s4:T('2026-12-20T15:17:06Z')};
const G=[];const mo={};
for(const e of E){if(e.loai=='cap'&&KHE.includes(e.tai_nguyen)){MO[e.tai_nguyen]??=T(e.luc);mo[e.tai_nguyen]={khe:e.tai_nguyen,phien:e.phien,don:e.don,t0:T(e.luc)}}
 if(e.loai=='nha'&&mo[e.tai_nguyen]){G.push({...mo[e.tai_nguyen],t1:T(e.luc),ma:e.ma});delete mo[e.tai_nguyen]}}
for(const k in mo)G.push({...mo[k],t1:MOC,dang:true});
// don xin (tu lenh xin trong transcript + don GS dung)
const D=[['LL','2026-12-20T15:21:54'],['LL','2026-12-20T15:31:28'],['N1','2026-12-20T15:40:22'],['P2','2026-12-20T15:44:07'],['U1','2026-12-20T15:45:12'],['P1','2026-12-20T15:47:44'],['N1','2026-12-20T16:07:44'],['P2','2026-12-20T16:21:49'],['P4','2026-12-20T16:22:56'],['LL','2026-12-20T16:40:55'],['N1','2026-12-20T16:47:50','chinh'],['P5','2026-12-20T16:52:24'],['P1','2026-12-20T17:15:13'],['P1','2026-12-20T17:15:56','bo-co'],['P5','2026-12-20T17:15:20','chinh'],['P2','2026-12-20T17:58:02'],['LL','2026-12-20T18:02:46'],['LL','2026-12-20T19:10:42'],['N1','2026-12-20T19:29:50'],['N1','2026-12-20T19:30:19','chinh'],['P5','2026-12-20T19:31:05'],['P2','2026-12-20T20:08:05'],['P1','2026-12-20T21:45:25'],['U1','2026-12-20T23:42:06'],['P4','2026-12-21T00:07:05'],['P1','2026-12-21T00:14:21'],['LL','2026-12-21T00:27:52'],['N1','2026-12-21T00:29:25','chinh'],['FX','2026-12-21T01:50:02'],['P5','2026-12-21T02:36:47'],['P1','2026-12-21T02:37:11'],['P2','2026-12-21T03:28:35'],['U1','2026-12-21T04:25:44'],['LL','2026-12-21T05:17:27'],['P4','2026-12-21T05:34:49'],['P5','2026-12-21T06:40:01'],['U1','2026-12-21T06:55:16'],['P1','2026-12-21T06:54:50'],['LL','2026-12-21T06:56:19'],['P4','2026-12-21T07:07:32'],['N1','2026-12-21T07:12:48']].map(([p,t,c])=>({p,t:T(t+'Z'),chinh:c=='chinh',boCo:c=='bo-co'}));
const caps=E.filter(e=>e.loai=='cap'&&KHE.includes(e.tai_nguyen));
for(const d of D){const c=caps.find(e=>e.phien==d.p&&T(e.luc)>=d.t-3000&&(!d.chinh||e.tai_nguyen=='s4')&&!e._d);if(c){c._d=1;d.cap=T(c.luc);d.khe=c.tai_nguyen}else d.cap=MOC}
// hoat dong
const A=[];for(const l of L)A.push({p:DAY[l.h],t0:l.t0,t1:l.t1,k:'wf'});
for(const [p,t] of [['LL','2026-12-21T07:07:48'],['U1','2026-12-21T06:59:11'],['P1','2026-12-21T07:00:42'],['P2','2026-12-21T06:41:14'],['P5','2026-12-21T07:00:00']])A.push({p,t0:T(t+'Z'),t1:MOC,k:'dang'});
for(const e of E)if(e.loai=='may-phu-xong'&&e.chang?.chay_s){const t1=T(e.luc);A.push({p:e.phien,khe:e.tai_nguyen,t0:t1-e.chang.chay_s*1000,t1,k:'phu'})}
const hop=(ds,a,b)=>{let r=0,c=a;for(const x of ds.filter(x=>x.t1>a&&x.t0<b).sort((x,y)=>x.t0-y.t0)){const u=Math.max(c,x.t0),v=Math.min(b,x.t1);if(v>u){r+=v-u;c=v}}return r};
const ho=(ds,a,b)=>{const R=[];let c=a;for(const x of ds.filter(x=>x.t1>a&&x.t0<b).sort((x,y)=>x.t0-y.t0)){if(x.t0>c+300000)R.push([c,x.t0]);c=Math.max(c,x.t1)}if(b>c+300000)R.push([c,b]);return R};
const f=x=>new Date(x).toISOString().slice(11,16);const out={};
for(const k of KHE){const gs=G.filter(g=>g.khe==k);const m=MOC-MO[k];const giu=gs.reduce((s,g)=>s+g.t1-g.t0,0);let chay=0,phu=0;const hh=[];
 for(const g of gs){const a=A.filter(x=>x.p==g.phien&&(!x.khe||x.khe==k));chay+=hop(a,g.t0,g.t1);phu+=hop(A.filter(x=>x.k=='phu'&&x.p==g.phien&&x.khe==k),g.t0,g.t1);for(const z of ho(a,g.t0,g.t1))hh.push(g.phien+' '+f(z[0])+'–'+f(z[1])+' '+ph(z[1]-z[0])+'′')}
 // trong co don cho
 let tr=[],c=MO[k];for(const g of gs.sort((a,b)=>a.t0-b.t0)){if(g.t0-c>1000)tr.push([c,g.t0]);c=g.t1}if(MOC-c>1000)tr.push([c,MOC]);
 let cho=0,choMoi=0;for(const [a,b] of tr){const ds=D.map(d=>({t0:d.t,t1:d.cap,chinh:d.chinh,boCo:d.boCo}));cho+=hop(ds.filter(d=>k=='s4'||!(d.chinh||d.boCo)),a,b);choMoi+=hop(ds,a,b)}
 out[k]={mo:ph(m),giu:ph(giu),pct_giu:Math.round(giu/m*100),co_luot:ph(chay),giu_khong_luot:ph(giu-chay),trong:ph(m-giu),trong_co_don_hop_le:ph(cho),trong_co_don_bat_ky:ph(choMoi),so_lan_cap:gs.length};
 if(process.argv[1].endsWith('khe.mjs')){console.log(k,'trong',tr.filter(z=>z[1]-z[0]>120000).map(z=>f(z[0])+'–'+f(z[1])+' '+ph(z[1]-z[0])).join(' · '));console.log('   giu khong luot',hh.join(' · '))}}
if(process.argv[1].endsWith('khe.mjs')){console.table(out);for(const d of D)console.log(d.p,f(d.t),'→',f(d.cap),ph(d.cap-d.t),d.khe||'-',d.chinh?'chi-may-chinh':'');const c={};for(const d of D){c[d.p]=(c[d.p]||0)+d.cap-d.t}for(const k in c)console.log(k,ph(c[k]))}
export {out,D,G,A,hop,E};
```

### dodau.mjs

```js
import {X} from './q4.mjs';let tong=0;
for(const x of X){if(!['REJECT','BLOCKED'].includes(x.verdict))continue;const r=[];for(const [k,v] of Object.entries(x.su))if(typeof x.ma[k]=='number'&&x.ma[k]!==0){const z=v.at(-1);r.push([z.t0+z.phut*60000,k])}
 if(!r.length)continue;r.sort((a,b)=>a[0]-b[0]);const sau=(x.t1-r[0][0])/60000;tong+=sau;console.log(x.h,new Date(x.t0).toISOString().slice(5,16),x.verdict,r[0][1],'do o phut',((r[0][0]-x.t0)/60000).toFixed(0),'con chay them',sau.toFixed(0),'cac do',r.map(z=>z[1]).join())}
console.log('tong',tong.toFixed(0))
```

### q1.mjs

```js
import {X} from './q4.mjs';import {D,E,A} from './khe.mjs';import {DAY,MOC,T,ph} from './tong.mjs';
const THAT=new Set(['HT68 12-20T15:38','HT68 12-20T21:47','NG5 12-20T21:48','NG5 12-21T02:38','GT6 12-20T15:48','GT6 12-21T00:09','DO2 12-21T02:50','BT9 12-20T22:49','BT9 12-21T02:38']);
const NG={HT68:[['2026-12-21T00:09:30','2026-12-21T00:24:17'],['2026-12-21T05:15:27','2026-12-21T06:55:49']],NG5:[['2026-12-21T05:23:11','2026-12-21T06:56:29']],GT6:[['2026-12-20T19:00:44','2026-12-20T23:41:56'],['2026-12-21T04:24:45','2026-12-21T06:55:40']],NK2:[['2026-12-21T02:38:08','2026-12-21T03:28:36']],DO2:[['2026-12-20T16:47:37','2026-12-20T23:42:18']],HT27:[],BT9:[]};
const slug={HT68:'nhip-song-db-khong-ghi-cay-kho',NG5:'danh-ba-nguoi-len-cloud',GT6:'doi-gia-cung-can',HT27:'cloud-sync-hong-phai-bao',NK2:'thuoc-van-hanh-nguon-kho',DO2:'do-mot-can-nha',BT9:'mot-cua-goi-model'};
export const Q1={};
for(const h in slug){const bd=T(E.find(e=>e.loai=='hang-ke'&&e.hang==slug[h])?.luc||'2026-12-20T15:17:06Z');const n=Math.floor((MOC-bd)/6000);const k=new Array(n).fill('con');
 const to=(a,b,v)=>{for(let i=Math.max(0,Math.floor((a-bd)/6000));i<Math.min(n,Math.floor((b-bd)/6000));i++)k[i]=v};
 for(const d of D.filter(d=>d.p==DAY[h]))to(d.t,d.cap,'cho_khe');
 for(const [a,b] of NG[h])to(T(a+'Z'),T(b+'Z'),'cho_nguoi');
 for(const a of A.filter(a=>a.k=='dang'&&a.p==DAY[h]))to(a.t0,a.t1,'dang_cham');
 for(const x of X.filter(x=>x.h==h))to(x.t0,x.t1,THAT.has(h+' '+new Date(x.t0).toISOString().slice(5,16))?'cham_that':'cham_phi');
 const c={bat_dau:new Date(bd).toISOString().slice(5,16),tong:n/10};for(const v of ['cham_that','cham_phi','dang_cham','cho_khe','cho_nguoi','con'])c[v]=Math.round(k.filter(z=>z==v).length)/10;Q1[h]=c}
if(process.argv[1].endsWith('q1.mjs')){console.table(Q1);const s={};for(const h in Q1)for(const k in Q1[h])if(typeof Q1[h][k]=='number')s[k]=(s[k]||0)+Q1[h][k];console.log(s)}
```
