---
schema_version: 1
feature: "Người vận hành mở một tin S03 trên Ops thấy tin gồm những bản chữ nào (chữ đã che SĐT, số lần đăng, nhóm, từ ngày tới ngày) và khoá gom, và mở bảng Gom tin S03 trên /ops/quality thấy bài/tin, bản chữ/tin theo ngày, nhóm, người"
slug: ngan-bai-da-gop
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui, db]
status: implemented
design_doc: docs/superpowers/specs/2026-12-01-ngan-bai-da-gop-design.md
approved_by: Mạnh
approved_at: 2026-12-01
---

# Acceptance Contract: ngan-bai-da-gop

## Context

Hàng GT7 (đợt dinh-vi-gom-tin-s03-1011, mốc MS4), GS giao P4 01/12. Số đo 01/12 trên DB máy thu: 7.960 tin S03 gộp hơn một bài (136.638
bài, 39.864 bản chữ), 3.934 tin mang hơn một bản chữ, tin lớn nhất 2.044 bài; ngăn tin hiện chỉ một bài, chưa che SĐT. Thẻ này gom Cổng
Đáng và Cổng Phạm vi (GS phán P4-234). Nội dung bài chỉ ở `/ops/**`, vai Vận hành (luật 6).

## Criteria

- AC-1 (ngăn liệt bản chữ): Given lược đồ cấy một tin S03 có 9 bài thuộc ba bản chữ (5, 3, 1 lần; chữ khác nhau chỉ ở khoảng trắng, hoa
  thường hay dạng dựng sẵn/tổ hợp NFC/NFD thì cùng bản), When đọc ngăn của tin, Then đúng ba dòng xếp 5, 3, 1; mỗi dòng đúng số nhóm, tên nhóm (tối đa ba), ngày đầu và ngày
  cuối; dòng đầu «9 bài · 3 bản chữ · <K> nhóm». Ma trận viết trước, mỗi ô một assert.
- AC-2 (dữ liệu thật, tin lớn): Given bản chép DB máy thu, When đọc ngăn của tin S03 nhiều bài nhất và của 30 tin S03 ngẫu nhiên có hơn một
  bài, Then số bài, số bản chữ, số nhóm và số lần đăng của từng bản chữ bằng đếm độc lập trên `stg_zalo_posts` (quan hệ, không hằng); tin có
  hơn 20 bản chữ hiện đúng 20 dòng và «còn N» với N = tổng − 20; và 1.000 bài S03 thật nhóm bằng `normText` của bộ đọc
  (`pipeline/transform-zalo.mjs`, nạp thẳng) cho cùng số nhóm và cùng cách chia như câu SQL của ngăn.
- AC-3 (che SĐT): Given ma trận viết trước các cách viết SĐT (0912345678, 0912.345.678, 0912 345 678, 0912 34 56 78, 091-234-5678,
  +84912345678, 84 912 345 678) và các số không phải SĐT (giá «2,7 tỷ», giá «2.700.000.000», diện tích «120m2», năm «2026», mã căn
  «S1.1203», mã toà «CT2»), When `cheSdt`, Then mọi SĐT thành «•••»,
  mọi số không phải SĐT giữ nguyên; và trên bản chép DB máy thu, chữ trả về của ngăn cho 50 tin ngẫu nhiên không còn dãy nào khớp bộ dò
  ĐỘC LẬP với `cheSdt` (bỏ chấm, cách, gạch rồi tìm dãy 9–11 chữ số mở đầu 0 hay 84);
  bài gốc hiện có của ngăn cũng đã che.
- AC-4 (quyền và nơi chạy): Given cùng một tin, When đọc ngăn ba lần — vai Vận hành ở máy thu, vai Người xem, chế độ cloud — Then vai Vận
  hành nhận ít nhất một bản chữ khác rỗng và bộ bắt câu ghi ít nhất một câu chạm `stg_zalo_posts` (đối chứng dương); vai Người xem không nhận
  chữ bài nào (chỉ số đếm) và màn hiện đúng câu «Chữ bài chỉ hiện cho vai Vận hành.»; chế độ cloud: bộ bắt câu ghi 0 câu chạm
  `stg_zalo_posts` và màn hiện đúng câu «Bài đã gộp chỉ có ở máy thu.»
