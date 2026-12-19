---
schema_version: 1
feature: Ops lọc danh sách Môi giới theo khu, dự án, hoạt động, loại liên hệ và thấy ai sẵn sàng gọi, xếp theo điểm tiềm năng
slug: danh-sach-moi-gioi
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-18
design_doc: docs/superpowers/specs/2026-12-05-danh-sach-moi-gioi-design.md
---

# Acceptance Contract: danh-sach-moi-gioi

## Context

Hàng NG3 (mốc MSB 15/12), sau NG1, cạnh NG2. `/ops/people` hôm nay là một bảng người xếp theo số tin, lọc được nguồn và chữ
tìm. Vòng này thêm hàng số với ô «Sẵn sàng gọi» tách hai mức số (xác minh, suy ra), bộ lọc khu, dự án, hoạt động, liên hệ,
«chỉ môi giới», ẩn người 0 tin, thứ tự theo điểm tiềm năng và sheet xem nhanh một người (`PersonBody` của NG2). Số đọc từ
`party_activity_stats` của NG1; lọc khu, dự án theo tin sống của người. Chỉ đọc, chỉ ở máy thu. Ô đổi trên màn thật: «Sẵn sàng
gọi · số xác minh» từ mốc gốc 5 (định nghĩa NG1, dữ liệu tới 28/11) lên số đo sau NG0; ô «Sẵn sàng gọi · số suy ra» từ không có
lên số đo.

## Criteria

### AC-1 — Hàng số «Sẵn sàng gọi» hai mức
Given bảng NG1 có người đủ bốn mức (môi giới số xác minh, môi giới số suy ra, môi giới chưa có số, người dưới 5 tin sống có số),
When vai Vận hành mở danh sách, có và không có lọc khu,
Then hàng số có năm ô, cả năm đếm trên môi giới (từ 5 tin sống, gồm tin trạng thái chưa rõ) của tập đang lọc (trừ lọc liên
hệ): môi giới, môi giới đang hoạt động, «Sẵn sàng gọi · số xác minh», «Sẵn sàng gọi · số suy ra», môi giới chưa có số; mỗi ô
bằng phép đếm độc lập trên NG1; người dưới 5 tin sống và người chưa có dòng NG1 không vào ô nào; năm ô đếm bằng SQL chạy ở máy
chủ (`people-loc.ts`), component hiện đúng số nhận được, không cộng hay chia lại.

### AC-2 — Lọc liên hệ, chỉ môi giới, ẩn người 0 tin
Given người cấy ở cả ba mức liên hệ, người 0 tin và người dưới 5 tin sống,
When đổi lọc liên hệ, bật «chỉ môi giới», bật và tắt «hiện cả người 0 tin»,
Then mỗi lọc cho đúng tập người theo NG1; mặc định không có người 0 tin (theo lời Mạnh chốt ở Hỏi-7); bật «hiện cả người 0
tin» thì có; người chưa có dòng NG1 không bị ẩn như người 0 tin; tham số lạ bỏ lọc ấy.

### AC-3 — Lọc khu
Given người có tin sống ở nhiều phường, người có tin nghỉ ở phường lọc, người không khu, và phường thuộc hai thị trường,
When lọc một phường, một thị trường, và mục «chưa biết khu»,
Then lọc phường cho người có ít nhất một tin sống ở phường ấy (theo lời Mạnh chốt ở Hỏi-1), không có người chỉ có tin nghỉ ở đó;
lọc thị trường cho người có tin sống ở một phường của thị trường; «chưa biết khu» cho người có tin sống mà không phường nào;
mục lọc ghi số người; trên DB máy thu câu lọc phường nhiều tin nhất xong trong 1.000 ms.

### AC-4 — Lọc dự án và hoạt động
Given người có tin sống ở hai dự án, người chỉ có tin nghỉ ở dự án, người có và không có tin mới 30 ngày,
When lọc một dự án và lọc «đang hoạt động»,
Then lọc dự án cho người có tin sống thuộc dự án ấy (theo lời Mạnh chốt ở Hỏi-2); «đang hoạt động» cho đúng người có
`n_offers_new_30d ≥ 1` (theo lời Mạnh chốt ở Hỏi-3).

