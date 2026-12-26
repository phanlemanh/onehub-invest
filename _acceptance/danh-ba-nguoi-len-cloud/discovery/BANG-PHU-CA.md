# NG5 danh-ba-nguoi-len-cloud — bảng phủ ca (discovery, trước Cổng Đáng)

Soạn trước theo phán GS 05/12. Chưa có hợp đồng: bảng này là đầu vào cho S1 khi anh Mạnh gõ «NG5: build». Hàng T3: DDL cloud và
lượt đẩy đầu cần lời riêng của anh Mạnh khi tới bước (ROADMAP §3 mục 66 câu 3).

- Nguồn số: DB máy thu `oneinvest` :5433, đếm ngày 05/12 (giờ VN) sau mốc `2026-12-04T21:13:08Z` (`date -u`).
- Chỉ đọc: mỗi lượt chạy trong `BEGIN READ ONLY`, `statement_timeout` 20 giây; câu lâu nhất 2,2 giây (dò tên nguồn thật trong
  `evidence`).
- Dò tên nguồn thật bằng cách so với `source_registry.real_name` (17 dòng) ngay trong DB. Chỉ in số đếm, không in tên.

## Bảng phủ ca — bảng × số dòng × cột

| Bảng | Số dòng | Cột | Xử lý khi lên cloud | Ai đọc phía sau |
|---|---|---|---|---|
| `parties` | 55.605 (active: S03 1.853, S05 37, S06 53.709; merged: 6) | `party_key`, `status`, `merged_into`, `source` (mã S0x), `created_at` | lên nguyên | NG2, NG3 bản cloud |
| `registry_aliases` (chỉ `object_key` `pty_…`) | 97.580 | `ten` 41.765 | lên; **1 giá trị chứa tên nguồn thật → NULL** | thẻ đầu NG2 |
| | | `tai_khoan_nguon` 41.106 | lên: ID tài khoản người bán là tầng C (lời 23/10) | NG2 |
| | | `sdt` 14.497 (E.164) | lên; vai ops trở lên mới thấy (lời 02/11) | NG2, NG3 «Sẵn sàng gọi» |
| | | `sdt_bam` 212, đã nghỉ hết | đề xuất bỏ hẳn: đời trước, không ai đọc | — |
| | | `source` | mã S0x, lên | — |
| `registry_aliases` của đối tượng khác (`bld_`, `stk_`, `unt_`, `node`) | 119.450 | `ma_nguon`, `ten` | ngoài phạm vi: danh bạ dự án, không phải Người | DA… |
| `party_roles` | 181.072 | `subject_key` (`S0x:<mã tin>`), `evidence` (`field`, `offer_id`, `post_ids`), `method`, `evidence_tier` | lên; 0 dòng chứa tên nguồn thật | danh sách tin NG2 |
| | | `post_ids` có ở 12.360 dòng (S03) | câu hỏi: mã bài gốc có lên không (xem Hỏi-2) | bằng chứng NG2 |
| `party_contacts` | 757 (731 sống), toàn `sdt` · `observed` · `parser` | `value`, `evidence` (`n_bai`, `n_bai_ngan`, `post_ids`, `offer_ids`) | lên; 0 dòng chứa tên nguồn thật | NG2 |
| `party_activity_stats`, `party_activity_weeks` (NG1) | chưa có trên máy thu | như hợp đồng NG1 | lên nguyên sau NG1 | hàng số NG2, NG3 |

## Thứ KHÔNG bao giờ lên cloud

| Thứ | Có trên máy thu hôm nay? | Cách giữ | Đối chứng đỏ cho bộ soát |
|---|---|---|---|
| Ngày sinh, giới tính người bán (lời 18/11) | không: 0 cột khớp `birth|dob|gender|ngay_sinh|gioi_tinh` trong `public` | không chép cột; bộ soát đỏ khi cấy | cấy một dòng có trường đó → đỏ |
| Mã tài khoản Zalo, hồ sơ Zalo (NG4, EN3 chưa chạy) | không: 0 cột `zalo` ở bảng Người | ngoài phạm vi NG5; đợi NG4 | cấy → đỏ |
| Hồ sơ người dùng app (`users`, `user_profile`, `user_events`) | có | không chép bảng nào | cấy tên bảng vào danh sách đẩy → đỏ |
| Tên nguồn thật (`real_name`, tên miền) | 1 giá trị `ten` chứa | về NULL trước khi rời máy | cấy tên nguồn vào một `ten` → đỏ |
| Định danh tài khoản thu, phiên, khoá | không ở bảng Người | — | — |

## Điều bảng này cho thấy, viết cho S1

- Lượt đẩy đầu khoảng 335 nghìn dòng: `parties` 55,6 nghìn, bí danh Người 97,6 nghìn, `party_roles` 181 nghìn, `party_contacts` 757,
  chưa tính hai bảng NG1. Sau NG0, `parties` có thêm dòng `merged` (khoảng 13,7 nghìn), nên S1 phải đếm lại sau khi NG0 vào main.
- Rò tên nguồn thật hôm nay chỉ có 1 giá trị ở `ten`. Bộ che phải chạy ở đường đẩy, không chỉ ở màn.
- Ngày sinh, giới tính chưa tồn tại trên máy thu. Vì vậy phép thử đỏ phải tự cấy dữ liệu, không trông vào dữ liệu thật.

## Câu hỏi đề xuất cho Cổng Phạm vi NG5

