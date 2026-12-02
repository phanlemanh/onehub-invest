# AC1 vòng 1 — Nền ảnh đầu công khai của tin (anh-tin-cong-khai)

Hàng AC1 (mốc MS5c, 10/12). Ô cơ hội: `_acceptance/anh-tin-cong-khai/opportunity.md`; Cổng Đáng «AC1 build vòng 1» (Mạnh 02/12
03:40Z qua GS). Phạm vi chỉ vòng 1 — phần nền: ảnh thu nhỏ, cổng lọc ảnh (giấy tờ, dấu tên nguồn), bảng ánh xạ `media_public`,
đẩy thùng, sync. Vòng 2 (ảnh trên thẻ tin Invest) mở khi có ảnh thật trên cloud. PB4 (`anh-tin-qua-api-kho-rieng`, đã ký) chờ
bảng `media_public` của vòng này — khuôn cột chốt ở §3.1.

## 1. Bảng phủ ca (bản chép DB máy thu trên M5, 02/12, chỉ đọc)

Tin đang chào = `sale_offers.retired_at IS NULL`; «ảnh đầu» = dòng `media` có `media_order` nhỏ nhất của tin CÓ TỆP đọc được
(cột «ảnh đầu có tệp» đếm tin có ít nhất một ảnh có tệp).
Ai đọc phía sau: BỘ ẢNH = lệnh dựng ảnh công khai (vòng này) · PB4 = data-api `/v1/listings` · V2 = thẻ tin Invest (vòng 2) · ĐO.

| Nguồn · kind | Tin đang chào | Có dòng `media` | Ảnh đầu có tệp ở máy thu | Ai đọc |
|---|---:|---:|---:|---|
| S06 · bán | 65.415 | 65.333 | 0 (chỉ URL CDN nguồn) | BỘ ẢNH khi có tệp · PB4 · V2 · ĐO |
| S06 · thuê dài hạn | 90.454 | 90.398 | 0 | như trên |
| S03 · bán | 4.443 | 2.766 | 2.587 | BỘ ẢNH · PB4 · V2 · ĐO |
| S03 · thuê dài hạn | 6.213 | 3.771 | 3.480 | như trên |
| S05 · bán / thuê | 25 / 5 | 17 / 4 | 0 / 0 | ngoài phạm vi (30 tin) |

Toàn bảng `media`: S06 980.104 dòng / 155.731 tin, 0 tệp; S03 31.068 dòng / 6.537 tin, 20.694 tệp; ảnh đầu đều `.jpg`
(S05 có 3 `.png`). Tệp ảnh nằm trong raw snapshot ở **Mac mini** (`collector/snapshots/<market>/<snapshot>/media/*`); M5 không
có kho thô → mọi lượt chạy trên ảnh thật là việc của Mac mini; M5 viết mã và chấm trên ảnh dựng giả.

Hệ quả cho ngưỡng SỐNG «≥ 80% tin hiện công khai có ảnh đầu»: S06 là 93% số tin đang chào và chưa có tệp nào → ngưỡng chỉ
đạt được khi ảnh đầu S06 được tải về kho thô (làn ZCode, Hỏi-2). Với riêng S03 hôm nay tối đa ≈ 57% (6.067/10.656).

## 2. Hiện trạng và chỗ dùng lại

- `pipeline/lib/vlm-anh.mjs` + `agent/src/agents/vlm-anh-s03.ts` (KC3, đã ký): đọc ảnh từ đĩa, gửi model, có nhãn `loai_anh`
  (`so-do` = sơ đồ, sổ đỏ, bản vẽ) và `lo_nguon` (ảnh in logo, tên ứng dụng chat, mạng xã hội, trang rao). Vòng này dùng lại
  đường gọi model và bộ đọc tệp (`gocAnh`, `MAX_BYTES`), với câu hỏi hẹp của cổng ảnh (§3.3).
- `app/src/lib/ops/zalo-media.ts` phục vụ ảnh gốc cho `/ops` qua máy chủ, chỉ máy thu — không đổi.
- `pipeline/sync-cloud.mjs` hôm nay loại hẳn bảng `media` (URL S06 mang tên miền nguồn) — giữ nguyên; bảng mới
  `media_public` không có cột nào mang URL hay tên nguồn.

## 3. Thiết kế

### 3.1 Migration 157 (GS cấp 02/12)

