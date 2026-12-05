---
schema_version: 1
feature: "Bài S03 vừa vào bảng nạp được dựng thành tin trong vài phút, không chờ hết lượt nạp, bằng đúng transform hiện có chạy theo lịch riêng"
slug: transform-phan-moi-lo-nho
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, db]
status: approved
design_doc: docs/superpowers/specs/2026-12-03-transform-phan-moi-lo-nho-design.md
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: transform-phan-moi-lo-nho

## Context

Hàng TT3 (mốc MSV2, hạn 07/12), chỉ S03. Lối A (GS phán 03/12): giữ nguyên transform, chạy theo lịch riêng. Nền 02/12 (ước): vào bảng nạp → thành tin
p50 19 phút, p90 32 phút. Một lượt transform: 142–154 giây trên bản chép; trên máy thu p50 181 giây, p90 280 giây.
KHÔNG có dịch vụ nền `com.oneinvest.transform-lo-nho` thì hàng này không đổi số nào. Plist là lời riêng của Mạnh, chữ ký Cổng Bằng chứng không phủ.

## Con số trên màn

| Số | Hôm nay | Sau TT3, có dịch vụ nền | Không có dịch vụ nền | Lệnh |
|---|---|---|---|---|
| S03, vào bảng nạp → thành tin, p90, 07–22h | 32 phút (02/12 cả ngày; ước) | đích ≤ 10 phút; SUY 7,5–8,4 phút, máy bận 11,6 phút; chưa đo | không đổi | `scripts/do-nap-thanh-tin.mjs` (AC-6) |
| S03, đăng → đủ trường để hiện | p50 27, p90 50 phút (181 tin, chưa tính đẩy cloud) | chưa đo | không đổi | câu đo trong phiếu |
| S03, đăng → hiện trên Invest | p50 739 phút (02/12, TT1) | TT1 KHÔNG đổi: nó đợi nhãn đọc gộp đêm | không đổi | `scripts/thuoc-dang-den-invest.mjs` |

## Criteria

- AC-1 (khi nào chạy): Given ma trận viết trước {đủ 3 phút · chưa đủ} × {có bài mới · không} × {s4 trống (vắng tệp) · có lượt chấm còn hạn · hết hạn · tệp hỏng} × {dưới trần ·
  chạm trần}, When gọi lô với đồng hồ và DB giả, Then mỗi ô ra đúng một trong «chạy» (tệp s4 hỏng thì nhường và cảnh báo), «chưa đủ nghỉ», «không bài mới», «nhường s4», «chạm trần»; mọi ô
  không chạy thoát 0, ghi đúng một dòng sổ (trừ «chưa đủ nghỉ» và «không bài mới»: không ghi), và không mở giao dịch ghi.
- AC-2 (3 phút tính từ lúc xong): Given lượt trước kết thúc lúc T (chạy 280 giây), When gọi lô ở T + 179 giây và T + 180 giây, Then lần đầu không chạy, lần sau
  chạy; chiều đỏ: tính từ lúc BẮT ĐẦU thì ca đỏ.
- AC-3 (biết có bài mới): Given DB của lượt, When (a) không gì đổi, (b) chèn bài, (c) sửa chữ bài tại chỗ, (d) giao dịch chèn mở trước nhưng commit SAU khi lô đọc
  mốc, (e) từng bước trong ba bước hỏng, (f) transform con báo bận (mã thoát riêng 76), Then (a) không chạy; (b), (c), (d) chạy ở lượt này hay lượt kế; (e), (f) lô dừng
  ngay, không chạy bước sau, mốc không tiến và lượt sau chạy lại.
- AC-4 (không hai lượt cùng lúc): Given một transform đang giữ khoá, When lô, lượt nhanh, lượt 00:00 tới, Then lô thoát 0 và ghi sổ «bỏ lượt»; lượt nhanh thoát 0, bỏ transform
  thì bỏ luôn bước phường và bước ảnh, vẫn làm hai bước sau; cả hai không ghi dòng tin nào; lượt 00:00
  chờ rồi chạy khi khoá nhả, quá 10 phút thì thoát khác 0. Giết tiến trình giữ khoá thì bên sau chạy được ngay. Lượt nhanh bỏ lượt vì lô KHÔNG tăng sổ 8 lượt, kể cả bước phường đụng khoá với lô. Lô giữ khoá suốt cả ba bước.
  Ca chồng thật: bước phường của lượt nhanh chạy chồng lô, rồi lô xong, thì phường và ảnh cuối bằng chuỗi đầy đủ. Chiều đỏ:
  bỏ câu xin khoá thì ca đỏ gọi «hai lượt cùng lúc».
- AC-5 (kết quả như chuỗi cũ): Given hai bản chép giống nhau cùng thêm bài mới (đơn, đăng lại, tìm mua, rổ), When một bản chạy lô, bản kia chạy ba bước của lượt nhanh, Then mọi cột
  của tin, phát biểu sống, gắn toà, gắn căn, phường và ảnh bằng nhau (trừ cột giờ và mã lượt, liệt cứng trong test); đổi một cột thường thì băm đỏ; chạy lô lần hai sau
  đó không đổi cột nào.