### AC-5 — Thứ tự theo điểm tiềm năng
Given người có điểm tiềm năng khác nhau và tỉ lệ tin sống trong một phường khác nhau,
When mở danh sách không lọc khu, rồi lọc phường ấy,
Then không lọc khu: xếp theo điểm giảm dần; lọc phường, thị trường, dự án hay khu cùng dự án: xếp theo điểm × tỉ lệ tin sống
nằm trong phạm vi đã lọc, một tỉ lệ cho tổ hợp (theo lời Mạnh chốt ở Hỏi-6); «chưa biết khu»: theo điểm; điểm hiện kèm lời giải
thích dựng từ `potential_evidence`; thứ tự ổn định khi điểm bằng nhau; người chưa có dòng NG1 đứng cuối; khi lọc khu hay dự án,
cạnh tiêu đề bảng hiện nhãn «Xếp theo điểm theo khu» (thuật ngữ «Điểm theo khu» định nghĩa trong `CONTEXT.md`); công thức điểm ×
tỉ lệ viết đúng một chỗ trong SQL của `people-loc.ts`, chạy ở máy chủ; component giữ nguyên thứ tự nhận được, không xếp lại.

### AC-6 — Bảng người và sheet xem nhanh
Given người có tên, số xác minh, khu chính, dự án chính và dòng NG1,
When mở danh sách và bấm tên một người,
Then hàng có tên chính, số chính kèm nhãn «số xác minh» hay «số suy ra», nguồn, khu chính, dự án chính, tin sống, tin mới 30 ngày,
lần cuối thấy, điểm tiềm năng; thiếu giá trị ghi «chưa biết»; bấm tên mở sheet có `PersonBody` của đúng người, «Mở hồ sơ» trỏ
`/ops/people/<partyKey>`, `j`/`k` sang người kế, người trước; 100 người mỗi trang.

### AC-7 — Vai, chỗ chạy, chưa có số tổng hợp
Given năm vai người xem, cloud, DB thiếu bảng, DB chưa có bảng NG1, và nguồn S05 không có ai khớp lọc,
When mở danh sách,
Then vai Người xem không có lọc liên hệ, không có cột điểm, không có nhãn mức liên hệ ở hàng, thứ tự theo tin sống, `?q=` bị bỏ
như trước vòng, tên và số «Ẩn với vai Người xem», hàng số đếm trên toàn danh bạ không theo lọc; khách và user không thấy trang; cloud và DB thiếu `parties` hiện «Chỉ ở máy thu» với 0 truy vấn; DB chưa có NG1 hiện Alert
«Chưa có số tổng hợp» và danh sách như trước vòng này; S05 không ai khớp hiện lời theo Hỏi-4.

### AC-8 — Trạng thái từng vùng
Given hàng số ném lỗi khi đọc, `PersonBody` ném lỗi với một người, lọc không khớp, danh bạ rỗng,
When dựng trang và mở sheet người ấy,
Then vùng lỗi hiện «Thử lại» mà bảng vẫn có nội dung; sheet lỗi hiện «Thử lại» trong sheet, bảng còn nguyên; hàng số và bảng có khung chờ riêng; lọc không khớp thấy «Không có người khớp
bộ lọc» kèm «Xoá lọc»; danh bạ rỗng thấy lệnh dựng.

### AC-9 — Danh sách thật trên DB máy thu (cross-layer)
Given bản chép DB máy thu sau NG0 và NG1, lượt tổng hợp NG1 chạy sau lượt nạp cuối,
When mở danh sách không lọc, lọc phường nhiều môi giới nhất, và lọc «Sẵn sàng gọi · số xác minh»,
Then cả năm ô của hàng số, không lọc và lọc phường ấy, bằng phép đếm độc lập viết tay trên bảng gốc (không qua NG1, không dùng
lại mã phân mức của NG1 hay của trang), lệch 0; ô «Sẵn sàng gọi · số xác minh» in cạnh mốc gốc ghi ở Coverage; thứ tự 100 người
đầu của lọc phường ấy bằng thứ tự tính độc lập (điểm NG1 đọc từ `potential_score` × tỉ lệ tin sống đếm độc lập trên tin), lệch 0
vị trí; mặc định không người 0 tin nào trên trang 1; mọi người
trong toàn tập lọc phường có tin sống ở phường ấy; sheet mở được cho người đầu danh sách mức xác minh; số trên màn bằng số đếm
độc lập trên cùng DB lúc chụp; giao diện đọc được ở sáng, tối và 390 px không cuộn ngang.

