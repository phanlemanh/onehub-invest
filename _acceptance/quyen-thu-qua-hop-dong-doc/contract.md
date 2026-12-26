---
schema_version: 1
feature: Khối thu hỏi «nguồn này có được thu không» qua một tệp quyền do đường ống phát, thay vì đọc thẳng bảng của đường ống
slug: quyen-thu-qua-hop-dong-doc
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: approved
approved_by: Mạnh
approved_at: 2026-12-26
design_doc: docs/superpowers/specs/2026-12-25-quyen-thu-qua-hop-dong-doc-design.md
---

# Acceptance Contract: quyen-thu-qua-hop-dong-doc

## Context

Mỗi lượt thu hôm nay mở DB của đường ống để hỏi nguồn có được thu không. DB chết thì mọi nguồn ngừng thu, và khối thu không thể đứng
thành kho riêng (ADR-0020). Đo 25/12: ba trong mười lối vào không hỏi gì (S06 thu số, S09, S10), nên tạm dừng ba chỗ ấy trong sổ
không có tác dụng.

Vòng này thêm điểm hợp đồng thứ hai: đường ống phát quyền thu ra một tệp trên máy thu mỗi phút, khối thu chỉ đọc tệp ấy. DB chết thì
khối thu dùng bản gần nhất và nói bản ấy cũ bao lâu.

Hàng nền, miễn số trên màn. Số đổi: lối vào hỏi quyền từ 7 lên 10; lối vào mở DB để hỏi quyền từ 7 về 0. Phía đường ống do phiên này
viết; mã ở khối thu do làn thu viết qua LL.

Source input: hàng BT12 của `docs/plan/lo-trinh.json`; lời giao của giám sát 25/12/2026.

## Criteria

- AC-1: Given sổ nguồn ở máy thu, When bước phát chạy, Then tệp quyền có mọi nguồn trong sổ và mọi đơn vị của S05, S06, quyết định
  của từng dòng trùng `isRunnable` ở cả bảy trạng thái nguồn và bảy trạng thái đơn vị; tệp quyền 0600, đúng các trường đã khai, không
  có tên thật, `source_ids`, lý do dừng hay cột `note`, trừ khoá nhóm của S05 vốn là địa chỉ trang.
- AC-2: Given đã có một tệp quyền, When bước phát gặp DB chết, sổ trống, hay chết giữa lúc ghi, Then tệp cũ không đổi byte nào và bước
  phát thoát khác 0 kèm một dòng lý do; người đọc chạy song song không bao giờ đọc phải tệp dở.
- AC-3: Given tác vụ `ops-apply` mỗi phút, When nó chạy, Then tệp quyền được phát cả khi phanh `ops-apply.dung` bật lẫn tắt; phanh bật
  vẫn 0 lời gọi cloud và 0 lệnh áp; lệnh tạm dừng vừa áp có mặt trong tệp ngay lượt ấy; bước phát hỏng không đổi mã thoát của việc áp.
- AC-4: Given người đọc của khối thu và một tệp quyền, When hỏi một nguồn hay một đơn vị, Then trả được thu (0), không được thu (3) hay
  không đọc được quyền (2) kèm lý do và tuổi của bản quyền; tệp vắng, hỏng, phiên bản lạ, giờ ở tương lai hay quá hạn đều là 2; người
  đọc không mở DB và không in khoá đơn vị, trừ chế độ liệt đơn vị được thu mà bộ thu S05, S06 đọc; chế độ ấy trả đúng tập đơn vị bật và
  không lối vào nào chép nó ra nhật ký.
- AC-5: Given DB đường ống chết và bản quyền phát 3 giờ trước, When chạy lượt thu S01 (tuần và thử), S05, S06 quét đủ, S08, S09, S10 với
  nguồn đang bật, Then từng lượt gọi nhà cung cấp, ghi bản thu, và in một dòng tuổi của bản quyền; S02, S06 thu đuôi, S06 thu số qua được
  cổng quyền rồi dừng ở danh sách việc, dòng lỗi nói đúng lý do ấy. (cross-layer)
- AC-6: Given một nguồn bị đổi sang tạm dừng trong sổ và bước phát đã chạy, When lượt kế của từng lối vào trong mười lối vào bắt đầu,
  Then 0 lời gọi nhà cung cấp, một dòng mã nguồn kèm lý do, thoát 0, không có bản thu mới; tạm dừng một vùng S06 hay một nhóm S05 thì chỉ đơn
  vị ấy ngừng; lệnh thu gõ tay cho nguồn không ở trạng thái bật bị chặn, thoát 3 kèm lý do (Hỏi-3); lối vào mới chạy cùng bản build cũ
  của khối thu vẫn 0 lời gọi. (cross-layer)
- AC-7: Given lượt tuần S01 đang chạy giữa các lô, When S01 bị tạm dừng và bước phát đã chạy, Then lô kế không gọi nhà cung cấp và bản
  thu của các lô trước còn nguyên.
