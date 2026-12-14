---
schema_version: 1
feature: Lệnh đo in độ trễ từ lúc tin đăng tới lúc hiện trên Invest theo nguồn và theo ngày (p50, p90), đỏ khi vượt thước đã chốt
slug: thuoc-dang-den-invest-theo-nguon
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: machine-cleared
approved_by: Mạnh
approved_at: 2026-11-30T02:08:39Z
design_doc: docs/superpowers/specs/2026-11-30-thuoc-dang-den-invest-theo-nguon-design.md
---

# Acceptance Contract: thuoc-dang-den-invest-theo-nguon

## Context

- Hàng TT1 của đợt `tin-tuc-thoi-2411`. Đây là điểm «xong» của đường găng tin tức thời: TT2, TT3 và HT10 đều đo bằng lệnh này.
- Thước Mạnh chốt 24/11, đo từ lúc tin đăng tới lúc hiện trên Invest, theo ngày:
  - S03: p50 ≤ 15′, p90 ≤ 60′;
  - S06: p50 ≤ 30′, p90 ≤ 2 giờ.
- Số nền 22–28/11 trên DB máy thu (design §3), cả hai nguồn đều đỏ:
  - S03: p50 khoảng 13 giờ;
  - S06: p50 khoảng 8,5 giờ.
- Ba mốc đo:
  - **đăng**: giờ đăng của nguồn;
  - **đủ trường hiện**: giờ tạo dữ kiện trường đầu tiên, với S03 thêm giờ gắn nhãn `offer`;
  - **hiện**: lượt `sync xong` đầu tiên bắt đầu sau mốc đủ trường hiện.

  Lý do chọn và giới hạn: xem `design_doc` §2.

## Criteria

- AC-1: Given DB có tin S03 và S06 thoả điều kiện hiện của Invest, và nhật ký sync có các lượt `sync xong`, When chạy lệnh, Then:
  - mỗi nguồn × ngày đăng (giờ VN) được một dòng;
  - mỗi dòng có số tin, p50 và p90 của «đăng → hiện» (phút), p50 của «đăng → đủ trường hiện»;
  - số khớp với đáp án tính tay trên cùng bộ đồ thử, kể cả tin S03 gộp từ hai bài (mốc đăng là bài sớm nhất).
- AC-2: Given một tin, When xác định mốc «hiện», Then:
  - đó là giờ `sync xong` của lượt đầu tiên có giờ bắt đầu (lấy từ mã run) ≥ mốc đủ trường hiện;
  - lượt `SYNC FAIL` và dòng `sync xong:` đời cũ không có giờ không bao giờ được tính.
- AC-3: Given tập tin đo, When so với Invest, Then:
  - tập tin là đúng các dòng thoả điều kiện hiện của `app/src/lib/offers-public.ts` (so tập mã tin với chính vị từ của app chạy trên
    cùng DB thử);
  - ngưỡng giá đọc từ `app/src/lib/offers-filters.ts`;
  - ngưỡng ở app đổi mà lệnh không theo thì phép kiểm ngang hàng đỏ và gọi tên hằng số lệch.
- AC-4: Given cửa sổ ngày, When phán, Then:
  - ngày trọn có p50 hoặc p90 vượt thước của nguồn ấy ra `đỏ`; ngày trọn không có tin nào của một nguồn ra `không có số`;
  - có ít nhất một ô `đỏ` hoặc `không có số` thì lệnh thoát 1; mọi ô xanh thì thoát 0;
  - hôm nay in nhãn `dở ngày` và không tính vào mã thoát.
- AC-5: Given tin đã đạt điều kiện hiện mà chưa có lượt sync nào bắt đầu sau mốc đủ trường hiện, hoặc tin thiếu mốc đủ trường hiện,
  When tính, Then tin ấy không vào phân vị, và dòng của ngày in riêng hai số `chờ sync` và `thiếu mốc`.
- AC-6: Given cờ `--json`, When chạy, Then stdout là một mảng JSON hợp lệ, mỗi phần tử một nguồn × ngày, cùng các trường của bảng.
  Không cờ nào được đổi mã thoát.
- AC-7: Given mọi đầu ra (bảng, JSON, stderr), When chạy trên DB máy thu, Then:
  - đầu ra chỉ có mã `S03` và `S06`, không mã tin, tên, số điện thoại hay chữ bài;
  - lệnh chạy trong giao dịch `READ ONLY` với `statement_timeout`, và ghi vào DB thì thất bại.
- AC-8: Given DB không nối được, nhật ký sync vắng hay không có dòng `sync xong` nào, hoặc cờ sai, When chạy, Then lệnh thoát 2 và in
  một dòng lý do. Không bao giờ in bảng rỗng rồi thoát 0.
