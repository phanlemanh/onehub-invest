# Bảng vế × phép đo — anh-tin-cong-khai (vòng 3)

Mỗi vế của tiêu chí nghiệm thu có đúng một phép đo (eval → ca test), và một lỗi cấy vào mã làm ca ấy đỏ với thông điệp ghim.
Lỗi cấy sống ở `probes/dot-bien.mjs` (cột «Đột biến» là mã trong bảng của tệp ấy). Chạy:

```bash
node _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs --nhom thuan                       # T1–T39, không DB, máy nào cũng được
bash db/db-thu.sh oneinvest_suite_act --chay node _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs --nhom db   # D1–D59 (+D60, D61 nếu nâng Ngoài-1), chỉ M5
```

Bộ dò tự kiểm hai chiều: ca trên mã thật phải xanh (và có ít nhất một ca) trước khi cấy; mỗi đột biến phải đổi đúng một chỗ của
bản gương ngoài kho, chạy ca, rồi trả tệp về nguyên. Kho không bị sửa.

| AC | Vế | Eval | Ca (tiền tố tên) | Đột biến |
|---|---|---|---|---|
| AC-1 | `media_public` bảy cột + `created_at`, `media_anh_kiem` có mặt | E1 | ACT-AC-1 áp hai lần | D3 |
| AC-1 | CHECK `object_key` từ chối `/`, `:`, `..`, `?`, đuôi `.jpg`; thông điệp nêu ràng buộc | E1 | ACT-AC-1 CHECK từ chối | D1 |
| AC-1 | CHECK `object_key` neo cuối: `abcdefgh.webp.jpg`, `abcdefgh.webp?x` bị từ chối | E1 | ACT-AC-1 CHECK từ chối | D57 |
| AC-1 | CHECK mã nguồn `^S[0-9]{2}$` (từ chối `chotot`) | E1 | ACT-AC-1 CHECK từ chối | D2 |
| AC-1 | CHECK mã nguồn neo cuối (từ chối `S03x`) | E1 | ACT-AC-1 CHECK từ chối | D58 |
| AC-1 | UNIQUE (nguồn, tin, thứ tự) | E1 | ACT-AC-1 CHECK từ chối | D22 |
| AC-1 | CHECK `ket_qua` đủ sáu giá trị | E1 | ACT-AC-1 CHECK từ chối | D23 |
| AC-1 | áp lần hai không đổi gì (định nghĩa và dòng `ref_lookup`/`ref_field_lookup`) | E1 | ACT-AC-1 áp hai lần | D3, D42 |
| AC-1 | tệp lùi về đúng schema trước, xoá cả dòng `ref_lookup`/`ref_field_lookup` của 157 | E1 | ACT-AC-1 tệp lùi | D4, D35 |
| Ngoài-1 (nháp) | 163 bỏ khoá ngoại sổ kiểm → `media`: `transform-media` xoá được dòng ảnh đã có dòng kiểm | E1 | ACT-AC-1 dòng media đã có dòng kiểm | D60 |
| Ngoài-1 (nháp) | 163 áp hai lần không đổi gì; tệp lùi 163 thêm lại đúng khoá ngoại, về đúng 157; 157-lui vẫn đúng sau 163 | E1 | ACT-AC-1 163 | D61 |
| Ngoài-2 (nháp) | DDL cloud thu quyền `anon`, `authenticated` trên `media_public` | E6 | ACT-AC-6 | T40 |
| Ngoài-2 (nháp) | tệp quyền cấp `sync_swap` đủ SELECT, INSERT, DELETE trên `media_public` | E6 | ACT-AC-6 | T41 |
| Ngoài-3 (nháp) | `media_public` chỉ lên cùng tin sống (`CHILD_OF_LIVE`) | E6 | ACT-AC-6 | T42 |
| AC-2 | ảnh `media_order` nhỏ nhất có tệp mà cổng cho `cong_khai` | E2 | ACT-AC-2 chọn ảnh | D24 |
| AC-2 | thứ tự theo `media_order`, không theo khoá ảnh (khoá ngược thứ tự chữ) | E2 | ACT-AC-2 thứ tự ảnh theo media_order | D46 |
| AC-2 | xét tối đa 3 ảnh mỗi tin, «hết ba lượt» | E2 | ACT-AC-2 chọn ảnh | D5 |
| AC-2 | lượt sau: ảnh đã kết luận vẫn tính vào ba lượt; «hết ba lượt» không đếm tin công khai ở ảnh thứ ba | E5 | ACT-AC-5 lượt sau trên tin nhiều ảnh | D43, D45 |
| AC-5 | lượt sau: đi qua ảnh đã kết luận, đẩy lại đúng ảnh đẩy lỗi lượt một | E5 | ACT-AC-5 lượt sau trên tin nhiều ảnh | D44 |
| AC-2 | tin S06 được xét như S03 (Given «tin S03, S06») | E7 (DB) | ACT-AC-7 | D38 |
| AC-2 | lệnh dựng chỉ xét, chỉ đếm (cả tin nghỉ) tin của nguồn được gọi — `--nguon S03` không chạm tin S05, S06 | E2 | ACT-AC-2 lệnh dựng chỉ xét nguồn được gọi | D52, D53 |
| AC-2 | dòng `media_public` mang mã nguồn của chính tin (tin S06 có ảnh qua cổng → `S06`) | E7 (DB) | ACT-AC-7 | D51 |
| AC-2 | bỏ tin nghỉ (không xét) | E2 | ACT-AC-2 chọn ảnh | D9 |
| AC-2 | tin nghỉ đếm theo lý do | E2 | ACT-AC-2 chọn ảnh | D8 |
| AC-2 | tin nghỉ đếm theo tin, không theo ảnh (tin nghỉ hai ảnh đếm 1) | E2 | ACT-AC-2 chọn ảnh | D59 |
| AC-2 | tin không tệp đếm theo lý do (đếm theo tin) | E2 | ACT-AC-2 chọn ảnh | D25 |
| AC-2 | ảnh trùng nội dung chỉ một lần gọi model | E2 | ACT-AC-2 chọn ảnh | D7 |
| AC-2 | khử trùng theo byte tệp, không theo đường (hai tệp khác đường cùng byte → một lời gọi, một tệp ở đích); `noi_dung_sha256` = sha256 byte tệp | E2 | ACT-AC-2 chọn ảnh | D55 |
| AC-2 | ảnh trùng nội dung bị loại (giấy tờ) cũng chỉ một lần gọi model | E2 | ACT-AC-2 ảnh đầu bị loại trước cổng | D47 |
| AC-2 | ảnh đầu hỏng nội dung, quá nhỏ hay ngoài gốc thì xét ảnh kế trong cùng lượt | E2 | ACT-AC-2 ảnh đầu bị loại trước cổng | D48, D49 |
| AC-2 | đường ngoài gốc kho thô bị từ chối | E2 | ACT-AC-2 chọn ảnh | D6 |
| AC-2 | thư mục anh em cùng tiền tố với gốc kho (`<gốc>-ngoai`) cũng là ngoài gốc | E2 | ACT-AC-2 chọn ảnh | D56 |
| AC-2 | tệp có mà không đọc được → `loi_doc`, lượt chạy tiếp tới ảnh kế | E2 | ACT-AC-2 tệp có mà không đọc được | D32 |
| AC-3 | WebP cạnh dài 480 px đúng tỉ lệ (±1) | E3 | ACT-AC-3 ảnh thu nhỏ | T2 |
| AC-3 | không còn EXIF/XMP/ICC (đầu vào đối chứng có cả ba khối) | E3 | ACT-AC-3 ảnh thu nhỏ | T1, T26 |
| AC-3 | ảnh nhỏ → `qua_nho` | E3 | ACT-AC-3 ảnh thu nhỏ | T3 |
| AC-3 | tệp hỏng → `loi_doc` | E3 | ACT-AC-3 ảnh thu nhỏ | T19 |
| AC-3 | tên tệp 22 ký tự, 1.000 lần không trùng, không chứa khoá tin/sha/URL | E3 | ACT-AC-3 tên tệp | T4 |
| AC-3 | tệp lệnh dựng thật sự đẩy lên đích là WebP cạnh dài 480, không EXIF/XMP/ICC (ảnh mồi mang EXIF, ICC) | E5 (DB) | ACT-AC-5 năm ảnh | D39 |
| AC-3 | tên tệp lệnh dựng thật sự ghi vào `media_public.object_key`: 22 ký tự + `.webp`, không suy từ khoá tin, `media_key`, URL, sha nội dung | E5 (DB) | ACT-AC-5 năm ảnh | D33, D34 |
| AC-3 | chiều đỏ: bỏ xoá siêu dữ liệu thì nêu «GPS còn» | E3 | ACT-AC-3 chiều đỏ | T1 (cùng thông điệp) |
| AC-4 | chỉ «không cái nào» ra `cong_khai`; `giay_to` thắng khi cả hai | E4 | ACT-AC-4 cổng ảnh | T20 |
| AC-4 | `lo_nguon` không công khai | E4 | ACT-AC-4 cổng ảnh | T5 |
| AC-4 | sai khuôn → `loi_model` (ma trận: rỗng, thiếu cờ, cờ là chuỗi, khoá lạ, thiếu quote, quote rỗng) | E4 | ACT-AC-4 cổng ảnh | T21, T22, T23, T24 |
| AC-4 | sai khuôn làm phép kiểm ném (model trả `null`) cũng ra `loi_model`, không ném khỏi cổng | E4 | ACT-AC-4 cổng ảnh (ô «sai khuôn: null») | T35 |
| AC-4 | lỗi mạng → `loi_model` (đóng khi lỗi) | E4 | ACT-AC-4 cổng ảnh | T6 |
| AC-4 | dòng `loi_model` cũng có `quote` căn cứ (chữ cố định theo loại lỗi, không chép thông điệp lỗi) | E4 | ACT-AC-4 cổng ảnh | T36 |
| AC-4 | dòng `loi_model` ghi vào DB giữ `model`, `run_id`, `quote` | E5 (DB) | ACT-AC-5 năm ảnh | D54 |
| AC-4 | dòng `media_anh_kiem` có `model`, `run_id`, `quote` (gọi mới và dùng lại theo nội dung) | E5 (DB) | ACT-AC-5 năm ảnh | D26, D41 |
| AC-4 | thân gửi chỉ ảnh thu nhỏ + câu cố định (phía pipeline) | E4 | ACT-AC-4 thân gửi | T7 |
| AC-4 | thân của lượt dựng không chứa chữ bài, khoá tin, URL đã cấy | E2 (DB) | ACT-AC-2 chọn ảnh | D10 |
| AC-4 | ảnh trong thân lượt dựng gửi đi là WebP thu nhỏ sạch, không phải ảnh gốc | E2 (DB) | ACT-AC-2 chọn ảnh | D40 |
| AC-4 | thân phía agent: một tin người dùng, đúng câu và ảnh | E4 | ACT-AC-4 agent | T9, T10 |
| AC-4 | model ngoài ba model bị từ chối trước khi gọi (pipeline, agent) | E4 | ACT-AC-4 model ngoài | T8, T11 |
| AC-4 | lệnh dựng từ chối model ngoài ba model ngay đầu lượt, trước khi chạm DB (cả lượt chỉ dùng lại kết luận cũ) | E4 | ACT-AC-4 lệnh dựng từ chối model ngoài | T39 |
| AC-4 | danh sách được phép đúng ba model, mỗi tên trỏ đúng mã model (pipeline, agent) | E4 | ACT-AC-4 model ngoài; ACT-AC-4 agent: đúng ba model | T27, T28, T29 |
| AC-4 | model thật nhận ảnh (`moHinh`) đúng mã gateway của ba model | E4 | ACT-AC-4 agent: mỗi tên trỏ đúng model thật | T31, T32 |
| AC-5 | mỗi ảnh `cong_khai` một tệp, một dòng; ghi sau khi đẩy thành công | E5 | ACT-AC-5 năm ảnh | D12 |
| AC-5 | đẩy lỗi: dừng tin ở lượt đó, lượt hai đẩy lại đúng ảnh đầu, một dòng | E5 | ACT-AC-5 tin hai ảnh | D11 |
| AC-5 | `loi_model` lượt một được xét lại | E5 | ACT-AC-5 năm ảnh | D27 |
| AC-5 | `loi_model` dừng tin ở lượt đó; lượt sau xét lại đúng ảnh đầu | E5 | ACT-AC-5 tin hai ảnh, ảnh đầu lỗi model | D31 |
| AC-5 | `giay_to`/`lo_nguon` không xét lại (không gọi model, không dùng lại) | E5 | ACT-AC-5 năm ảnh | D13 |
| AC-5 | `qua_nho` không xét lại (dòng kiểm giữ `run_id` lượt một) | E5 | ACT-AC-5 năm ảnh | D30 |
| AC-5 | hai tin chung ảnh: hai dòng, một tệp, kể cả khi tin đầu đẩy lỗi | E5 | ACT-AC-5 hai tin chung ảnh | D20 |
| AC-5 | lượt ba không đẩy, không thêm dòng | E5 | ACT-AC-5 năm ảnh | D28 |
| AC-5 | khoá công khai 22 ký tự, khác `media.media_key`, không suy từ băm URL, `noi_dung_sha256` (ma trận) | E5 | ACT-AC-5 năm ảnh; ACT-AC-5 bộ soát khoá | D15; T12, T13, T14 |
| AC-5 | chiều đỏ: khoá gán từ `media.media_key` (và bốn cách suy khác) thì nêu tên cột | E5 | ACT-AC-5 chiều đỏ | D14 |
| AC-5 | đích `supabase` tải lên lỗi thì `day` ném (không ghi dòng cho ảnh chưa lên thùng) | E5 | ACT-AC-5 đích supabase: tải lên | T33 |
| AC-5 | đích `supabase` thiếu riêng từng biến trong ba biến: ném, nêu đúng tên, không in giá trị | E5 | ACT-AC-5 đích supabase thiếu riêng từng biến | T34 |
| AC-5 | đích `supabase` thiếu biến: thoát ≠ 0, nêu tên biến, không in giá trị | E5 | ACT-AC-5 lệnh dựng đích supabase; ACT-AC-5 đích supabase | D16 |
| AC-6 | `media_public` lên cloud | E6 | ACT-AC-6 media_public lên đủ cột | T16 |
| AC-6 | DDL cloud đủ bảy cột + `created_at`, không URL | E6 | ACT-AC-6 media_public lên đủ cột | T17 |
| AC-6 | ràng buộc CHECK/UNIQUE của `media_public` trên cloud y hệt 157 | E6 | ACT-AC-6 media_public lên đủ cột | T30 |
| AC-6 | sync chọn đúng bảy cột + `created_at` (không loại cột nào) | E6 | ACT-AC-6 media_public lên đủ cột | T25 |
| AC-6 | catch-up chỉ tạo `media_public` | E6 | ACT-AC-6 catch-up | T18 |
| AC-6 | chiều đỏ: `media_anh_kiem` trong FILL thì nêu tên bảng | E6 | ACT-AC-6 chiều đỏ (và chốt nạp mô-đun của `sync-cloud.mjs`) | T15 |
| AC-7 | mọi số in bằng câu đếm độc lập (lệch 0) | E7 | ACT-AC-7 | D17 |
| AC-7 | số in theo từng ô nguồn × kind (S03 bán, S06 bán, S03 thuê), không cộng lẫn ô | E7 | ACT-AC-7 | D36, D37 |
| AC-7 | lượt mẫu đo trên đúng tập tin của mẫu | E7 | ACT-AC-7 | D21 |
| AC-7 | bộ quét host: đối chứng dương 3/3 host, 2/2 nhãn | E7 | ACT-AC-7 | D18 |
| AC-7 | `media_public` mang host nguồn = 0, quét mọi cột chuỗi (`object_key`, `media_key`, `resource_record_key`) | E7 | ACT-AC-7 | D19, D50 |
| AC-7 | lệnh đo không in host | E7 | ACT-AC-7 | D29 |
| AC-7 | dòng in của lệnh đo: mỗi cột đúng số theo đầu bảng | E4 (lệnh `act_thuan`) | ACT-AC-7 dòng in của lệnh đo | T37 |
| AC-7 | dòng cấy host bị CHECK chặn | E7 | ACT-AC-7 | D1 (cùng CHECK) |
| AC-8 | lượt mẫu 200 tin S03, tỉ lệ, lý do, cỡ, số `giay_to`/`lo_nguon` | E8 | `act_mau` trên bản chép máy thu | không cấy: lượt thật gọi Haiku, chỉ chạy dưới khoá s4 |
| AC-8 | trang soát mẫu 200 mục, số nhóm khớp số in, nhóm `cong_khai` khớp câu đếm `media_public` và số lệnh dựng; DB chung không đổi (băm `media`, `media_anh_kiem`, số `ai_calls` của việc) | E8 | `act_mau` | phần mã dùng chung đã cấy ở D21 (phạm vi mẫu); lời gọi model ghi `ai_calls` vào DB bản chép đo bằng băm trước/sau của E8 |
| AC-8 | trang soát mỗi tin một mục, hiện mọi ảnh đã xét bị loại (đếm được ảnh loại oan) và ảnh thu nhỏ đã đẩy | E4 (lệnh `act_thuan`); E8 | ACT-AC-8 trang soát mẫu | T38 |
| AC-8 | người soát ghi `evidence/soat-mau.md` | E8b | người | không cấy (chấm người) |
| AC-9 | nhãn sáu mã, `media_public` khai lên cloud, Hỏi-1..4 chờ lời | E9, E9b | người; `vocab_check` | không cấy (chấm người) |

Kết quả chạy: ghi ở `decisions.jsonl` (dòng vòng 3) kèm sha, máy, số đột biến đỏ đúng trên tổng.
