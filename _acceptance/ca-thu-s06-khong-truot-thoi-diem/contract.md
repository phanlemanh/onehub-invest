---
schema_version: 1
feature: Ca thử W5 và W8 của script thu số S06 chỉ gửi TERM khi bộ thu giả và script đều đã gắn bẫy tín hiệu, nên CI không đỏ vì máy chạy chậm
slug: ca-thu-s06-khong-truot-thoi-diem
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ci]
status: machine-cleared
design_doc: _acceptance/ca-thu-s06-khong-truot-thoi-diem/design.md
approved_by: Mạnh
approved_at: 2026-12-22
---

# Acceptance Contract: ca-thu-s06-khong-truot-thoi-diem

## Context

HT75 ca thử S06 không trượt thời điểm. Lượt `ci-test` của main tại 376fa51c9 (21/12) đỏ ở ca W8 của
`scripts/thu-so-s06-run.test.mjs`: «143 !== 130». PR gộp ở commit ấy không chạm `scripts/`, main kế xanh.

Gốc đo được, không suy: bộ thu giả ghi dấu «đã được gọi» TRƯỚC khi gắn bộ bắt tín hiệu, còn ca thử gửi TERM ngay khi thấy dấu ấy.
Chèn 0,5 giây vào đúng khe đó thì ca cũ đỏ y nguyên chữ của CI. Lỗi nằm ở ca thử; script thật làm đúng trong lượt đỏ ấy.
Hàng nền (test) — miễn điều kiện «số trên màn đổi».

Source input: GS giao 22/12, hàng HT75 của `docs/plan/lo-trinh.json`.

## Criteria

- AC-1: Given bộ thu giả bị làm chậm 0,5 giây giữa lúc ghi dấu «đã được gọi» và lúc gắn bộ bắt tín hiệu, When chạy đúng các hàm kiểm mà W5 và
  W8 dùng, Then cả ba bước gửi TERM (W5 chạy chồng, W8 bộ thu dừng kịp, W8 bộ thu lờ TERM) đều xanh và đều đã thật sự bị chậm. Chiều đỏ: thay
  bước chờ mới bằng bước chờ cũ, giữ bộ thu giả trong khe tới khi TERM đã gửi, thì W8 đỏ đúng «143 !== 130», tức đúng lỗi CI ngày 21/12.
- AC-2: Given script bị làm chậm 0,5 giây giữa lúc khởi bộ thu và lúc gắn bẫy, When chạy các hàm kiểm ấy, Then cả ba bước đều xanh và đều đã
  thật sự bị chậm. Chiều đỏ: bước chờ cũ, giữ script trong khe tới khi TERM đã gửi, thì W5 và W8 đỏ «quá hạn chờ wrapper thoát · chưa nhận
  tín hiệu». Hai dòng gắn bẫy của script mà thiếu, thừa hay đảo thứ tự thì ca thử dừng với lỗi gọi tên mốc.
- AC-3: Given các bản script cố ý làm hỏng của W5 (3 bản) và W8 (2 bản), When chạy ca đối chứng, Then cả năm bắt được bản hỏng vì đúng lỗi của
  nó, có ghim chữ; với W8 là «137 !== 130» cho bản không chuyển tín hiệu và «quá hạn chờ wrapper thoát · đã nhận tín hiệu» cho bản không
  KILL. Đỏ vì chữ khác, vì mất mốc hay vì quá hạn chờ dấu sẵn sàng thì ca đối chứng không được tính là đạt.
- AC-4: Given cây sau khi sửa, When chạy trọn tệp một lần và chạy nối tiếp 20 lượt W5, W8 cùng hai ca ép trễ, Then trọn tệp đúng 56 ca, 0 ca đỏ,
  0 ca bị bỏ qua trên macOS, và 20/20 lượt xanh; tệp chỉ có một chỗ gửi TERM và chỗ ấy đứng sau bước chờ mới; `scripts/thu-so-s06-run.sh`,
  `pipeline/thu-so-s06.mjs` và thư mục hồ sơ `s06-dung-som` không đổi một byte so với gốc nhánh.

## Coverage

- Bỏ quét hình thái: xem dòng sổ `descope` «bỏ coverage-scan».
- Trục «ai gắn bẫy muộn»: bộ thu giả (AC-1) · script (AC-2). Đủ vì TERM của ca thử chỉ đi qua hai tiến trình này.
- Trục «bước nào gửi TERM»: W5 chạy chồng, W8 bộ thu dừng kịp, W8 bộ thu lờ TERM. Đếm `kill("SIGTERM")` trong tệp hôm nay: 3 chỗ (AC-1, AC-2);
  sau khi sửa còn một chỗ chung (AC-4).