- Hỏi-1, `sdt_bam` (212 dòng, đã nghỉ hết): bỏ hẳn khỏi đường đẩy, hay lên cho đủ lịch sử.
  - Khuyến nghị: bỏ, vì không màn nào đọc.
- Hỏi-2, `post_ids` trong `evidence` của `party_roles`, `party_contacts`: lên nguyên, hay thay bằng số đếm.
  - Nội dung bài gốc đã lên cloud cho vai ops (lời 26/10), nên mã bài có lẽ không phải tầng A.
  - Em không tự chốt.
- Hỏi-3, lượt đẩy đầu: đẩy trọn một lần rồi đẩy phần đổi mỗi đêm, hay mỗi đêm đẩy lại trọn.
  - Khuyến nghị: phần đổi, vì `party_roles` 181 nghìn dòng và còn tăng.
- Hỏi-4, DDL cloud và lượt đẩy đầu: cần lời riêng của anh Mạnh. Ghi rõ đây là điểm dừng trong hợp đồng, không phải câu hỏi phạm vi.
- Hỏi-5, NG5 chờ NG0 hay không: nếu đẩy trước NG0, cloud sẽ phải nhận chuỗi gộp sau đó.
  - Khuyến nghị: chờ NG0 và NG1, rồi đẩy một lần.

## Chưa đếm, để S1

- Số dòng hai bảng NG1 và số dòng sau NG0.
- Cỡ đĩa trên Supabase cho lượt đẩy đầu.

## Đếm lại 19/12 (sau NG0, NG1, NG2, NG3, DN8 vào main)

- Nguồn: DB máy thu `oneinvest` :5433 qua `docker exec one-invest-db`, mốc `2026-12-19T13:12:13Z` (`date -u`), một giao dịch
  `BEGIN READ ONLY`, `statement_timeout` 15 giây, chỉ `count(*)`. Không dò `evidence` lần này (câu nặng hơn, để lượt khô E7).

| Bảng | 05/12 | 19/12 | Ghi chú |
|---|---|---|---|
| `parties` | 55.605 (merged 6) | 68.533: S03 active 2.276 · merged 6; S05 active 37; S06 active 48.161 · merged 18.053 | NG0 gộp người S06 |
| bí danh Người `ten` | 41.765 | 50.357 | 1 giá trị chứa tên nguồn thật (không đổi) → NULL |
| bí danh Người `tai_khoan_nguon` | 41.106 | 49.531 (S03 1.356 lọc ra theo Hỏi-6; khác 48.175) | |
| bí danh Người `sdt` | 14.497 | 19.000 | |
| bí danh Người `sdt_bam` | 212 nghỉ | 212 nghỉ | Hỏi-1 |
| `party_roles` | 181.072 | 233.359 | |
| `party_contacts` | 757 (`sdt`) | 991 (`sdt`, 940 sống) | |
| `party_activity_stats` (NG1) | chưa có | 50.474, `as_of` 2026-12-19 | |
| `party_activity_weeks` (NG1) | chưa có | 89.415 | |
| cột khớp mẫu cấm trong `public` | 0 | 0 | |

Cỡ máy thu kể cả chỉ mục (không phải cỡ cloud; cloud đo ở E7): `registry_aliases` cả bảng 159 MB, `party_roles` 89 MB,
`party_activity_stats` 54 MB, `party_activity_weeks` 31 MB, `parties` 11 MB. Lượt đẩy đầu khoảng 512 nghìn dòng.

### Lệch mới so với thiết kế 05/12: câu đọc NG2, NG3 trên main

Thiết kế 05/12 giả định bản cloud chỉ cần đổi `registry_aliases` → `party_aliases` trong `people.ts`. Trên main 19/12 câu đọc đã tách
ba tệp và chạm thêm quan hệ cloud không có:

| Quan hệ | Đọc ở | Trên cloud | Hướng (Hỏi-7) | Ai đọc phía sau |
|---|---|---|---|---|
| `registry_aliases` (pty) | `people.ts`, `people-ho-so.ts`, `people-loc.ts` | bị leak gate giữ 0 dòng | `party_aliases` | danh sách, hồ sơ, bộ lọc tên/SĐT |
| `sale_offer_records` | `people-ho-so.ts` (tin, vùng, lịch sử), `people-loc.ts` (lọc khu, liên hệ) | không có; cloud có bảng `sale_offers` (bỏ tin đọc từ ảnh) | đọc `sale_offers` | hàng số, bảng tin, bộ lọc khu |
| `offer_project` | `people-ho-so.ts` (dự án), `people-loc.ts` (lọc dự án, mục dự án) | bị leak gate giữ 0 dòng (VT1 AC-6) | `offer_registry_link.project_node_id` (đã lên, đã phân xử) | vùng dự án, bộ lọc dự án |
| `registry_events` | `people-ho-so.ts` (lịch sử gộp, bằng chứng) | không có, ngoài phạm vi | vùng hiện «Chỉ ở máy thu» | lịch sử gộp |
| `areas`, `asset_nodes`, `ref_lookup` | cả ba | đã có | giữ | — |

Giới hạn biết trước: `sale_offers` trên cloud bỏ tin S03 đọc từ ảnh (`s03_image_offer_ids`), còn `party_activity_stats` đếm cả tin ấy,
nên trên cloud hàng số có thể lớn hơn số dòng bảng tin của cùng người. AC-8 so số người, không so số tin, nên không đỏ vì lệch này.
