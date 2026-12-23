# TT2 đọc gộp S03 liên tục — thiết kế

Hồ sơ `_acceptance/doc-gop-lien-tuc-lo-nho/`, hàng TT2, mốc MSD2 vòng phút. Đứng trên HT6 (gọi song song, khoá một lượt), TT1 và
HT87 trần chung tiền model (dãy P5 làm, gộp trước TT2).

## 1. Vấn đề và số nền

Model chỉ đọc bài S03 ở lượt 00:00, nên một bài vào máy buổi sáng phải chờ tới đêm mới có nhãn.

Đo 23/12 trên bản chép DB máy thu (tới 06:44Z), bảy ngày trọn 16–22/12, chỉ đọc, không gọi model
(`discovery/do-nen-2312.mjs`, kết quả `do-nen-2312.txt`):

| Số | Giá trị |
|---|---|
| Bài thô vào máy mỗi ngày | 9.650–11.937 |
| Lời gọi mỗi ngày bài sau khi gộp bài trùng | 3.240–4.016, trung bình 3.690 |
| Bài vào máy → có nhãn, p50 | 596–669′ (17–22/12); 16/12 lệch vì đêm 17/12 chỉ đọc 124 bài: 2.166′ |
| Bài vào máy → có nhãn, p90 | 953–988′ (17–22/12); 16/12: 2.509′ |
| Giây mỗi lời, p50 | 7,0–7,5 |
| USD mỗi lời | 0,00141–0,00147 |
| USD mỗi ngày chi | 4,69–5,82 đêm thường; 10,00 đêm bù 18/12 (7.060 lời) |
| Bài vào máy từ 22h tới 7h | 8,9–14,1% |
| Ảnh tới sau khi gói bài đóng | 0 trên 44.101; 111 ảnh tải hỏng (0,25%), lượt đêm cũng không có |

## 2. Ý chính

Lượt nạp 15 phút (7:00–22:00, đang chạy thật) nạp bài mới rồi chạy `transform`. TT2 chen bước đọc **giữa nạp và transform**:

```
nạp bài mới (3 s) → ĐỌC LÔ MỚI (≤ 4 phút) → transform (6 phút) → các bước sau như cũ
```

Nhãn có trước `transform`, nên tin nhận dự án, toà và tin bài ảnh ngay trong lượt ấy. Không cần plist mới, không cần tiến trình chạy mãi.

### So ba thứ tự (mô phỏng trên 7 ngày thật, 7,1 s mỗi lời, 4 lời cùng lúc, transform 6′)

| Thứ tự | Đọc xong p50 / p90 cả ngày | Nhãn vào tin p50 / p90 | Lời/ngày | USD/ngày | Lượt nạp dài thêm p50 / p90 |
|---|---|---|---|---|---|
| **Đọc trước transform, tối đa 240 s** | 9,8 / 15,4′ | **16,9 / 24,3′** | 3.935 | 5,63 | 92 / 192 s |
| Đọc cạnh transform | 9,7 / 14,9′ | 29,7 / 35,8′ | 3.942 | 5,64 | 0 nếu đọc xong trước transform |
| Đọc sau transform | 17,5 / 22,7′ | 29,7 / 35,8′ | 3.673 | 5,25 | 85 / 178 s |

Máy khuyên dòng đầu: nhãn vào tin sớm hơn 13 phút, đắt hơn dòng rẻ nhất 0,38 USD/ngày. Giá phải trả: **mọi** tin, kể cả tin chỉ cần chữ, lên
chậm thêm 92 giây (p50), 192 giây (p90). Số đo 03/12: 534 trên 544 tin Invest có dữ kiện đầu tiên trước khi có nhãn, tức phần lớn tin không chờ nhãn.
Đây là đánh đổi của người dùng nên là câu Hỏi-2 trên thẻ, máy không tự quyết. Hợp đồng viết theo dòng đầu; chọn dòng hai thì AC-2 và E2 đổi.