## Coverage

Số đếm sau NG0 (NG0 vào main ở `b721caaeea4a6fd83b9a7c5a08cfa5ff8c30db0c`, 2026-12-06 00:53 giờ VN): đếm theo bảng NG1 trên DB lượt dựng từ bản chép DB máy thu lúc `2026-12-13T07:27:50Z`, NG1 chạy trên chính DB lượt ấy (`as_of` 2026-12-13); lệnh `probes/dem-phu-ca.mjs` ở sha `5a5fb83444c101f652910a37ce466258e315153a`, chạy trên M5 lúc `2026-12-18T05:05Z`. Mốc gốc của ô thước («Sẵn sàng gọi · số xác minh»), đếm theo đúng định nghĩa NG1 trước NG0: **5** (S03 5, S05 0, S06 0); mức số suy ra 5.022 (S03 284, S06 4.738). Lệnh cùng sha `5a5fb834`, chạy trên M5 với DB tạm khôi phục từ bản dump DB máy thu tạo 2026-12-05 03:23 UTC. Giới hạn: dữ liệu trong bản dump chỉ tới lượt nạp 28/11 15:44 giờ VN; không áp lại được trọn migration 001–151 lên bản dump, chỉ kiểm đủ chín bảng lệnh đếm cần và áp thêm 151. Số 2 của bảng 05/12 đếm bằng câu thay thế, không dùng làm mốc. Ngưỡng của ô cơ hội so với mốc 5 ở Cổng Giá trị. Bảng đầy đủ: `discovery/BANG-PHU-CA.md`. Ai đọc phía sau: Ops chọn người gọi; NG7 giao người phụ trách
trên đúng danh sách lọc này; NG6 trao danh sách tiềm năng qua API theo cùng định nghĩa «Sẵn sàng gọi».

| Trục | Giá trị (S03 · S05 · S06) | Phủ ở |
|---|---|---|
| Liên hệ × môi giới | môi giới số xác minh 5 · 0 · 6.397 · số suy ra 369 · 0 · 5 · chưa có số 58 · 0 · 652 | AC-1, AC-2, AC-9 |
| Liên hệ × người thường (gồm người 0 tin) | số xác minh 832 · 21 · 9.488 · số suy ra 523 · 16 · 8 · chưa có số 285 · 0 · 28.074 | AC-1, AC-2 |
| Người 0 tin | có dòng NG1 827 · 13 · 2 · không có dòng NG1 0 · 0 · 0 | AC-2, AC-9 |
| Hoạt động | môi giới có tin mới 30 ngày 416 / 432 · 0 / 0 · 5.997 / 7.054 | AC-4 |
| Khu chính của môi giới | phường 414 · — · 7.021 · mã cấp thị trường 2 · — · — · không khu 16 · — · 33 | AC-3 |
| Phường | phường có môi giới gọi được 12 · 0 · 206 · môi giới mỗi phường trung vị 3, lớn nhất 323 và 104 / 323 phường 0 môi giới (số 05/12, chưa đếm lại) | AC-3, AC-8 |
| Nhiều phường, chưa biết khu | 11.858 người có tin sống ở nhiều phường · 1.301 người có tin sống mà không phường nào (ba nguồn) | AC-3 (Hỏi-1) |
| Dự án | dự án có môi giới gọi được 6 · 0 · 279 | AC-4 |
| Cỡ lọc | phường nhiều tin nhất 9.815 tin sống, 1.214 người, 485 môi giới; thời gian câu lọc đo ở E14 | AC-3 |
| Số tổng hợp NG1 | có · vắng (máy thu hôm nay: vắng tới khi lượt NG1 chạy) | AC-7 |
| Vai người xem | khách · user · viewer · ops · admin | AC-7 |
| Chỗ chạy | máy thu · cloud · DB thiếu bảng | AC-7 |
| Khổ, sắc | 1280 sáng · 1280 tối · 390 sáng | AC-9 |