- AC-5 (khoá gom): Given tin cấy có loại, phường, giá, diện tích, số phòng ngủ, When đọc ngăn, Then dòng khoá gom hiện đủ năm phần đúng giá
  trị của tin, kèm chữ «theo khoá hiện tại»; tin thiếu phường hay diện tích hiện «?» ở phần thiếu.
- AC-6 (bảng tính sẵn): Given lược đồ tạm cấy bài và tin S03 qua ba ngày, hai nhóm, hai người, When chạy `600_data_flow.sql`, Then khối
  `gomTin` của `facts` bằng đếm độc lập theo ngày (bài, tin, bài/tin, bản chữ/tin), theo nhóm và theo người; khối không mang chữ bài hay SĐT; khoá «người» là tên hiển thị người
  đăng (`sender_name`, tầng C), không phải mã tài khoản (`sender_id`); tên nhóm hay tên người mang tên nguồn thật (đối chiếu `source_registry`
  của DB) về NULL trong khối; chiều đỏ: bản chép 600 đếm bài thay vì bản chữ thì ca đỏ gọi «bản chữ/tin»; cấy tên nhóm chứa tên nguồn thật
  mà bỏ bước che thì ca đỏ gọi «tên nguồn».
- AC-7 (trang chất lượng đọc khối): Given `facts` có khối `gomTin`, When tải `/ops/quality`, Then ba bảng hiện đúng số của khối; khối vắng →
  «Chưa tính — chờ lượt làm tươi dòng chảy», không lỗi trang.
- AC-8 (nhìn thấy): Given bản đang chạy với tài khoản ops thử, When mở ngăn một tin S03 nhiều bản chữ và `/ops/quality`, Then thấy
  mục «Bài đã gộp» với bảng bản chữ đã che SĐT và bảng «Gom tin S03», sáng/tối và khổ hẹp không vỡ.

## Câu hỏi

- Hỏi-1 (sổ d-20261201T130414Z-5): khuyến nghị GT7 KHÔNG làm nhãn «rổ» (để GT8) và «nghi khác căn» (để GT5). Lối khác: làm trong GT7 bằng
  bước tính sẵn trong pipeline. Chọn lối khác thì TRƯỚC S2 thêm AC-9 (bài rổ cấy mang nhãn «rổ» trên ngăn) và AC-10 (tin cấy hai bản chữ
  khác phân khu mang nhãn «nghi khác căn»), vùng nới sang `pipeline/`, và dòng «nghi khác căn» ở Đường đo chuyển từ «Hỏi-1» sang AC-10.

## Coverage

Trục: mặt (ngăn tin · bảng Gom tin) × dữ liệu (cấy · thật) × vai (ops · viewer) × nơi (máy thu · cloud) × trạng thái (đủ · một bài · lớn · vắng · lỗi).
- Ngăn: cấy → AC-1, AC-5; thật, tin lớn → AC-2; che SĐT → AC-3; vai, cloud → AC-4; nhìn → AC-8.
- Bảng: tính sẵn → AC-6; trang đọc, khối vắng → AC-7; nhìn → AC-8.
- Bỏ quét hình thái đầy đủ: xem sổ quyết định (dòng «bỏ coverage-scan»).

## Đường đo

Ngưỡng của câu giao (`bat_khi`): «tin 514 bài hiện một bản chữ đăng lại 514 lần» → AC-2 (tin nhiều bài nhất, số đo độc lập); «số trên bảng
khớp đếm độc lập trên DB» → AC-6; «không SĐT nào hiện trong chữ» → AC-3; «vai Người xem không mở được» → AC-4; «tin cấy hai bản chữ khác phân
khu mang nhãn nghi khác căn» → Hỏi-1 (khuyến nghị dời sang GT5).

## Out of scope

- Nhãn «rổ» (GT8) và «nghi khác căn» (GT5) — tuỳ Hỏi-1 (khuyến nghị ngoài phạm vi).
- Đổi khoá gom (GT5).
- Chữ bài lên cloud hay Invest.

## Notes

- Sau GT5, dòng khoá gom đổi theo khoá mới (ghi chú hàng).