Độ dài lượt nạp nhanh 22–23/12, 101 lượt (`discovery/do-bo-sung-2312.txt`):

| | p50 | p90 | Lượt quá 900 s |
|---|---|---|---|
| Hiện nay | 495 s | 668 s | 3 |
| Thêm 92 s | 587 s | 760 s | 5 |
| Thêm 192 s | 687 s | 860 s | 7 |
| Thêm 300 s mọi lượt (chốt cứng, ca xấu nhất) | 795 s | 968 s | 14 |

Lượt quá 900 s làm mất nhịp nạp kế, bài chờ thêm 15 phút. TT2 làm việc ấy nhiều hơn một chút, nên bảng «số trên màn» của hợp đồng có hai dòng theo dõi nó.

### p90 ≤ 30′ có đạt không

Mô phỏng: sáu trên bảy ngày p90 cả ngày 14,5–15,1′; ngày 22/12 là 63,5′ vì 14,1% bài vào từ 22h tới 7h, khi không có lượt nạp 15 phút.
Nếu nạp cả đêm thì cả bảy ngày dưới 20′. Mô phỏng giả định lượt nạp đúng giờ; 22/12 thật có ba lần nhịp giãn thành 30 phút, nên số thật sẽ xấu hơn.

## 3. Các phần

| Phần | Việc |
|---|---|
| `agent/src/enrich/doc-gop-s03/lien-tuc.ts` (mới) | `chayLienTuc`: chọn bài hôm nay và hôm qua (giờ VN) chưa có nhóm nào đọc, cũ trước; gọi `chayLuot` sẵn có |
| `agent/src/enrich/doc-gop-s03/hang-ngay.ts` | tách luật chọn bài thành một hàm dùng chung; lượt đêm và lượt bù áp cùng luật nhóm đã đọc |
| `agent/scripts/doc-gop-s03.ts` | lệnh `lien-tuc [--thu]` |
| `pipeline/doc-gop-lien-tuc.sh` (mới) | vỏ: đọc công tắc, đặt trần, chốt cứng thời gian, đổi mã thoát |
| `pipeline/doc-gop-cong-tac.mjs` (mới) | `--bat`, `--tat` kèm `--ly-do`, `--xem`; một dòng `ops_audit` action `doc-gop:lien-tuc`, cùng nếp `gom-tin:hai-tang` |
| `pipeline/doc-gop-do-tre.mjs` (mới) | thước: vào máy → đọc xong theo ngày, tách 07–22h và 22–07h, kèm số lời và tiền |
| `scripts/zalo-import-daily.sh` | một dòng gọi vỏ ở nhánh lượt nhanh, trước `transform-zalo`, dưới dòng ranh giới làn (phần Claude) |
| `scripts/lib/canh-bao/job.mjs`, `nhat-ky-luot.mjs` | thêm bước mới vào danh sách bước model, để lỗi model không bị coi là hỏng chuỗi nạp |

### 3.1 Luật «nhóm đã đọc»

Hai bài cùng nhóm khi cùng ngày bài và trùng một trong ba khoá sẵn có của `khuTrung`: cùng tin (`offer_id`), cùng chữ sau khi bỏ link,
cùng băm chữ. Nhóm có một bài đã có nhãn đọc được (đúng model, đúng prompt, băm chữ còn khớp bài) thì không gọi nữa.

Luật hiện tại chỉ hỏi «bài đại diện đã có nhãn chưa». Bài tới sau có mã nhỏ hơn, hoặc hai nhóm nhập làm một sau `transform`, thì đại diện đổi
và máy gọi lại. Đo mô phỏng:

| Luật | Lời/ngày khi đọc 15 phút một lần | Lượt đêm đọc lại thêm |
|---|---|---|
| Hiện tại | 4.913 | 1 |
| Nhóm đã đọc, lượt đêm giữ luật cũ | 3.942 | 692 |
| **Nhóm đã đọc, áp cả hai lượt** | **3.942** | **0** |