- `media_public` (lên cloud) — đúng khuôn PB4 §2.1: `media_key text PK` (khoá mờ, 16 byte ngẫu nhiên base64url, KHÔNG băm từ URL nguồn, nội dung hay `media.media_key`) ·
  `originating_system_name text` (mã `S0x`, CHECK `^S[0-9]{2}$`) · `resource_record_key text` (`offer_id`) · `media_order int` ·
  `object_key text` (CHECK `^[A-Za-z0-9_-]{8,128}\.webp$`) · `image_width int` · `image_height int` · `created_at`.
  Một tin một ảnh ở vòng này (ảnh đầu); UNIQUE (`originating_system_name`, `resource_record_key`, `media_order`).
- `media_anh_kiem` (chỉ máy thu, không sync): mỗi ảnh nguồn đã xét một dòng — `media_key` (FK `media`) · `noi_dung_sha256` ·
  `ket_qua` ∈ {`cong_khai`, `giay_to`, `lo_nguon`, `loi_doc`, `loi_model`, `qua_nho`} · `loai_anh`, `lo_nguon`, `quote` (bằng chứng
  model) · `model`, `run_id`, `checked_at` · `public_media_key` (khi đã công khai). Đây là sổ kiểm (luật 7: model chỉ gate,
  kèm audit + evidence; cổng chỉ LOẠI, không bao giờ thêm dữ liệu).
- Kèm tệp lùi; `vocab` khai `ket_qua` trong `mappings.yaml`.

### 3.2 Chọn ảnh và dựng ảnh thu nhỏ — `pipeline/anh-cong-khai.mjs`

1. Chọn: tin đang chào, nguồn ∈ {S03, S06}, chưa có dòng `media_public`; xét lần lượt ảnh theo `media_order` có tệp đọc được
   dưới gốc kho thô (`gocAnh()`), tối đa 3 ảnh mỗi tin: ảnh bị cổng loại (`giay_to`, `lo_nguon`, `qua_nho`, `loi_doc`) thì sang
   ảnh kế; ảnh đầu tiên ra `cong_khai` là ảnh của tin. Ảnh cùng `noi_dung_sha256` chỉ gọi model một lần (kết quả dùng lại);
   hai tin chung một ảnh → hai dòng `media_public` (mỗi tin một dòng, khoá riêng) trỏ cùng một tệp trong thùng.
   Xét lại ở lượt sau: `loi_model` (lỗi tạm) và ảnh `cong_khai` chưa có `public_media_key` (đẩy lỗi); `giay_to`, `lo_nguon`,
   `qua_nho`, `loi_doc` là kết luận, không xét lại.
2. Ảnh thu nhỏ: WebP, cạnh dài 480 px, giữ tỉ lệ, **bỏ toàn bộ siêu dữ liệu** (EXIF, GPS); ảnh nhỏ hơn 200 px cạnh ngắn →
   `qua_nho`. Thư viện `sharp` thêm vào `pipeline/package.json`.
3. Tên tệp: 16 byte ngẫu nhiên base64url + `.webp` — không suy được từ URL, khoá tin hay nội dung.

### 3.3 Cổng ảnh (model chỉ gate)

Một câu hỏi hẹp gửi một trong ba model được phép (mặc định Haiku 5.5 — model tại máy đã chốt 21/11) với ảnh thu nhỏ:
`giay_to` (sổ đỏ/hồng, hợp đồng, giấy tờ tuỳ thân, giấy có chữ ký hay con dấu, bản chụp màn hình tin nhắn) và `lo_nguon`
(cùng định nghĩa KC3). Một trong hai đúng → không công khai. Lỗi gọi, trả lời sai khuôn → `loi_model`, không công khai
(đóng khi lỗi). Không gửi gì khác ngoài ảnh (không chữ bài, không khoá tin). Vòng này LOẠI ảnh lộ dấu; che dấu là Hỏi-3.

### 3.4 Đẩy thùng và ghi ánh xạ

Bộ đẩy có hai đích sau một giao diện: `thu-muc` (thư mục cục bộ — test, chạy thử) và `supabase` (Storage, thùng công khai).
Thứ tự: đẩy tệp thành công → ghi `media_public` + `public_media_key` trong một giao dịch; đẩy lỗi → không ghi gì. Đích
`supabase` chỉ chạy khi có biến môi trường của thùng — đặt thùng, hạn mức và khoá là Hỏi-1 (tiền, cloud: lời riêng của Mạnh).

### 3.5 Lên cloud

`media_public` thêm vào `FILL` của `sync-cloud.mjs` (đủ bảy cột, không cột nào mang URL); tệp DDL catch-up
`docs/ops/cloud-schema-catchup-2026-12-0x-media-public.sql`. Áp DDL lên Supabase: lời riêng của Mạnh (gộp vào Hỏi-1).

