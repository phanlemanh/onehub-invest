# DA7 noi-du-an-s06 — thiết kế S1

Hàng DA7 (T2, nhóm `l11-mat-bang-s06`, Cổng Đáng `decision: build` 09/11). Câu giao: người vận hành duyệt xong cặp nối cho các dự
án S06 có từ 10 tin trở lên; mỗi dự án nối vào một nút có xã/phường hoặc bị từ chối có lý do. Điều kiện bật: mọi mã có trạng thái;
0 cặp nối lệch tỉnh; mọi nút mới có ít nhất một `area_ids`.

## 1. Hiện trạng đo 18/12 (DB máy thu, SELECT chỉ đọc, `default_transaction_read_only`)

Câu giao viết 08/11 (282 mã). DA32 (`ma-du-an-s06-thanh-nut`, ký 14/11, áp khoảng 15/11) đã làm phần máy: thẻ luật S06 nối 344 mã
vào nút có sẵn hoặc nút ứng viên đúc từ mã. Từ đó số mã vượt ngưỡng tăng, và chưa ai chạy lượt thứ hai.

| Ô | Số | Ai đọc đầu ra này phía sau |
|---|---|---|
| Mã S06 có từ 10 tin căn hộ đang rao | **501 mã, 22.342 tin** (282 ngày 08/11, 344 ngày 14/11) | thẻ luật, lệnh soát |
| … đã `noi` | 341 mã (18.752 tin): 17 vào nút xác minh, 324 vào nút ứng viên đúc từ S06 | `s06_offer_project` → DS2 (căn), `offer_project` → CG10, `offer_registry_link` → cloud |
| … `chua_noi` do máy | 8 mã (1.129 tin): 6 `khong-ten`, 2 `khong-xa` | Ops `/ops/registry` ô «Mã nguồn chưa nối» |
| … chưa có dòng `project_links` | **152 mã (2.461 tin)** | không ai — đây là lỗ của câu giao |
| Cặp `noi` lệch tỉnh (`kiemLechTinh`) | 0 | — |
| Nút nhận mã S06 không có `area_ids` | 0 / 334 | — |
| Nút nhận mã S06 có `area_ids[1]` không phải cấp xã | 1 nút xác minh (cấp tỉnh, 2 mã); 0 nút đúc | — |
| Nút đúc từ S06 trùng tên với nút khác | 0 / 324 | DA62 |

Thẻ luật dựng lại hôm nay (lệnh `--the` của DA32, chỉ đọc, băm `0d20742d…`), chéo với trạng thái hiện có:

| Hiện có → thẻ hôm nay | Mã | Tin |
|---|---|---|
| `noi` → giữ nút xác minh | 17 | 2.220 |
| `noi` → giữ nút ứng viên | 324 | 16.532 |
| chưa có dòng → nối nút có sẵn | 1 | 11 |
| chưa có dòng → đúc nút ứng viên | 136 | 2.059 |
| chưa có dòng → từ chối `khong-ten` | 11 | 319 |
| chưa có dòng → từ chối `khong-xa` | 4 | 72 |
| `chua_noi khong-ten` → như cũ | 6 | 1.056 |
| `chua_noi khong-xa` → như cũ | 2 | 73 |
| **Tổng** | **501** | **22.342** |

Sau lượt thẻ thứ hai còn **23 mã (1.520 tin)** máy không nối được: 17 không tên dự án, 6 có tên mà tin chưa gắn xã. Một mã không tên
có 900 tin. Đo thử khả năng đề xuất (chỉ đọc): 10/17 mã không tên có nút cùng tỉnh mà tên hay bí danh (từ 8 ký tự) xuất hiện trong
chữ tin; 4/17 có nút ấy ở từ nửa số tin trở lên.

## 2. Hướng chọn

1. **Lượt thẻ luật thứ hai, không viết lệnh mới.** 478 mã máy xếp rõ đi lệnh `noi-du-an-s06.mjs --the/--ap` của DA32 (Mạnh xem mẫu,
   áp kèm băm). Mục 39: cặp cùng căn cứ duyệt loạt bằng thẻ luật.
2. **Tờ quyết cho 23 mã khó (Hỏi-1).** Lệnh mới `--to-quyet <tệp>` dựng tờ JSON + Markdown cho mọi mã ≥10 tin đang `chua_noi` do máy:
   tên, tỉnh, xã nhiều tin nhất, số tin, lý do máy, tối đa ba đề xuất (nút, số tin khớp), ô `quyet` để trống. Người điền một trong ba:
   `noi:<id nút>` · `duc:<tên dự án>` (đúc nút ứng viên tại xã nhiều tin nhất) · `tu-choi:<lý do>`. Mã không biết tỉnh (không có xã)
   bắt buộc ghi xã: `noi:<id nút>@<id xã>` hay `duc:<tên>@<id xã>`, để rào lệch tỉnh có cái mà so. `--to-quyet` in «băm tờ trống»;
   `--kiem-quyet <tệp>` chạy mọi rào trên tờ đã điền, không ghi, in «băm tờ đã điền». Lệnh `--ap-quyet <tệp> --bam <băm tờ đã điền>
   --nguoi <tên>` áp đúng tờ đã điền: một dòng `project_link_rules`
   (`can_cu = 'S06-nguoi-duyet'`, người, giờ, băm), mỗi mã một dòng `project_links` trỏ `rule_id` ấy. Tệp tờ nằm ở `state/` (không
   commit: có mã nguồn).