Còn hơn lượt đêm 250 lời/ngày vì bài mới nạp chưa biết thuộc tin nào.

### 3.2 Tiền

- Trần riêng của bước ban ngày: 10 USD mỗi ngày (đề xuất, Hỏi-3), chỉ tính tiền của chính bước này (`run_id` có hậu tố riêng). Đêm đọc bù chi nhiều, như 10,00 USD
  đêm 18/12, không khoá ban ngày.
- Trần chung 20 USD mỗi ngày cho mọi việc: mọi lời của bước đi qua `goiCoTran` của HT87 (nhóm đọc lần một, dừng sau cùng). TT2 không dựng cửa thứ hai. Tên hàm lấy theo
  thiết kế HT87 bản nháp 23/12; kế hoạch thi công đọc lại khi HT87 vào `main`. HT87 bỏ trần riêng của lượt đêm; TT2 không chạm vào.
- Hết trần chung (`LoiHetTranChung`) xử như chạm trần riêng. Không xét được trần (`LoiTranKhongDocDuoc`) thì không gọi, thoát 7 kèm `JOB FAIL`: việc này cần người.
- Lời bị cắt ở chốt cứng để lại mức giữ trong bảng tiền của HT87, tức tính dư chứ không tính thiếu.
- Chạm trần: không gọi thêm, in một dòng `JOB WARN` có số bài còn lại, `transform` chạy tiếp, mã 0. Lượt 00:00 đọc phần còn lại bằng tiền của
  ngày mới. Không bài nào mất.

### 3.3 Thời gian

- 240 giây phát lời, 4 lời cùng lúc như HT6 đã chạy thật. Phần dư sang lượt sau, bài cũ trước.
- Một lời gọi được treo tới 240 giây và SDK thử lại hai lần, nên ngừng phát chưa đủ. Vỏ có chốt cứng 300 giây: quá thì dừng cả cây tiến trình, `transform`
  chạy. Nhãn đã ghi còn nguyên; lời bị cắt có thể mất tiền mà không có nhãn, tối đa 4 lời, khoảng 0,006 USD.

### 3.4 Không giẫm lượt khác

Dùng chung khoá `pg_try_advisory_lock(7303, 34)`. Bận (lượt đêm kéo dài, lượt bù tay) thì bước này lui: một dòng thường, mã 0, không gọi lời nào.
Lượt đêm và lệnh `bu` giữ mã 6 như cũ.

### 3.5 Lỗi

| Ca | Bước trả | Lượt nạp |
|---|---|---|
| Tắt, không có bài mới, khoá bận, chạm trần, hết giờ | 0 | chạy tiếp, xanh |
| JSON hỏng hay lỗi gọi lẻ | 0 và `JOB WARN` có số | chạy tiếp, xanh |
| Từ 5 lời trở lên và mọi lời lỗi gọi | 1 và `JOB FAIL` | chạy tiếp, xếp vào lỗi model |
| Hết tiền, khoá sai, thiếu khoá, không xét được trần chung | 4, 1, 5, 7 và `JOB FAIL` | chạy tiếp, báo cần người |

Bài JSON hỏng: ban ngày không gọi lại, lượt đêm gọi lại một lần. Gọi lại mỗi lượt thì một bài hỏng cố định bị gọi 61 lần mỗi ngày. Gọi lại đúng một lần ở lượt kế thì
phải thêm chỗ đếm số lần thử, trong khi 7 ngày đo không có bài JSON hỏng nào.

### 3.6 Công tắc

Máy thu chạy từ `main`, nên gộp PR là mã có hiệu lực ngay. Vì vậy bước mới mặc định tắt. Tắt thì lượt nạp chạy y như trước.
Riêng luật nhóm đã đọc của lượt đêm có hiệu lực ngay khi gộp: nó chỉ làm ít lời gọi đi.

## 4. Lối đã loại