- AC-6 (thước): Given sổ mốc và DB của lượt, When chạy `scripts/do-nap-thanh-tin.mjs` (giao dịch READ ONLY), Then in theo ngày số bài, p50, p90, có lọc 07–22h; bằng đáp án tính
  tay; bài chưa bị sửa thì số báo không ngắn hơn thật; bài bị sửa sau khi đã thành tin thì loại ra và đếm riêng, không có số âm;
  in thêm p90 riêng phần không bị s4 chặn; chưa có sổ mốc thì in «ước»; không bài thì «không có số»; chỉ in mã nguồn và số.
- AC-7 (chờ ≤ 10 phút, mô phỏng có đối chứng): Given giờ vào thật của bài S03 một ngày 07–22h và thời gian lượt lấy từ sổ bước thật (213 lượt), When mô phỏng lịch mới và lịch hôm nay
  bằng CÙNG hàm mô phỏng, Then lịch hôm nay ra p50 và p90 lệch không quá 20% so với 19 và 32 phút (mô hình khớp thực tế, không chỉ «đỏ»);
  mô phỏng có nhịp gọi 60 giây và lượt nhanh giữ khoá; lịch mới p90 ≤ 10 phút. In thêm số khi lượt dài gấp 1,5 lần (không chấm). Lịch mới không đạt thì ca ĐỎ và dừng ở cổng, không nới ngưỡng.
- AC-8 (trần tải): Given sổ ngày, When lô chạm 200 lượt hay 6 giờ CPU node, Then không chạy nữa tới 00:00 giờ VN; mỗi dòng sổ có số lượt và CPU giây cộng dồn của ngày;
  sổ hỏng thì không chạy (đóng mặc định) và thoát khác 0. Lỗi 3 lần liền thì giãn nhịp
  còn 30 phút một lần và thoát khác 0 (launchd thấy lỗi), không ăn hết trần rồi im. CPU của DB đo và ghi sổ, chưa đặt trần.
- AC-9 (ranh giới): Given nhánh, When so với merge-base, Then `write-offers`, `offer-key`, `assert`, `transform-chotot` và phần trên ranh giới làn của `zalo-import-daily.sh` không
  đổi byte; `matchPhuong` như cũ trên 5.000 bài thật; không plist nào được cài bởi nhánh.

## Câu hỏi

- Hỏi-1 (lời riêng của Mạnh): có cho cài dịch vụ nền `com.oneinvest.transform-lo-nho`, gọi mỗi 60 giây, không? Khuyến nghị **cho**, áp SAU khi gộp và đo. Lối khác: không cho; khi đó
  hàng không đổi số nào, nên xếp lại.
- Hỏi-2: ngưỡng 10 phút đo 07–22h hay cả ngày? Khuyến nghị **07–22h**, vì đêm không có lượt nạp. Lối khác: cả ngày, phải đợi ZV nạp đêm.

## Coverage

Trục: điều kiện chạy (nghỉ · bài mới · s4 · trần) → AC-1, AC-2, AC-3, AC-8; tranh khoá (lô · lượt nhanh · 00:00 · chết giữa chừng) → AC-4; kết quả → AC-5;
đo → AC-6, AC-7; ranh giới → AC-9. Bỏ quét hình thái đầy đủ: xem sổ quyết định.

## Đường đo

- «p90 ≤ 10 phút cho S03» → AC-7 trước áp (mô phỏng), AC-6 trên một ngày trọn sau áp. SAU ÁP mà p90 (phần không bị s4 chặn) > 10 phút thì CHẾT, gỡ dịch vụ.
- «Chạy lại không nhân đôi» → AC-5. «Lệnh TT1» trong `bat_khi` không đo chặng này.

## Out of scope

- S06 (PL38); đẩy cloud (HT10); nạp và nạp đêm (ZV); đọc gộp (TT2); sửa TT1 (P2); viết lại đường ghi tin (lối B).
- Cài plist: bước áp, lời riêng của Mạnh.

## Notes

- Nhường s4 nghĩa là lúc s4 bị giữ dài, bài chờ như hôm nay. Tỉ lệ thời gian s4 bị giữ: không đo được, vì sổ đợt ghi lúc cấp (91 lượt từ 30/11 tới 03/12) mà không ghi lúc nhả; sau áp, sổ của lô đếm số lần nhường.
  Lúc s4 giữ dài thì p90 cả ngày có thể vượt 10 phút dù dịch vụ chạy đúng, nên ngưỡng CHẾT xét trên phần không bị s4 chặn. AC-7 không tính phần này.
- `t3_paths` không có transform-zalo, máy suy T2; phản biện từng đề nghị T3 vì chạm đường ghi tin. Lối A không đổi cách ghi.