- AC-9: Given DB máy thu thật, When chạy lệnh mặc định, Then:
  - lệnh mặc định in số cho cả S03 và S06 của ít nhất 5 ngày trọn, trong dưới 120 s;
  - `--ngay 2026-11-26`: p50 «đăng → hiện» và số tin n của mỗi nguồn lệch không quá 10% so với số nền (S03 70,2′ n 99, chụp lại 06/12 theo
    định nghĩa mốc mới của lời Mạnh 05/12; S06 514′ n 3.452 ở design §3), và `thiếu mốc` ≤ 1% n;
  - biên 10% vì tin cũ nghỉ dần làm tập tin của một ngày đã qua co lại; số nền có hiệu lực tới 07/12, quá hạn thì chụp lại số nền lúc
    chấm bằng câu nền đã ghi và so với nó.

## Coverage

- Trục theo bảng phủ ca ở design §4, số trong ô đếm từ DB máy thu:

  | Trục | Giá trị | AC |
  |---|---|---|
  | nguồn | S03 · S06 · nguồn khác | AC-1 · AC-3 |
  | S03 số bài của tin | 1 · ≥ 2 | AC-1 |
  | ngày | trọn · hôm nay · rỗng | AC-4 |
  | mốc đủ trường hiện | có · vắng | AC-5 |
  | mốc hiện | có lượt sau · chờ sync · lượt FAIL · dòng đời cũ | AC-2 · AC-5 |
  | điều kiện hiện | khớp app · app đổi ngưỡng | AC-3 |
  | đầu ra | bảng · JSON · lỗi | AC-6 · AC-8 |
  | an toàn | chỉ mã nguồn · chỉ đọc | AC-7 |
  | dữ liệu thật | số nền | AC-9 |
- Không chạy quét hình thái: các trục rút thẳng từ khoá nối và cột giờ của từng bảng nguồn, đếm từ DB máy thu (xem sổ quyết định).
- Mẫu số của thước (tin đã hiện, hay mọi tin đã đăng có nhãn offer) là Hỏi-1 ở Cổng Phạm vi. Lối khác được chọn thì AC-1, AC-4, AC-5
  đổi: tin `chưa hiện` vào phân vị như tin chưa tới (p90 tính trên cả nhóm chưa hiện).

## Đường đo

- «Chạy hằng ngày trên DB máy thu, có số S03 và S06»: chính lệnh này, bảo đảm bởi AC-9. Phần «hằng ngày» là lịch chạy, nằm ngoài vòng
  này (xem Out of scope).
- «Đỏ khi vượt thước»: AC-4.

## Out of scope

- Lịch chạy hằng ngày: plist launchd mới cần lời Mạnh, `scripts/*-daily.sh` thuộc làn ZCode, `cloud-sync.sh` là T3. Vòng này giao
  lệnh; GS giao ZV gắn lệnh vào lượt đêm có sẵn.
- Chặng «đăng → vào máy» của S06: `stg_chotot_ads.captured_at` là lần thu cuối, không phải lần đầu (20.182/21.294 tin có mốc đủ
  trường hiện trước nó).
- Đẩy số lên `ops_heartbeat` hay vẽ lên `/ops`.
- Đo S01, S02, S05, S08.
- Làm nhanh đường ống: đó là TT2, TT3, HT10.

## Notes

- S03 chưa tính khoảng chờ từ lúc gắn nhãn tới lượt transform kế (tối đa một nhịp nạp 15′).
- Giờ bắt đầu lượt sync có thể làm số «hiện» muộn hơn thật một nhịp sync. Hai sai lệch ngược chiều nhau (design §2).
- Khi HT10 đổi cách đẩy cloud, mốc «hiện» phải đọc nguồn mới.
- Ngoài-1 (máy định tuyến 2026-11-30, đề xuất S4 known-limits): Không ảnh hưởng số đo hay cổng người dùng. Chỉ khiến người bảo trì có thể tưởng câu truy vấn này là một bước của lượt chạy đêm. — `pipeline/sql/460_thuoc-do-tre.sql`
- Ngoài-2 (máy định tuyến 2026-11-30, đề xuất S4 known-limits): Phép kiểm tự động chưa bắt được trường hợp ai đó bỏ điều kiện nguồn ẩn khỏi lệnh đo. Số đo hôm nay vẫn đúng, nhưng sau này sửa sai chỗ đó có thể không bị báo đỏ. — `scripts/thuoc-dang-den-invest.db.test.mjs`
- Ngoài-3 (máy định tuyến 2026-11-30, đề xuất S4 known-limits): Phép kiểm ngưỡng giá dùng chính cách đọc của lệnh để tự so, nên nếu cách đọc sai thì kiểm vẫn xanh. Hiện chưa có dấu hiệu số đo sai. — `scripts/thuoc-dang-den-invest.db.test.mjs`