- Trục «ca đối chứng còn bắt đúng lỗi»: năm bản làm hỏng của W5 và W8 (AC-3).
- Trục hồi quy: các ca còn lại của tệp, sản phẩm không đổi (AC-4).

## Out of scope

- Khe thật trong `scripts/thu-so-s06-run.sh`, khoảng 0,5 mili giây giữa lúc khởi bộ thu và lúc gắn bẫy. TERM tới đúng khe thì có hai hậu quả:
  (1) script thoát mà không ghi dấu dừng ngày; (2) bộ thu chạy tiếp tới hết lượt trong khi khoá đã nhả, nên lượt sau có thể chạy chồng.
  Hồ sơ `s06-dung-som` (Ngoài-6) mới khai vế (1). Chưa có mã hàng: giám sát ghi sổ ngày 22/12 để cân nhắc cùng lần sửa script S06 kế.
- Bộ ca thử không canh khe ấy: ca thử luôn chờ script gắn bẫy xong mới gửi TERM, nên script sau này có nới khe rộng ra thì các ca vẫn xanh.
- Sửa ca W5 để phân biệt mã 143 do bộ thu tự thoát với 143 do bị giết: W5 đo chạy chồng, không đo việc này.
- 16 tệp ca thử khác của kho cũng gửi lệnh dừng cho tiến trình con; chưa soát tệp nào có cùng kiểu trượt.

## Notes

- **Hồ sơ `s06-dung-som` không phải ghim lại để gộp**, dù tệp ca thử nằm trong đường dẫn khai của phép đo E5 ở đó (GS đồng ý 22/12; PR 826
  vừa qua cổng theo cùng luật). Lưới trước khi gộp chỉ xét «bằng chứng cũ» cho hồ sơ có tệp nằm trong PR. Đo bằng commit thử tại máy
  ngày 22/12 trên main 14dd2af70, chỉ đổi tệp ca thử, `pre-merge-check.sh --base origin/main`: 0 hồ sơ cũ. PR này không được chạm
  `_acceptance/s06-dung-som/`. Lệnh của E5 ấy (chạy trọn tệp ca thử) được chạy lại ở E6 của hồ sơ này, kèm phép đếm ca.
- Nếu có chiến dịch ghim lại toàn kho (`--stale-all`): 57 hồ sơ đã ký hay máy đã thông khai đường dẫn phủ tệp này, phần lớn bằng `scripts/**`
  hoặc `**`.
- Khe thật của script đo bằng bản chép ở thư mục tạm, TERM gửi đúng trong khe. Chưa đo dưới launchd; launchd có thể tự dọn tiến trình con
  khi gỡ lịch.
- Script còn báo mã 143 thay cho mã thật khi bộ thu dừng nhanh hơn một nhịp kiểm (đo: bộ thu thoát 130, script thoát 143). Dấu dừng ngày
  vẫn được ghi, nên chỉ lệch con số trong nhật ký. Không sửa ở đây.
- CI chạy trên Linux, còn các phép đo ở đây chạy trên macOS. Trước khi gộp phải đọc nhật ký `ci-test` của chính PR: W5 chạy chồng, W8, W17,
  W17-đỏ, W18, W18-đỏ, W18 mất mốc đều chạy và xanh, không ca nào trong số đó bị bỏ qua.
- Script đứng yên quá 2 giây ngay sau khi chuyển TERM thì W8 vẫn có thể đỏ «143 !== 130» (mã lệch nói trên). Chấp nhận: trễ gấp bốn lần mức
  ép trễ, và nó nằm ở script, không ở bước chờ.
- Đường nền của kho chưa chạy ở bước này: các bộ kiểm chạm DB cần khoá máy, còn hàng này chỉ đổi một tệp ca thử không chạm DB.
- Gộp sau ZC29 giờ đồng hồ trong JOB STEP, vì hàng ấy khai đường dẫn phủ `scripts/**`.
- Ngoài-1 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Hôm nay bộ ca thử đúng và CI xanh. Nhưng nếu sau này có người thêm một cách gửi lệnh dừng viết khác đi, phép kiểm tự động sẽ không báo đỏ, và lỗi ca thử CI đỏ ngẫu nhiên do máy chạy chậm có thể quay lại mà không ai hay. — `_acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/khong-doi.sh`
- Ngoài-2 (máy định tuyến 2026-12-21, đề xuất S4 known-limits): Phép kiểm chỉ nhận ra một cách viết lệnh dừng nên nếu ai thêm cách viết khác thì không có cảnh báo. Hiện chưa ảnh hưởng gì tới người dùng hay CI. — `_acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/khong-doi.sh`