- AC-8: Given không có tệp quyền hoặc bản quyền quá hạn, When chạy từng lối vào trong mười lối vào, Then 0 lời gọi nhà cung cấp và thoát
  khác 0.
- AC-9: Given mã sau vòng, When soát các tệp thu và tệp bọc, Then không chỗ nào đọc trạng thái từ `source_registry`, `source_groups` hay
  gọi `vong-doi.mjs` để quyết thu; số chỗ nhập mã chéo khối trái luật không tăng so với main; trong mười ca cũ của
  `cong-tac-that`, chín ca giữ nguyên điều kiểm và xanh sau khi bàn thử phát quyền trước lúc chạy, một ca «DB lỗi thì không thu» được thay
  bằng AC-5 và AC-8.

## Coverage

Quét bằng morphological-scan, preset ma trận kiểm (design doc mục «Không gian đã quét»). Số đếm từ DB máy thu 25/12.

- Trục trạng thái nguồn, 17 dòng: active 7 (S01, S02, S03, S06, S08, S09, S10) · paused 4 (S05, S07, S11, S16) · draft 5 · completed 1 ·
  retired 0 · lạ 0 · không có trong sổ. Ô 0 dòng dựng bằng dữ liệu giả → AC-1. Ai đọc phía sau: mọi lối vào.
- Trục đơn vị, 108 dòng: S05 2 bật · S06 6 bật → AC-1, AC-4, AC-6. S03 57 (51 bật, 5 dừng, 1 gỡ): ngoài phạm vi, vì bộ nghe S03 theo
  danh sách nhóm của gateway, không theo sổ. S02 43 bật: ngoài phạm vi, vì bộ thu S02 chọn vùng từ bảng khác, chưa từng xét đơn vị.
- Trục tệp quyền: tươi · cũ trong hạn · quá hạn · vắng · hỏng · phiên bản lạ · giờ tương lai → AC-4, AC-5, AC-8.
- Trục DB: sống · chết · sổ trống → AC-2, AC-5. Nhật ký có 5 vòng S06 và 1 lượt S05 bỏ vì DB chết.
- Trục lối vào, số lượt mỗi tuần: S01 tuần 1 · S01 thử 7 · S02 7 · S05 28 · S06 quét đủ 14 · S06 thu đuôi 2.016 · S06 thu số 21 · S08 1 ·
  S09 1 · S10 1 → AC-5, AC-6, AC-8. Bước nạp phía sau đọc bản thu, khuôn bản thu không đổi.
- Chân ngành [NGÀNH: Unleash]: bộ phát cờ giữ bản gần nhất trên đĩa để chạy khi máy chủ vắng; quá hạn thì dừng là phần thêm của ta.

## Đường đo

- Thước: khối thu chạy khi DB vắng, dùng bản quyền gần nhất có ghi tuổi · số từ: lượt chạy thật từng lối vào với DB trỏ cổng chết và nhà
  cung cấp giả đếm lời gọi · bảo đảm bởi: AC-5.
- Thước: nguồn tạm dừng ngừng thu trong không quá một nhịp · số từ: đổi trạng thái, phát, rồi chạy lượt kế của từng lối vào · bảo đảm
  bởi: AC-6, AC-7.

## Out of scope

- S03: bộ nghe kênh nhóm vẫn chạy theo danh sách nhóm của gateway, tạm dừng S03 trong sổ không tắt nó (Hỏi-2).
- S02, S06 thu đuôi và S06 thu số chạy trọn khi DB chết: chúng còn lấy danh sách việc từ DB, thuộc BT13b.
- Dừng từng vùng của S02: hôm nay chưa có; dừng cả nguồn S02 thì có (AC-6).
- Bước nạp sau thu khi DB chết: bản thu được giữ, bước nạp vẫn báo hỏng như hôm nay (BT8).
- Gỡ phanh `ops-apply`: nút Tạm dừng trên Ops cloud vẫn chưa đổi gì ở máy thu cho tới khi Mạnh gỡ phanh.
- Quyền dùng và quyền hiện của nguồn trên cổng (BT11).
- Lịch launchd mới, đổi lịch, đổi khuôn bản thu.

## Notes

- Đảo một điều đã ký: `cong-tac-that` AC-5 (27/10) ghi «DB không kết nối được thì không thu». Sau vòng này DB chết vẫn thu, tối đa tới
  hạn của bản quyền. Căn cứ là điều kiện xong của hàng BT12.
- Gộp là bước phát chạy ngay ở nhịp phút kế tiếp trên máy thu: đọc DB, ghi một tệp, không ghi DB. Thứ tự
  bắt buộc: phía đường ống gộp trước; thấy tệp quyền tươi trên máy thu; phía khối thu gộp sau và build lại. Lùi cũng build lại.
- Phía khối thu đứng sau ZC37 lịch nguồn kho vào kho, vì tệp bọc S09, S10 chỉ vào kho ở hàng ấy.
- Chín ca của `cong-tac-that` đổi bàn thử là đổi phép đo của một hồ sơ đã ký; điều kiểm của từng ca không đổi.