### 3.6 Đường đo — `pipeline/scripts/do-anh-cong-khai.mjs` (chỉ đọc)

In theo nguồn × kind: tin đang chào · có ảnh đầu có tệp · đã xét · công khai · loại theo lý do; tỉ lệ «tin có ảnh công khai /
tin đang chào»; số dòng `media_public` có `object_key` khớp mẫu; số chuỗi mang host nguồn trong `media_public` (tập host rút
lúc chạy từ `media.media_url`, không in host) — phải 0.

## 4. Câu hỏi ở Cổng Phạm vi

Hỏi-1, Hỏi-2, Hỏi-3 và Hỏi-4 đều là việc chờ lời riêng của Mạnh trước khi chạy lượt thật lên cloud: không câu nào được máy hay
phiên tự quyết. Hỏi-1 là tiền và DDL cloud; Hỏi-2 giao việc cho làn ZCode; Hỏi-3 quyết ảnh nào được công khai; Hỏi-4 sửa luật
an toàn tầng A. Mạnh đã trả lời ở Cổng Phạm vi 02/12: Hỏi-1 «có, Supabase Storage thùng công khai, lượt đầu chỉ S03, sau Cổng
Bằng chứng» · Hỏi-2 «có, giao ZCode tải ảnh đầu S06 theo nấc 1.000» · Hỏi-3 «loại, đo trên mẫu S06» · Hỏi-4 «có, sửa luật 6
cho mặt API» · Hỏi-5 «chỉ máy thu ở vòng 1». Lượt thật lên cloud (đặt thùng, áp DDL, tải ảnh lên) vẫn chỉ chạy sau Cổng Bằng
chứng, theo hồ sơ áp.

- **Hỏi-1** (khó đảo — tiền, cloud) Thùng ảnh: Supabase Storage thùng công khai trong project hiện có; áp DDL `media_public` lên
  cloud. Cỡ: ô cơ hội đo 02/11 ảnh đầu ≈ 0,7 GB cho 39.920 tin (≈ 18 KB/ảnh) — ảnh thu nhỏ 480 px không lớn hơn bậc đó, nên
  166 nghìn tin cỡ vài GB; số thật đo ở lượt thử đầu (AC-8 in cỡ trung bình). Khuyến nghị: có, sau Cổng Bằng chứng, lượt đầu
  chỉ S03 (≈ 6 nghìn ảnh). Lối khác: thùng ngoài (R2…) — thêm tài khoản và khoá mới.
- **Hỏi-2** (làn ZCode) Tải ảnh đầu S06 về kho thô (155 nghìn ảnh, cỡ vài GB theo số đo 02/11) — giao ZCode qua LL, theo
  nấc (1.000 ảnh trước). Không tải thì ngưỡng 80% không đạt được (S06 = 93% tin).
- **Hỏi-3** Ảnh lộ dấu tên nguồn: vòng 1 LOẠI (không công khai) hay CHE (cắt dải chữ)? Khuyến nghị: loại, đo tỉ lệ trên mẫu S06
  ≥ 100 ảnh; tỉ lệ cao thì vòng sau làm che.
- **Hỏi-5** Sổ kiểm ảnh (`media_anh_kiem`) chỉ ở máy thu, hay đưa các cột không lộ (`ket_qua`, `model`, `checked_at`) lên cloud
  cho Ops từ xa xem vì sao ảnh bị loại? Khuyến nghị: chỉ máy thu ở vòng 1 — số loại theo lý do đã có ở lệnh đo; lên cloud là một
  migration + sync nhỏ ở vòng 2 khi Ops cần. Lối khác: lên cloud ngay (bỏ `quote` và khoá `media`) — thêm một bảng cloud cần
  DDL và lời riêng.
- **Hỏi-4** (luật an toàn tầng A) Mặt API (PB4) trả URL ảnh thu nhỏ trong thùng riêng — sửa luật 6 / ADR-0007 cho thêm mặt API
  bên cạnh cổng Invest (lời 02/11 chỉ nói Invest). Khuyến nghị: có, cùng điều kiện qua cổng ảnh.

## 5. Ngoài phạm vi

Ảnh trên thẻ tin Invest (vòng 2); nhiều ảnh mỗi tin; che dấu nguồn (nếu Hỏi-3 chọn loại); S05, S01; chạy lượt thật trên máy
thu và tải ảnh S06 (Mac mini / ZCode, sau ký); xoá ảnh gốc (luật 1 — hạn giữ chưa chốt).
