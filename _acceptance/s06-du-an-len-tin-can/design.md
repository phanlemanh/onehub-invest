# DS2 s06-du-an-len-tin-can — thiết kế S1

Hàng DS2 (T3, mốc MS5b 14/12, Cổng Đáng `decision: build`). Câu giao: dự án của tin S06 đi tới tin và căn. Điều kiện bật trong
lộ trình: dự án có mặt ở tin và căn; các trường khác không giảm quá 1 điểm %; tin căn hộ S06 đang sống có dự án ≥ 30%.

## 1. Hiện trạng đo 05/12 (DB máy thu, SELECT chỉ đọc, `default_transaction_read_only`, trần 20 giây)

Câu giao viết 03/11, trước khi DA32 (bí danh mã S06 → nút), DV7 (view `offer_project`) và VT1 (`offer_registry_link` lên cloud)
gộp. Ba hàng đó đã làm phần «tin» của câu giao. Phần còn trống là «căn».

| Ô | Số | Ai đọc phía sau |
|---|---|---|
| Tin S06 căn hộ đang sống (`sale_offers`) | 47.043 | 600 data_flow, CG10, /ops/deals |
| … mang mã dự án nguồn (`payload.projectid`) | 21.243 (45,2%), 1.423 mã | DA32, DA7 |
| … mã có từ 10 tin sống | 449 mã, 18.321 tin (mốc 282 mã của 03/11 đã lớn thêm) | DA7 |
| Mã ≥ 10 tin trong `project_links`: `noi` · `chua_noi` · chưa có dòng | 341 (16.004 tin) · 8 (959) · 100 (1.358) | DA32 chạy lại, DA7 |
| Tin S06 căn hộ có dự án qua `offer_project` (`mot_du_an`) | **16.004 = 34,0%** (đã qua ngưỡng 30%) | CG10, `offer_registry_link` → cloud |
| Tin S03 có dự án qua `offer_project` | 10.286 | ngoài phạm vi (DV6) |
| Phát biểu `project_node_id` trên tin S06 (`field_assertions`) | 0 | — |
| `properties` (căn) | 142.454 | sync-cloud (`properties` trong FILL) |
| … có `project_node` | **0** — cột có từ 027, chưa bộ nào ghi | không ai đọc trong app, data-api |
| Căn có tin S06 căn hộ sống | 35.015 | — |
| … có ít nhất một tin mang dự án (`mot_du_an`) | 10.497 (30,0%) | — |
| … tin sống chỉ từ hai dự án trở lên | 77 | bảng xung đột |
| Nút dự án có cha (`asset_nodes.parent_id`) | 0/660 | luật L2 |

`pipeline/sync-cloud.mjs` đã có `properties` trong FILL và `project_node` trong `CLOUD_ALLOW.properties`: giá trị ghi vào căn sẽ đi
lên cloud ở lượt đồng bộ thường, không cần sửa sync-cloud, không DDL. Cột trên cloud phải kiểm chỉ-đọc trước khi áp (AC-7).

## 2. Ranh giới

- **DA32** (`ma-du-an-s06-thanh-nut`, signed-off) và **DV7** (`du-an-cua-tin-len-dinh-vi`, signed-off): DS2 chỉ ĐỌC view
  `s06_offer_project` và `offer_project`, không sửa.
- **DA7** (`noi-du-an-s06`, P3, chưa có hợp đồng; DA3 vòng 5 chờ Mạnh): nối 100 + 8 mã còn lại. DS2 không chờ DA7 để đạt ngưỡng (34,0%
  đã qua); mỗi mã DA7 nối thêm tự chảy vào căn ở lượt resolve kế, không cần DS2 làm gì thêm.
- **HT10** (P2, chưa gộp, sở hữu `pipeline/sync-cloud.mjs`): DS2 KHÔNG sửa `sync-cloud.mjs`. Nếu S3 thấy phải sửa, DS2 dừng và chờ
  HT10 vào main.
- **DN4** (`danh-ba-len-cloud`, P4): DN4 chở cấu trúc danh bạ; DS2 chỉ chở cột `project_node` của căn đã có sẵn trong FILL. Không
  chồng tệp.
- **CG10** đọc dự án của tin từ `offer_project`, không đọc căn: DS2 không đổi hạng giá.
- Migration: dự kiến KHÔNG cần (cột có sẵn). Nếu S3 cần chỉ mục, xin số GS (số kế 164, DN4 `v_toa_l4` lấy trước).

## 3. Cách làm

1. `pipeline/lib/du-an-can.mjs` — `dienDuAnCan(q)` chạy cuối Stage A của `resolve-properties.mjs`, ngay sau `dienDuongCan`. Một câu
   SQL theo tập, chỉ chạy khi công tắc bật (mục 4):
   - **Tin sống** = dòng của view `sale_offers` (`retired_at IS NULL`, `superseded_by IS NULL`) có `offer_status = 'active'`. Đo
     05/12: 167.934/167.934 liên kết căn–tin là `active`.
   - **Nút của tin** đọc từ `s06_offer_project.node_id` (nút mà bí danh trỏ tới), rồi đi `parent_id` lên tới **nút `project` gần
     nhất** (luật L2 mục 71: tin so giá theo dự án con). Bí danh trỏ phân khu → ghi dự án chứa phân khu. Không đọc
     `offer_project` (view đó quy về gốc). Hôm nay 0/660 nút dự án có cha (85/745 nút toàn bảng có cha: 82 phân khu, 3 toà), nên
     số ra như `offer_project`; AC-1 ghim ca có cha.
   - Căn nhận dự án khi các tin sống của nó chỉ đúng một nút dự án. Hai dự án con cùng gốc là hai nút, tức xung đột.
   - Luật ô:
     | Tin sống của căn ra | Ô trống | Ô do bộ này ghi | Ô do nguồn khác |
     |---|---|---|---|
     | đúng một nút | điền | đổi nếu khác | giữ |
     | từ hai nút (xung đột) | để trống, đếm | **rút về trống**, đếm | giữ |
     | 0 nút mà còn tin sống (bí danh rút, thẻ luật đảo) | để trống | **rút về trống** | giữ |
     | không còn tin sống | để trống | giữ (Hỏi-3) | giữ |
   - Mỗi ô đổi một mục `enrichment_log` `{src:'resolve-properties', field:'project_node', value, prev, at}`; lượt hai 0 mục.
