---
schema_version: 1
slug: doc-gop-lien-tuc-lo-nho
feature: Bài S03 mới được đọc gộp theo lô nhỏ, chạy liên tục 24/7 thay cho lượt đêm
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: park         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh gõ «TT2: xếp lại» ở phiên giám sát; giám sát đợt dot0-cam-mau chuyển lời, P3 ghi
decided_at: 2026-12-03T19:26:38Z     # giờ P3 ghi; giờ Mạnh gõ không ghi được · ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: TT2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng TT2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/tin-tuc-thoi-2411.md#3914441459c65e017c20bd1167635e62db3d2bb8` — chưa có trang: mã TT2
Mốc: Tin S03, S06 lên màn trong vài phút: S03 trung vị ≤ 15′, S06 ≤ 30′ — 07/12/2026.

Bài S03 mới được đọc gộp theo lô nhỏ, chạy liên tục 24/7 thay cho lượt đêm

Vì sao: Đọc gộp ở lượt đêm làm S03 mất 1–3 ngày mới thành căn/giá. Đỉnh ~800 bài/giờ × 7,2 s/bài cần ~2 luồng.

## Số đo S0–S1 (03/12, đọc nhẹ chỉ đọc trên DB máy thu; không gọi model; `discovery/`)

**Độ trễ «bài vào máy → đọc gộp xong»**, theo ngày bài vào máy (giờ VN), chỉ tính bài đã đọc. Mốc vào máy = `captured_at` nhỏ nhất.

| Ngày | Bài vào | Đã đọc | p50 | p90 |
|---|---|---|---|---|
| 29/11 | 9.404 | 3.216 | 676′ | 995′ |
| 30/11 | 9.581 | 3.513 | 690′ | 1.006′ |
| 01/12 | 9.950 | 3.786 | 701′ | 1.007′ |
| 02/12 | 10.261 | 3.548 | 662′ | 959′ |

Bài chưa đọc phần lớn là bài trùng: lượt đêm đọc một bài đại diện cho mỗi nhóm trùng trong ngày.
**Lệnh TT1 không in chặng này** (nó in «đăng → hiện»; `460_thuoc-do-tre.sql`), và chưa chạy ở lượt đo này. Hàng phải thêm một câu đo chặng.