Ô bỏ: Zalo — NG4; lọc loại giao dịch, loại nhà, khoảng giá, số tin, hoạt động 7 / 14 ngày — ngoài câu giao NG3.

## Đường đo

- «Ô Sẵn sàng gọi đổi từ mốc gốc 5 lên số đo sau NG0, tách hai mức»: AC-1, AC-9 (E1, E9, E10).
- «Ẩn được người 0 tin»: AC-2, AC-9 (E2, E9).
- «Lọc khu, dự án, hoạt động, liên hệ»: AC-2, AC-3, AC-4 (E2, E3, E4, E14).
- «Xếp theo điểm tiềm năng»: AC-5 (E5).

## Out of scope

- Ô và lọc «có Zalo» (NG4); quy trình mời, cờ «không liên hệ», chọn hàng loạt, xuất danh sách (NG7, NG6); bản cloud (NG5).
- Lọc loại giao dịch, loại nhà, khoảng giá, số tin 20+ / 100+, hoạt động 7 / 14 ngày; sparkline nhịp tin theo tuần.
- Thêm cột hay bảng vào NG1; đổi số của NG1.

## Notes

- «Tin sống» = `retired_at IS NULL` (NG1 `n_offers_active` + `n_offers_unknown`), cùng nghĩa với NG2. «Chưa có số»
  (`contact_level = 'khong'`) khác cờ «không liên hệ» của NG7.
- Hỏi-1…Hỏi-7 trình ở Cổng Phạm vi (design doc mục «Hỏi»); thiết kế viết theo khuyến nghị. Hỏi-5 là định nghĩa ô thước của hàng:
  hợp đồng không tự đổi lời trước cổng.
- Không đổi nghĩa ca cũ: đường «chưa có số tổng hợp» giữ hành vi trước vòng; bộ `danh_ba_ops` chạy nguyên văn (E13).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-19:
  - AC-3: mục lọc dự án của bộ lọc đọc 1,1–1,8 giây (trần 1 giây); ô dự án tải riêng nên trang và bảng không chờ; chờ hàng tính sẵn dự án của tin (Mạnh «Ghi giới hạn» 18/12).
  - Ngoài-4: phép quét tên nguồn trên trang danh sách vẫn đạt khi vùng danh sách lỗi (thiếu đối chứng).
  - Ngoài-5: phép kiểm «chưa biết» đếm cả hàng, không kiểm riêng ô khu chính và dự án chính.
  - Ngoài-6: phép kiểm lời giải điểm chỉ kiểm nhãn kèm chữ số, không đối chiếu số thật.
  - Ngoài-7: phép quét tên nguồn trên HTML chỉ có vế âm, không đối chứng rằng trang có hàng.
- Sheet cần `PersonBody` của NG2 trong main trước S3 của vòng này.
- Tính lúc mở trang (GS phán 05/12, lối a): lọc khu, dự án, năm ô theo tập lọc và thứ tự điểm × tỉ lệ tính bằng SQL ở máy chủ
  trong `app/src/lib/ops/people-loc.ts`; số gốc đọc từ bảng NG1 tính sẵn ở pipeline, nên giữ luật 10 (React chỉ đọc). Ba điều
  kiện: mọi phép tính trong SQL ở máy chủ (AC-1, AC-5; E1, E5); công thức xếp một chỗ, nhãn «Điểm theo khu» trong `CONTEXT.md`,
  đối chiếu độc lập trên DB máy thu thật (AC-9; E9); E14 giữ trần 1.000 ms trên bản chép trọn DB máy thu.
- Known limits — GS phán 05/12: khi đo thật một câu của `people-loc.ts` vượt 500 ms trung vị (E14 in cờ), mở hàng tính sẵn bảng
  người × khu ở pipeline; không nâng trần 1.000 ms.
- Bảng NG1 chưa có trên máy thu lúc soạn; AC-9 chỉ đo được sau khi NG0, NG1 vào main và lượt tổng hợp chạy.