2. `resolve-properties --hoan-tac-du-an`: lùi **mọi** mục của bộ này theo thứ tự ngược, mỗi bước chỉ khi giá trị hiện tại bằng
   `value` của mục đang lùi; dừng ở căn có giá trị bị sửa tay. Nhiều đêm đổi ô vẫn lùi về trống.
3. Không thêm phát biểu và không thêm cột ở tin (Hỏi-1): dự án của tin đã có một nguồn sự thật (`offer_project`), đã lên cloud qua
   `offer_registry_link`; chép thêm một bản vào `field_assertions` là hai trạng thái phải giữ khớp.
4. **Công tắc và thứ tự áp.** Bước ghi chỉ chạy khi dòng `ops_audit` `danh-ba:du-an-can` mới nhất có `detail.bat = true` (cùng nếp
   công tắc `danh-ba:gop-sdt` của HD13), mặc định TẮT; tắt thì in «Stage A: dự án căn — công tắc tắt». Gộp `main` vì thế không ghi gì
   lên căn và không có gì mới lên cloud. Thứ tự áp sau gộp, theo `ap.md` đủ năm phần (lệnh áp, số chạy thử từ AC-5, sao lưu
   `properties` trước, cách lùi, lệnh kiểm sau):
   1. đọc chỉ-đọc cột `project_node` trên cloud;
   2. `pg_dump -t properties` trên máy thu;
   3. bật công tắc bằng lệnh `resolve-properties --cong-tac-du-an bat --ly-do «…»` (lời riêng của Mạnh, Hỏi-2);
   4. lượt resolve đêm điền, lượt đồng bộ thường chở lên cloud;
   5. đếm hai phía.
   Lùi: tắt công tắc, `--hoan-tac-du-an`, một lượt đồng bộ.

## 4. Bảng phủ ca

| Chiều | Giá trị (số đo 05/12) | AC |
|---|---|---|
| Số dự án từ tin sống của căn | 0 · 1 (10.497 trừ xung đột) · ≥ 2 (77) | AC-1 |
| Trạng thái ô căn | trống (142.454) · do bộ này điền · do nguồn khác (0 hôm nay) · sửa tay sau điền | AC-1, AC-2 |
| Đổi sau khi điền | bí danh rút (0/341 hôm nay) · thẻ luật đảo (0/6) · thành xung đột | AC-1 (l, m) |
| Tin của căn | sống · rời kho · đổi bí danh (thẻ luật đảo) | AC-1 |
| Tầng nút | dự án gốc (660) · dự án con (0 hôm nay) · hai con cùng gốc · bí danh trỏ phân khu | AC-1 (i, n, o) |
| Hạng nút | `mot_loi_khai` (9.216/10.497 căn; 324/334 nút tin S06 trỏ tới) · `xac_minh` | AC-5 in theo hạng |
| Công tắc | tắt (mặc định) · bật · tắt lại | AC-8 |
| Nguồn tin | S06 căn hộ (47.043) · S03 (10.286 có dự án, 0 căn) · S06 loại khác | AC-1, AC-5 |
| Nơi chạy | DB thử tổng hợp · bản chép DB máy thu (M5) · cloud sau áp | AC-1, AC-5, AC-7 |
| Người đọc | sync-cloud payload · app/data-api (0 chỗ đọc hôm nay) | AC-6 |

Ô bỏ: tin S03/S05 lên căn — ngoài phạm vi, vì 0 căn có tin S03 (gắn căn S03 đi đường GC); phân khu, toà của căn — DN4 và GC.

## 5. Câu hỏi cho Mạnh

- **Hỏi-1** — Tin S06 không thêm phát biểu hay cột dự án; dự án của tin giữ ở view `offer_project` (đã 34,0%, đã lên cloud). Khuyến
  nghị: đồng ý (câu giao 03/11 viết trước DA32, DV7, VT1).
- **Hỏi-2 (khó đảo)** — Cho khoảng 10.400 căn mang `project_node` lên cloud qua lượt đồng bộ thường, không DDL. Khoảng 88% (9.216/10.497)
  gắn nút hạng `mot_loi_khai` (nút ứng viên đúc từ một lời khai của mã S06, DA32), không phải dự án đã xác minh. Ghi chỉ bắt đầu khi
  Mạnh bật công tắc sau gộp, theo `ap.md`. Khuyến nghị: duyệt phạm vi; bật công tắc là lời riêng lúc áp.
- **Hỏi-3** — Căn mà mọi tin đã rời kho giữ dự án đã điền. Khuyến nghị: giữ (căn bền, dự án không đổi khi tin hết rao).

## 6. UX

Không có màn mới; bỏ bước UX.