**HT6** (#539, đã ký) có trong checkout chính và đang chạy thật: 4 lời cùng lúc. Bước đọc của 8 đêm gần nhất mất 5.754–7.811 giây.
Đích của HT6 là ≤ 7.200 giây (2 giờ): 6 đêm gần nhất đạt, 2 đêm trước đó vượt (7.811 s và 7.626 s).

**Sức đọc:** 7,1 s mỗi lời (p50), 4 lời cùng lúc; đêm 02→03/12 đọc 3.528 bài trong 6.424 s, tức khoảng 1.980 bài/giờ. Đỉnh 1.210 bài
thô/giờ và 429 bài thô/15 phút (8 ngày). Một lượt 4 lời đủ sức, kể cả khi đọc mọi bài thô.

**Tiền.** Trần 20 USD/ngày: Mạnh 07/11 «Đồng ý trần 20 usd/ngày. Còn lại theo khuyến nghị» (ROADMAP §3 mục 34).

| Cách tính | USD/ngày |
|---|---|
| Đang chi (27/11–03/12) | 4,66–6,36 |
| Ước nếu đọc mỗi chữ bài khác nhau một lần (≤ 5.333 bài) | ≤ 7,8 |
| Ước xấu nhất, đọc mọi bài thô, không khử trùng (≤ 11.435 bài × 0,00147) | ≤ 16,8 |

**Chỗ hàng này một mình khó đạt 30 phút (ước, chưa đo):** bài phải chờ lượt nạp 15 phút một lần, mỗi lượt nạp 580 s (p50), 851 s (p90),
1.653 s (lớn nhất) rồi mới tới bước đọc. Riêng phần chờ nạp ước p90 khoảng 25 phút. Ban đêm 22:00–07:00 không có lượt nạp 15 phút:
7,7–11,9 % số bài mỗi ngày rơi vào đó, sát hoặc hơn 10 % nên tự nó có thể làm p90 cả ngày hỏng. Nạp là làn ZCode (ZV).

## Nhãn đọc gộp phục vụ ai, ngoài thước TT1 (03/12)

**Điều kiện hiện của Invest không đòi nhãn đọc gộp** (`VISIBLE` chỉ đòi loại hình, giá, m², phường, hạn 30 ngày). Đo tin S03 mới trong bảy
ngày đã đủ các trường ấy: 544 tin, 534 tin (98 %) có dữ kiện đầu tiên TRƯỚC nhãn, sớm hơn 660 phút (p50); 8 tin chưa có nhãn.
Giới hạn: «dữ kiện đầu tiên» là trường bất kỳ, chưa chứng tin đủ mọi trường và đã hiện vào lúc đó. P2 kiểm phần này.

| Ai dùng nhãn | Dùng để làm gì | Đo 7 ngày |
|---|---|---|
| PL20 gắn toà, phân khu | chữ bài cộng nhãn model | 345 phát biểu (91 toà, 254 phân khu), bên cạnh 16.646 phát biểu từ các luật gắn toà không dùng nhãn |
| Dự án của tin (`du-an-ten-bai`) | tên dự án trong bài | 0 phát biểu còn sống được tạo |
| Kiểm chéo thẻ địa chỉ nhóm | nhãn dự án dùng để đối chiếu, không phải nguồn địa chỉ | chưa đo |
| PL37 (đã gộp #666) | hiện toà, phân khu theo tin đăng trên Trang tin | +950 tin cộng dồn trên bản chép 28/11, không phải số mỗi ngày |
| Ops: DO1, gắn nhãn, báo cáo ngày | đo độ đúng theo ngày | không cần nhanh |
| Giá, m², phòng ngủ | không dùng | bộ đọc luật (parser) làm |

**Nghĩa là:** TT2 chủ yếu làm toà, phân khu của một phần nhỏ tin có sớm hơn. Chưa có số nào cho thấy nó rút «đăng → hiện», giá hay m².
Thước TT1 lấy mốc muộn hơn giữa nhãn và dữ kiện, nên TT2 có thể làm thước đẹp lên mà tin không hiện sớm hơn.

**Khuyến nghị đổi (03/12):** xếp lại (park) tới khi P2 kiểm xong, thay cho «build» ở bản phiếu đầu. Sau khi PL37 gộp, đo lại phần nhãn giúp.

## Lối chạy

| Lối | Làm gì | Giá |
|---|---|---|
| A | Gắn bước đọc vào cuối lượt nạp 15 phút | Không cần plist. Nhưng nạp 851 s cộng transform 177 s đã quá 900 s; thêm bước đọc làm lượt nạp kế trễ theo. |
| **B (khuyên)** | Job riêng 5 phút một lần, đọc bài mới của hôm nay và hôm qua, khoá một lượt của HT6 | **Cần plist mới: lời riêng của Mạnh.** ZCode cài. |
| C | Dịch vụ chạy mãi | Cần plist và giữ tiến trình sống; thêm chỗ hỏng mà B không có. |

Mã ước nhỏ: lệnh `hang-ngay --ngay <hôm nay>` đã có cờ song song, hết giờ, trần ngày, khoá.

## Bảng phủ ca

| Trục | Giá trị | Số hôm nay | Phải ra gì | Ai đọc phía sau |
|---|---|---|---|---|
| Bài | chữ mới | ≤ 5.333 chữ khác nhau/ngày | gọi một lần | PL18, PL20, PL37 |
| | trùng, đại diện đã đọc | phần lớn bài chưa đọc | không gọi lại | như trên |
| | trùng, bài tới sau có mã nhỏ hơn | chưa đo | không gọi lại chỉ vì đại diện đổi | sổ tiền |
| | sự kiện, bài thử, bài rỗng | 25–29 sự kiện, 23–24 bài rỗng (26–27/11) | không gọi | — |
| | nạp muộn qua nửa đêm | 1–12 bài/đêm | vớt bằng ngày hôm qua | như trên |
| Lượt | lượt trước còn chạy | có | lui, không báo lỗi giả (nay thoát 6 kèm JOB FAIL) | cảnh báo VH1 |
| | chồng lượt đêm 00:00 | có | một lượt một lúc | như trên |
| | một lời JSON hỏng khi lô chỉ có 1 bài | đã gặp 28/11, thành JOB FAIL | không báo hỏng cả bước | cảnh báo VH1 |
| | hết giờ, chạm trần, hết tiền, khoá sai | có mã riêng của HT6 | giữ nguyên mã | như trên |
| Giờ | 07–22h | 88–92 % số bài | theo thước 30 phút | nhà đầu tư |
| | 22–07h | 7,7–11,9 % | cần nạp đêm; ngoài phạm vi TT2 | nhà đầu tư |

Ngoài phạm vi: lịch nạp (làn ZV), transform lô nhỏ (TT3), đọc lại kho cũ, đổi model.

## Cần lời riêng của Mạnh

- Cài plist mới cho lối B (hoặc C). Viết mã và chạy thử tay không cần.
- Không khởi động lại dịch vụ nào ở lối B. Trần 20 USD/ngày không đổi.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: trong một ngày thường, từ lúc bài vào máy tới lúc đọc gộp xong mất bao lâu, và tốn bao nhiêu tiền?
- Kết quả nào là SỐNG: [đề xuất] bài vào 07–22h có p90 ≤ 30 phút (đếm bài đại diện), chi ≤ 20 USD trong ngày, và 0 lần báo hỏng giả.
  Bài 22–07h báo riêng.
- Kết quả nào là CHẾT: [đề xuất] p90 bài 07–22h > 60 phút, HOẶC chi vượt 20 USD trong ngày. Ở giữa thì làm tiếp: tách phần chờ nạp và phần
  chờ đọc rồi quyết ai sửa.
- Timebox: [đề xuất] 7 ngày trọn sau khi bật công tắc (thay hạn 07/12 của lần đề xuất trước; mốc MSD2 không gắn ngày).
- Điều kiện kết luận: chỉ xét ngày mà lượt nạp 15 phút chạy đủ nhịp. Ngày có từ 5 nhịp bị mất trở lên thì ghi riêng, không kết luận SỐNG hay CHẾT.
- Khác câu `bat_khi` của hàng: hàng ghi cả ngày, ở đây chỉ phán bài vào 07–22h (Hỏi-4 của hợp đồng).

## Quyết định: xếp lại (04/12)

Mạnh gõ nguyên văn «TT2: xếp lại» ở phiên giám sát (giám sát chuyển lời). Chưa viết mã.

Mở lại khi có đủ hai điều:
1. P2 kiểm xong.
2. Có số cho thấy nhãn đọc gộp làm tin hiện sớm hơn.

## Đo lại và xin mở lại (23/12)

Ô vẫn là `decision: park`; chỉ lời Mạnh ở Cổng Phạm vi đổi nó (Hỏi-1 của hợp đồng).

Đổi so với 04/12:

- Đích đổi: bản mục tiêu 15/12 (ROADMAP §3 mục 78) cần tin đã làm giàu tới người dùng API sau 5–10 phút. BT22 đo model đọc chiếm 870–990 trong
  905–1.040 phút của vòng ấy.
- Trần tiền chung 20 USD/ngày, 500 USD/tháng: Mạnh duyệt 23/12 («Duyệt trần chung»). Lời ấy không phải lời mở lại TT2.
- Có lối thứ tư không cần plist: đọc trong lượt nạp 15 phút, trước `transform`. Lối này thay lối B ở bảng «Lối chạy».

Hai điều kiện mở lại ghi ngày 04/12: phần P2 kiểm chưa soát lại ở vòng này; chưa có số cho thấy nhãn làm tin **hiện sớm hơn trên Invest**. Lý do
mở lại là vòng phút tới API, không phải Invest.

Số mới ở `discovery/do-nen-2312.txt` và design §1. Ngưỡng SỐNG và CHẾT đề xuất ngày 03/12 giữ nguyên
(phán trên bài vào 07–22h). Trần tiền tách hai lớp: bước đọc ban ngày 10 USD, mọi việc cộng lại 20 USD (HT87).

## Kết quả đo điều kiện mở lại (23/12, bản sửa buổi tối)

Bản đầu (chiều 23/12) chỉ đếm tin có m² (669) và kết luận «nhãn không làm tin nào hiện sớm hơn». Kết luận ấy **đã rút**: cổng còn hiện 482 tin chỉ có
dải diện tích. Lệnh `discovery/do-hien-2312.mjs`, số ở `do-hien-2312.txt`; bản chép DB máy thu tới 23/12 06:44Z, tin S03 còn sống, vào máy 16–22/12.

| Nhóm tin | Số tin 7 ngày | Vai của nhãn đọc gộp |
|---|---|---|
| Tin chữ có m² | 669 | Không làm tin hiện sớm hơn: 652 đủ điều kiện trước nhãn, 15 chưa có nhãn, 2 sau nhãn mà không nhờ nhãn |
| Chỉ có dải, toà hay phân khu từ luật không cần nhãn | 406 (một tin có cả hai nguồn) | Không cần nhãn |
| Chỉ có dải, toà hay phân khu chỉ nhờ nhãn | 76 (khoảng 11 tin mỗi ngày) | **Cần nhãn**: không có nhãn thì không có dải, tin không hiện |
| Tin chỉ có ảnh | 520 | Luật giữ ở máy thu, 0 tin lên cổng |

Trễ vào máy → hiện được, cả 1.151 tin: p50 50′, p90 4.702′. Có m²: 39′ và 68′. Chỉ có dải: 1.771′ và 6.974′, nhưng 329/482 tin nhận dải trong cùng
khung 16h; đó là đợt mở ô chặn ngày 21/12 (mục dưới). Riêng tin vào 22/12 (sau đợt ấy): p50 50′, p90 121′, và ít nhất
90% tin đủ trường trong 4 phút sau khi thành tin.

Đối chiếu với thước vòng phút (BT22) trên cùng 1.151 tin: tới lúc đã làm giàu p50 1.038′; tới lúc hiện p50 50′. Hai thước đo hai điểm kết thúc khác nhau.

### Nhóm chỉ có dải trong nhịp thường, và đợt 16h ngày 21/12

Lệnh `discovery/do-dai-2312.mjs`, số ở `do-dai-2312.txt`. Tin thành từ 21/12 17h tới 23/12 13h44 (bản chép): 150 tin chỉ có dải.

| Toà, phân khu đến từ | Số tin | Thành tin → có dải, p50 / p90 |
|---|---|---|
| Luật không cần nhãn | 132 | 2′ / 3′ |
| Chỉ nhờ nhãn đọc gộp | 18 (khoảng 10 tin mỗi ngày) | 783′ / 1.321′; trong đó từ lúc có nhãn tới lúc có dải 344′ / 405′ |

Đợt 16h ngày 21/12: phép thử ngược của luật dải (HT64) bỏ chặn ô «cho thuê dài hạn × phân khu». Trước đó ô ở vùng đệm với 217/266 tin trúng (81,6%; cần từ
82% mới mở). Trong một lượt, số tin có dải lên từ 599 thành 3.970. Các tin cũ nhận dải cùng lúc nên trễ của tuần trông rất dài; đó không phải nhịp thường.

Hai điểm kết thúc, trên cùng 1.151 tin tuần 16–22/12: tới lúc hiện p50 50′; tới lúc đã làm giàu (định nghĩa BT22) p50 1.038′.

**Kết luận:** ở nhịp thường, nhãn quyết việc hiện của khoảng 10 tin mỗi ngày. Đọc liên tục cho các tin ấy hiện sớm hơn tối đa khoảng nửa ngày; mọi tin khác không
đổi. `decision` giữ `park`, không viết tiếp hợp đồng. Chặng kéo được nhiều tin nhất là lên cloud (HT10, HT85).
