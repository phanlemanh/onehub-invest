---
schema_version: 1
feature: Nhà đầu tư thấy ảnh đầu của tin rao trên thẻ tin ở cổng Invest — vòng 1 nền: ảnh thu nhỏ không siêu dữ liệu, cổng lọc ảnh giấy tờ và ảnh lộ dấu nguồn, bảng ánh xạ media_public, đẩy thùng, sync
slug: anh-tin-cong-khai
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [db, cli]
status: signed-off
design_doc: docs/superpowers/specs/2026-12-02-anh-tin-cong-khai-design.md
lo_trinh_ma: AC1
veto_state:
approved_by: Mạnh
approved_at: 2026-12-05
---

# Acceptance Contract: anh-tin-cong-khai

## Context

Hàng AC1 vòng 1 (mốc MS5c, 10/12), Cổng Đáng «AC1 build vòng 1» (Mạnh 02/12). Hôm nay 0 tin có ảnh công khai: S06 chỉ có URL
CDN nguồn (0 tệp), S03 có tệp ở kho thô Mac mini. Vòng này dựng phần nền máy làm được và chấm được trên M5 bằng ảnh dựng giả:
migration (`media_public` lên cloud + sổ kiểm `media_anh_kiem` ở máy thu), lệnh dựng ảnh thu nhỏ, cổng ảnh bằng model (chỉ
loại), bộ đẩy hai đích, sync và lệnh đo. Chạy trên ảnh thật, tải ảnh S06, đặt thùng: sau ký, theo Hỏi-1..4. Bảng phủ ca:
design doc §1. Khuôn cột `media_public` khớp PB4 (đã ký).

## Acceptance Criteria

- **AC-1** Given DB của riêng lượt đã áp mọi migration trước, When áp `db/migrations/157_*.sql` hai lần, Then có
  `media_public` đúng bảy cột của PB4 (+ `created_at`) với CHECK mã nguồn `^S[0-9]{2}$`, `object_key` `^[A-Za-z0-9_-]{8,128}\.webp$`,
  UNIQUE (nguồn, tin, thứ tự) và `media_anh_kiem` với CHECK `ket_qua` sáu giá trị; chèn `object_key` mang `/`, `:`, `..`, `?`,
  đuôi `.jpg` hay mã nguồn `chotot` bị từ chối, thông điệp nêu ràng buộc; lần áp hai không đổi gì; tệp lùi về đúng schema trước.
  Nâng phạm vi Ngoài-1 (Mạnh 05/12): áp thêm `db/migrations/163_*.sql` hai lần thì khoá ngoại `media_anh_kiem_media_fk` bị bỏ
  (khoá ngoại sổ kiểm → `media_public` giữ nguyên), lần hai không đổi gì; sau đó xoá một dòng `media` đã có dòng kiểm (như
  `transform-media` dọn ảnh của tin nghỉ hay đổi khoá ảnh) thành công và dòng kiểm còn nguyên; tệp lùi 163 thêm lại đúng khoá
  ngoại, về đúng schema sau 157; tệp lùi 157 vẫn đúng khi chạy sau 163.
- **AC-2** Given DB của lượt có tin S03, S06 với dòng `media` (ảnh đầu có tệp, ảnh đầu không tệp mà ảnh hai có tệp, tin bốn
  ảnh mà ba ảnh đầu bị cổng loại, tin nghỉ, hai tin chung một ảnh cùng nội dung, đường `../`) và thư mục kho thô giả, When lệnh
  dựng chọn ảnh, Then mỗi tin đang chào lấy ảnh `media_order` nhỏ nhất có tệp đọc được mà cổng cho `cong_khai`, xét tối đa 3 ảnh
  mỗi tin (tin bốn ảnh: không ảnh, lý do «hết ba lượt»); bỏ tin nghỉ, tin không tệp (đếm theo lý do); ảnh trùng nội dung chỉ một
  lần gọi model; đường ngoài gốc kho thô bị từ chối; ma trận viết trước, mỗi ô một assert.
- **AC-3** Given ảnh dựng giả JPEG 1600×1200 mang EXIF GPS, ảnh dọc 900×1600, PNG trong suốt, ảnh 150×150 và tệp hỏng, When
  dựng ảnh thu nhỏ, Then ra WebP cạnh dài 480 px đúng tỉ lệ (±1 px), không còn khối EXIF/XMP/ICC nào (đọc lại bằng `sharp`
  metadata), ảnh nhỏ → `qua_nho`, tệp hỏng → `loi_doc`; tên tệp 22 ký tự base64url + `.webp`, 1.000 lần sinh không trùng và
  không chứa chuỗi khoá tin, sha nội dung hay mảnh URL; chiều đỏ: bỏ bước xoá siêu dữ liệu thì ca nêu «GPS còn».