3. **Từ chối của người không cần migration (Hỏi-2).** `status = 'chua_noi'`, `ly_do = 'nguoi:<lý do>'`, `rule_id` → dòng luật của tờ.
4. **Rào phía máy.** Lệnh áp từ chối cả tờ (0 dòng ghi) khi một dòng: nối nút khác tỉnh với tin của mã; nút không phải `project`;
   nút không có `area_ids[1]` cấp xã; nút không tồn tại; `tu-choi` thiếu lý do; quyết sai khuôn; băm lệch; mã không biết tỉnh mà
   quyết không ghi xã; tờ cũ (mã trên tờ nay không còn `chua_noi` do máy, hoặc thiếu mã mới vào hàng). Áp lại cùng tờ đã áp: thoát 0,
   «đã áp, không đổi».
5. **Thẻ luật giữ quyết người.** `phanLop` nhận thêm dòng hiện có: mã có dòng trỏ luật `S06-nguoi-duyet` chưa đảo thì kết cục
   «giữ quyết người» — áp thẻ không đụng dòng ấy, bí danh ấy. Đảo tờ bằng `--dao <rule_id>` có sẵn: mã `noi` về `chua_noi/dao-luat`,
   mã người từ chối về lý do máy ở lượt thẻ kế.
6. **Lệnh soát chỉ đọc** `pipeline/scripts/soat-noi-s06.mjs`: in số mã ≥10 tin, số có trạng thái, `noi` theo hạng nút, `chua_noi`
   theo lý do máy / người, mã chưa người quyết; thoát 1 khi có mã thiếu trạng thái, cặp lệch tỉnh, cặp không kiểm được tỉnh, hay nút
   đúc (từ thẻ hoặc tờ) không có xã cấp phường. Nút xác minh cấp tỉnh chỉ in cảnh báo kèm số mã (Hỏi-4). Cờ `--doi-nguoi-quyet` thêm
   điều kiện «0 mã chưa người quyết» — dùng ở bước kiểm sau của `ap.md`.
7. **Phạm vi là mọi mã ≥10 tin hôm nay (Hỏi-3).** Ô cơ hội ghi 282 mã (đếm 08/11); hôm nay 501. Ngưỡng đọc thành N/N, N đếm lúc áp.
   136 nút đúc mới lên cloud và cổng Invest theo đường danh bạ có sẵn khi áp — việc khó đảo, nên là câu hỏi cho người.

## 3. Ranh giới

- **DA32**: dùng lại lệnh và lib; chỉ thêm nhánh «giữ quyết người» vào `phanLop`/`dungTheLuat`, và lệnh con mới. Không đổi khuôn băm
  của thẻ cũ cho mã không có quyết người (thẻ dựng trên DB không có tờ ra cùng băm như trước).
- **DA60** (`the-noi-du-an-tung-cap`, chưa mở): giữ màn `/ops/review`, migration 133 và trạng thái `tu_choi`. DA7 không chạm `app/`,
  `db/migrations/`.
- **DA62**: trùng tên lồng / hậu tố giữa nút đúc — ngoài phạm vi.
- **DS2**: đọc `s06_offer_project`; mã nối thêm tự chảy vào căn khi công tắc DS2 bật. DA7 không sửa view.
- `pipeline/sync-cloud.mjs`: không đổi; `project_links`, `registry_aliases` không lên cloud (migration 100).
- Vùng hàng trong lộ trình trỏ `pipeline/noi-du-an-s08.mjs` là lỗi thời; vùng thật: `pipeline/noi-du-an-s06.mjs`,
  `pipeline/lib/noi-du-an-s06-*.mjs`, `pipeline/scripts/soat-noi-s06.mjs`, `pipeline/tests/noi-du-an-s06-*`.

## 4. Bảng phủ ca

| Chiều | Giá trị (số đếm 18/12) | AC | Ghi chú |
|---|---|---|---|
| Ngả máy | nối có sẵn 18 · đúc 460 · `khong-ten` 17 · `khong-xa` 6 · `lech-tinh` 0 · `nhieu-ung-vien` 0 · `dao-luat` 0 | AC-1, AC-2, AC-7 | `lech-tinh`, `nhieu-ung-vien`, `dao-luat` 0 hôm nay — giữ ca cấy |
| Đề xuất | có nút cùng tỉnh khớp chữ tin 10 · ≥ nửa tin 4 · không 7 · khác tỉnh (phải bỏ) · bí danh 7 ký tự (bỏ) · đúng 8 (giữ) · năm nút → ba | AC-1 | |
| Quyết người | `noi` · `noi@xã` · `duc` · `duc@xã` · `tu-choi` · để trống | AC-3, AC-7 | để trống: mã giữ lý do máy, lệnh soát đếm |
| Rào | lệch tỉnh · nút không `project` · nút không xã cấp phường · nút không tồn tại · `tu-choi` rỗng · khuôn sai · băm lệch · mã không tỉnh thiếu xã · tờ cũ | AC-4 | |
| Vòng đời | thẻ luật sau tờ · đảo tờ · mã mới vượt ngưỡng sau tờ | AC-5 | mã mới: lượt thẻ kế, không tự áp (descope) |
| Bất biến | thiếu trạng thái · lệch tỉnh · không kiểm được tỉnh · nút đúc thiếu xã · nút xác minh cấp tỉnh (1 nút, 2 mã, 527 tin, chỉ báo) · chưa người quyết (chặn khi `--doi-nguoi-quyet`) | AC-6 | |
| Nơi chạy | DB thử · bản chép DB máy thu · DB máy thu sau gộp | AC-1–6, AC-7, AC-9 | |
| Ranh giới | chỉ ghi `project_links`, `project_link_rules`, `registry_aliases`, `asset_nodes` | AC-8 | |

Ô bỏ: mã dưới 10 tin (1.007 mã, 3.021 tin) — ngoài phạm vi, vì DA18; tin S03 — ngoài phạm vi, vì DA18.