- **Job riêng 5 phút một lần (lối B cũ):** cần plist mới, và nhãn vẫn phải chờ `transform` của lượt nạp kế.
- **Dịch vụ chạy mãi:** thêm tiến trình phải giữ sống, không nhanh hơn vì bài chỉ vào DB mỗi 15 phút.
- **8 lời cùng lúc:** p90 cả ngày 14,9′ so với 15,4′; chưa có số thật về hạn mức nhà cung cấp ở mức ấy.
- **Bỏ gộp bài trùng:** khoảng 17 USD/ngày riêng lần đọc này.

## 5. Bảng phủ ca

Số đếm từ DB, 7 ngày 16–22/12, trừ ô ghi nguồn khác.

| Chiều | Giá trị | Số thật | Phải ra gì | AC | Ai đọc phía sau |
|---|---|---|---|---|---|
| Bài | nhóm chưa đọc | 3.935 lời/ngày (mô phỏng) | gọi một lần | AC-2, AC-3 | gắn dự án, gắn toà, tin bài ảnh, soát mẫu, báo cáo ngày |
| | nhóm đã đọc, bài mới tới | khoảng 7.500 bài/ngày | không gọi | AC-3 | sổ tiền |
| | đại diện đổi, hai nhóm nhập một | 971 lời/ngày nếu giữ luật cũ | không gọi | AC-3 | sổ tiền |
| | bài sửa chữ sau khi đọc | chưa đếm được: DB chỉ giữ chữ mới nhất | nhãn cũ không còn khớp; nhóm không còn nhãn nào khớp thì gọi lại | AC-3 | như dòng đầu |
| | sự kiện hệ thống | 19–33/ngày | không gọi | AC-3 | — |
| | bài thử | 0/ngày trong cửa sổ | không gọi | AC-3 | — |
| | ngày bài là hôm qua (nạp sau nửa đêm) | có mỗi ngày | đọc ở lượt 7:00 nếu lượt đêm chưa đọc | AC-3 | — |
| Lô | dư giờ | p50 56 bài | đọc hết | AC-4 | — |
| | quá 240 s | 22 lượt/7 ngày | dư sang lượt sau, cũ trước | AC-4 | — |
| | lời treo | 0 lần đã thấy | cắt ở 300 s, transform chạy | AC-4 | lượt nạp |
| Tiền | trong trần | 7/7 ngày (5,63 USD) | gọi | AC-5 | — |
| | chạm trần riêng hay chung | 0/7 ngày | ngừng, lượt đêm đọc nốt | AC-5 | người xem nhật ký |
| | đêm chi nhiều | 1/7 (18/12: 10,00 USD) | ban ngày vẫn đọc nếu trần chung còn | AC-5 | — |
| | không xét được trần chung | chưa có, ca dựng | không gọi, báo đỏ | AC-5, AC-7 | người |
| Khoá | lượt đêm hay lượt bù đang chạy | lượt đêm xong 02:05, trước 07:00 | lui, không báo hỏng | AC-6 | cảnh báo job |
| Lỗi | JSON hỏng | 0/7 ngày; 5/8 ngày hồi 11/2026 (hồ sơ HT6) | cảnh báo, không đỏ | AC-7 | cảnh báo job |
| | hết tiền, khoá sai | 0/7 ngày; đã có 15/11 | đỏ, gọi tên | AC-7 | người |
| Giờ | 07–22h | 86–91% số bài | theo thước 30′ | AC-8 | đối tác API |
| Ảnh | tới sau khi gói bài đóng | 0/44.101 ảnh | không có ca này | ngoài phạm vi, vì đếm ra 0 | — |
| | tải hỏng | 111/44.101 ảnh | đọc phần có, như lượt đêm | như hiện nay | — |
| Giờ | 22–07h | 9–14% | báo riêng, không phán; ngoài phạm vi (Hỏi-4) | AC-8 | đối tác API |

## 6. Áp lên máy thu

Năm thứ ghi ở hợp đồng, mục «Áp lên máy thu». Gộp PR chưa gọi model lời nào; chỉ dòng bật công tắc mới bắt đầu.