- **AC-4** Given model giả trả lần lượt `giay_to`, `lo_nguon`, cả hai, không cái nào, trả sai khuôn, ném lỗi mạng, When chạy
  cổng ảnh, Then chỉ ảnh «không cái nào» ra `cong_khai`; còn lại đúng `giay_to`, `lo_nguon`, `loi_model` và không công khai
  (đóng khi lỗi); mỗi dòng `media_anh_kiem` có `model`, `run_id`, `quote`; thân lời gọi chỉ có ảnh thu nhỏ và câu hỏi cố định
  — không chữ bài, không khoá tin, không URL (assert trên thân gửi đi); chỉ ba model được phép nhận được cấu hình, model khác
  bị từ chối trước khi gọi.
- **AC-5** Given bộ đẩy đích `thu-muc` và đích giả lỗi ở lần đẩy thứ ba, When dựng một lượt năm ảnh qua cổng rồi chạy lượt
  hai với đích lành, Then mỗi ảnh `cong_khai` có đúng một tệp ở đích và một dòng `media_public` mỗi tin (ghi sau khi đẩy thành
  công, cùng giao dịch với `public_media_key`); ảnh đẩy lỗi ở lượt một được đẩy ở lượt hai và có đúng một dòng; ảnh `loi_model`
  lượt một được xét lại ở lượt hai, ảnh `giay_to`/`lo_nguon`/`qua_nho` thì không (ma trận viết trước); hai tin chung một ảnh ra
  hai dòng trỏ cùng một tệp, một lần gọi model; chạy lại lần ba không đẩy, không thêm dòng; với mọi dòng, `media_public.media_key`
  khớp khuôn 22 ký tự base64url và khác `media.media_key`, khác sha256/md5 của `media_url`, khác `noi_dung_sha256` (chiều đỏ:
  gán bằng `media.media_key` thì ca nêu tên cột); đích `supabase` không chạy khi thiếu biến môi trường của thùng (thoát khác 0,
  nêu tên biến, không in giá trị).
- **AC-6** Given ma trận cột lên cloud, When đọc `CLOUD_ALLOW`/`FILL` của `sync-cloud.mjs`, Then `media_public` lên đủ bảy cột
  (+ `created_at`), `media` và `media_anh_kiem` không lên; tệp DDL catch-up chỉ tạo `media_public` và ràng buộc của nó; chiều
  đỏ: thêm `media_anh_kiem` vào `FILL` thì ca canh bảng cấm đỏ, nêu tên bảng.
  Nâng phạm vi Ngoài-2, Ngoài-3 (Mạnh 05/12): tệp DDL catch-up có đúng hai câu, tạo `media_public` rồi
  `REVOKE ALL ON media_public FROM anon, authenticated`; tệp quyền riêng cấp `sync_swap` đúng SELECT, INSERT, DELETE trên
  `media_public` và không nhắc `anon`, `authenticated` (áp hai tệp lên Supabase vẫn chờ lời riêng của Mạnh); `media_public` nằm
  trong `CHILD_OF_LIVE` với cha `sale_offers`, nên chỉ dòng của tin sống lên cloud và bộ soát bảng con của GT9 duyệt tới nó.
- **AC-7** Given DB của lượt sau một lượt dựng có cấy host nguồn (rút lúc chạy từ `media.media_url`) vào một `object_key` thử,
  When chạy `pipeline/scripts/do-anh-cong-khai.mjs`, Then lệnh in theo nguồn × kind: tin đang chào, có ảnh đầu có tệp, đã xét,
  công khai, loại theo lý do, tỉ lệ tin có ảnh công khai, cỡ trung bình ảnh thu nhỏ; dòng cấy bị CHECK chặn trước khi ghi
  (đối chứng dương: bộ quét host đếm đúng 3/3 trên ba chuỗi cấy ngoài DB); số chuỗi mang host nguồn trong `media_public` = 0;
  lệnh không in host; số in bằng câu đếm độc lập trong test (lệch 0).
- **AC-8** Given bản chép DB máy thu vào DB của riêng lượt trên Mac mini (khi Hỏi-1, Hỏi-2 chưa có lời thì chỉ ảnh S03 có tệp,
  đích `thu-muc`, model thật Haiku), When chạy lệnh dựng trên mẫu ngẫu nhiên có hạt cố định 200 tin S03, Then lệnh đo in tỉ lệ
  công khai, số loại theo lý do, cỡ trung bình và số ảnh `giay_to`, `lo_nguon` model gắn; trang soát mẫu (chỉ ở máy thu, ngoài
  kho) có đủ 200 mục nhóm theo `ket_qua`, số mỗi nhóm khớp số in; người soát ghi `evidence/soat-mau.md` (chỉ số, không ảnh): số
  ảnh `cong_khai` có giấy tờ = 0, số ảnh `cong_khai` lộ dấu nguồn = 0, số ảnh bị loại oan; DB chung không đổi (băm trước/sau).
- **AC-9** Given `pipeline/mappings.yaml`, migration và design doc, When người đọc, Then `ket_qua` khai đủ sáu mã kèm nhãn
  tiếng Việt, `media_public` khai là bảng lên cloud không mang URL nguồn, và Hỏi-1..4 nêu rõ ở design doc là việc còn chờ lời
  riêng của Mạnh trước khi chạy lượt thật lên cloud. (judgment)

## Coverage

Quét hình thái preset `entity-feature` (sổ: dòng approach S1). Trục và thước:

- Trục A — ảnh nguồn: S03 có tệp | S06 không tệp | ảnh thứ hai | tin nghỉ | ảnh trùng nội dung | đường ngoài gốc (AC-2)
  [thước CE: bảng phủ ca design doc §1, đếm 02/12].
- Trục B — dạng ảnh: JPEG có GPS · dọc · PNG trong suốt · quá nhỏ · hỏng (AC-3).
- Trục C — kết quả cổng: công khai · giấy tờ · lộ nguồn · cả hai · sai khuôn · lỗi mạng (AC-4) | xét lại lỗi tạm (AC-5) | mắt người trên mẫu thật (AC-8).
- Trục D — rò rỉ: siêu dữ liệu (AC-3) · tên tệp suy được (AC-3) · khoá công khai suy được (AC-5) · thân gửi model (AC-4) · host
  nguồn trên cloud (AC-6, AC-7).
- Trục E — bề mặt và người đọc phía sau: DB (AC-1) | lệnh dựng (AC-2..AC-5) | cloud (AC-6) | đo (AC-7, AC-8) | PB4 đọc
  `media_public` theo khuôn cột (AC-1) [CE chưa kiểm chứng: PB4 trên bảng thật chỉ chạy lại được sau áp, ngoài vòng].

## Đường đo

- «≥ 80% tin hiện công khai có ảnh đầu» · `do-anh-cong-khai.mjs` (AC-7) — vòng 1 đo trên S03 (AC-8); toàn tập chỉ đo được
  sau Hỏi-2 (ảnh S06) và Hỏi-1 (thùng).
- «0 URL tên miền nguồn trong cloud» · CHECK `object_key` + bộ quét host (AC-1, AC-7); HTML là việc vòng 2.
- «Mẫu ≥ 100 ảnh S06 không thấy dấu tên nguồn» · cùng trang soát mẫu của AC-8, chạy lại khi có ảnh S06 (Hỏi-2).
- «Ảnh giấy tờ trong mẫu bị lọc hết» · AC-8: số model gắn + `evidence/soat-mau.md` người soát ghi (giấy tờ lọt = 0), E8b chấm tệp đó.

## Out of scope

- Ảnh trên thẻ tin Invest — vòng 2, mở khi có ảnh thật trên cloud.
- Tải ảnh S06 về kho thô (làn ZCode, Hỏi-2); đặt thùng, khoá, DDL cloud (Hỏi-1); sửa luật 6 cho mặt API (Hỏi-4).
- Che dấu nguồn trên ảnh (vòng này chỉ loại — Hỏi-3); nhiều ảnh mỗi tin; S05, S01.
- Sổ kiểm ảnh lên cloud (Hỏi-5; khuyến nghị để vòng 2).
- Xoá ảnh gốc hay ảnh thu nhỏ (luật 1, hạn giữ chưa chốt).

## Notes

- PB4 dựng mặt API trên bảng giả lập cùng khuôn; khi `media_public` thật có dòng, PB4 chấm lại trên bảng thật (ngoài vòng).
- Migration 157 (GS cấp 02/12; sổ số: 154 GC2, 155 GCQ2, 156 CG12, 157 AC1).
- Nâng phạm vi 05/12 (Mạnh «AC1: nâng cả ba», sau vòng chấm 2): ba mục Ngoài-1..3 của `review-findings.md` vòng 2 vào AC-1 và
  AC-6. Ngoài-1 theo phán của GS 04/12 20:24Z: không sửa 157 (đã chấm), thêm migration 163 chỉ bỏ khoá ngoại sổ kiểm → `media`
  (số 163 GS cấp). Mục thứ tư (tệp mồ côi khi lượt dựng lỗi giữa chừng) vẫn để Cổng Bằng chứng. Ngoài-3 sửa `sync-cloud.mjs`,
  nên nhánh chờ HT10 vào main rồi mới lấy main bằng merge và đẩy.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-08:
  - Ngoài-5: cả lượt dựng ảnh chạy trong một giao dịch, nên lỗi giữa chừng để lại tệp thừa trong thùng và lượt dài có thể làm lượt nạp tin S03 phải chờ; lượt thật chạy khi bộ nạp S03 đứng, đổi sang giao dịch theo tin trước lượt S06.
  - Ngoài-6: đích thư mục máy mặc định chạy trên DB chung có thể để lại dòng ảnh trỏ tệp chỉ có ở máy; đích này chỉ chạy trên DB của riêng lượt cho tới khi có cột đích.
  - Ngoài-7: ảnh bị loại vì model trả sai khuôn được hỏi lại model mỗi lượt, không trần và không giữ lời trả sai; sửa cùng hàng sửa khuôn trước lượt S06.
