# CG12 — Lọc Căn giá tốt theo hướng, view, nội thất, pháp lý (huong-view-noi-that)

> **Làm lại 07/12 trên nền TS1 (`thuoc-tinh-nguon-s06`, migration 169 đã gộp main) — GS phán sau khi gộp main va chạm.**
> Thiết kế dưới đây là bản đã ký 03/12; phần sau thay nó ở những chỗ này:
> - Bỏ migration 161. Migration **170** (`db/migrations/170_view_cua_tin.sql`) chỉ thêm trường `view`: CHECK
>   `field_assertions_field_chk` dựng lại từ danh sách đang có cộng `view` (không viết tay), trigger miền
>   `field_assertions_gia_tri_170`, cột `sale_offer_records."view" text[]` + CHECK, trigger chiếu cột
>   `sale_offer_records_chieu_view_170` từ `field_provenance`, cột cuối của view `sale_offers`. Tệp lùi `ap-may-thu/170-lui.sql`.
> - Hướng, nội thất, pháp lý là cột của 169: `direction_faces`, `furnished` (trục `furnished_level`, năm chữ nguồn),
>   `documents_available` (chín chữ nguồn, nguồn duy nhất theo RESO DD). Bỏ trục `legal_status` (§3.4) và mọi cột trùng nghĩa.
> - Bộ đọc trường nguồn S06 là `docDacTrungS06` của TS1 (đọc chữ nguồn, không đọc mã số); `docDacDiemS06` của vòng này bỏ.
> - Luật chữ bài (`dac-diem-chu.mjs`) ra mã của TS1: năm mã nội thất (nêu hai mức lọc khác nhau thì không đoán), mã
>   `documents_available` cho pháp lý («sổ hồng chính chủ» → `da_co_so`, «sổ hồng/đỏ riêng», «SHR» → `so_hong_rieng`).
> - Bộ lọc `/ops/deals`: ô Nội thất gom năm chữ nguồn về ba mức `furnished`/`partially`/`unfurnished` bằng bảng `MUC_NOI_THAT`
>   ở tầng đọc (`app/src/lib/deals-chi-tiet.ts`; SQL CASE dựng từ bảng ấy); ô Pháp lý lọc thẳng mã `documents_available`.
> - Chỗ đổi so lời tiêu chí đã ký ghi ở `_acceptance/huong-view-noi-that/decisions.jsonl`, chờ Mạnh ở Cổng Bằng chứng.

Hàng CG12 của lộ trình (mốc MS5c, 10/12). Ô cơ hội: `_acceptance/huong-view-noi-that/opportunity.md` (Cổng Đáng: Mạnh «CG12
build», 02/12 03:40Z qua GS). Làm trên M5; vùng chạm `app/src/app/ops/**` và `app/src/components/ops/**` nằm ngoài vùng làn
Invest của M5 — GS đã cho (lời giao 02/12).

## 1. Bối cảnh — điều ô cơ hội ghi lệch

- Ô cơ hội ghi «hướng đã thành phát biểu (85.042 dòng)». Đếm lại 02/12: cả 85.042 dòng `direction_faces` là phát biểu
  **căn S16** (`resource_name = Unit`, `thuoc-tinh-can-s16@1`); **tin** S06 chưa có dòng hướng nào. Không code nào đọc
  `direction`, `balconydirection`, `furnishing_*`, `property_legal_document` từ payload S06 (`pipeline/lib/dac-trung-s06.mjs`
  chỉ đọc đường, số nhà, căn, toà, mặt tiền, số tầng).
- `field_assertions` không lên cloud; `/ops/deals` đọc `offer_price_rank` nối `sale_offers` (cùng một câu cho máy thu và cloud,
  rơi về câu cloud khi thiếu bảng/cột — `deals.ts` `truyVan`). Giá trị muốn lọc được trên cloud phải là CỘT của
  `sale_offer_records`, đi qua `CLOUD_ALLOW` của `pipeline/sync-cloud.mjs`.
- Từ vựng đã có trong `pipeline/mappings.yaml`: `direction_faces` (tám mã, căn hộ ghi hướng ban công, nhà riêng hướng cửa —
  Mạnh 07/11), `furnished` (RESO Furnished, bốn mã), `view` (RESO View, tám mã, «lưu mã sắp xếp nối dấu phẩy»). Pháp lý
  chưa có trục nào.

## 2. Bảng phủ ca (đếm từ bản chép DB máy thu trên M5, 02/12, chỉ đọc)

Tin đang chào (`sale_offers.retired_at IS NULL`), S06 nối `stg_chotot_ads` theo mã tin; số là tin có GIÁ TRỊ khác null.
Cột «ai đọc phía sau»: OPS = bộ lọc `/ops/deals` (máy thu + cloud) · CLOUD = `sync-cloud` · ĐO = `do-phu-dac-diem.mjs`.

| Nguồn · loại · kind | Tin | Hướng (ban công / cửa) | Nội thất | Pháp lý | Chữ «view» | Ai đọc |
|---|---:|---:|---:|---:|---:|---|
| S06 · căn hộ · bán | 12.663 | 3.232 / 2.660 | 8.608 | 8.348 | 4.144 | OPS, CLOUD, ĐO (ngưỡng) |
| S06 · nhà · bán | 40.413 | 0 / 9.385 | 18.813 | 28.422 | 604 | OPS, CLOUD, ĐO |
| S06 · đất · bán | 11.578 | 0 / 3.845 | 0 | 7.999 | 337 | OPS, CLOUD, ĐO |
| S06 · mặt bằng · bán | 761 | 0 / 199 | 312 | 445 | 34 | OPS, CLOUD |
| S06 · căn hộ · thuê | 31.276 | 3.196 / 2.474 | 18.116 | 13.492 | 4.612 | OPS, CLOUD |
| S06 · nhà · thuê | 22.583 | 0 / 3.335 | 7.023 | 8.011 | 251 | OPS, CLOUD |
| S06 · phòng · thuê | 23.164 | 0 / 0 | 16.394 (`furnishing_rent`) | 0 | 440 | OPS, CLOUD |
| S06 · mặt bằng · thuê | 12.972 | 0 / 1.750 | 3.369 | 4.370 | 237 | OPS, CLOUD |
| S03 · bán (mọi loại) | 4.443 | chữ 430 | chữ 1.467 | chữ 1.150 | 2.028 (tên view 1.000) | OPS, CLOUD |
| S03 · thuê | 6.213 | chữ 123 | chữ 2.138 | chữ 15 | 584 (tên view 316) | OPS, CLOUD |

Mã nguồn (đối chiếu nhãn `params` của payload và chữ bài cùng tin):

| Khoá S06 | Mã → nghĩa | Căn cứ |
|---|---|---|
| `direction`, `balconydirection` | 1 Đông · 2 Tây · 3 Nam · 4 Bắc · 5 Đông Bắc · 6 Đông Nam · 7 Tây Bắc · 8 Tây Nam | nhãn «Hướng …» trong `params` |
| `furnishing_sell`, `furnishing_rent` | 1 cao cấp · 2 đầy đủ · 3 cơ bản · 4 bàn giao thô | nhãn «Nội thất cao cấp» cho mã 1; mã 2–4 theo chữ bài (mã 2: 30% bài nói «full/đầy đủ nội thất»; mã 3: 8% «cơ bản»; mã 4: 8% «thô/nhà trống») |
| `property_legal_document` | 1, 2, 4, 5, 6 — **nhãn chưa chắc** | chữ bài: mã 6 (căn hộ) 50% nói «sổ hồng»; mã 5 19% «HĐMB» + 18% «vi bằng»; mã 2 4% «chờ sổ»; mã 1 (nhà) 45% «sổ hồng/đỏ» → Hỏi-1 |

Ca ngoài phạm vi: S05 (95 tin ảnh), S01/S02 (không phải tin bán/thuê trên `/ops/deals` có các trường này), S16 (đã có
`direction_faces` ở căn — không phải tin), S08 (danh mục, không phải tin hiển thị).

Ngưỡng ô cơ hội (căn hộ bán: nội thất ≥ 50%, pháp lý ≥ 40%) hôm nay có trong payload 68% và 66% — đạt nếu transform đúng.

## 3. Thiết kế dữ liệu

1. **Migration 156** (số GS cấp): (a) mở CHECK `field_assertions_field_chk` thêm `furnished`, `view`, `legal_status`;
   (b) thay trigger miền `field_assertions_vat_the_082()` để giữ `furnished` trong bốn mã, `view` là danh sách mã sắp xếp
   nối dấu phẩy, mỗi phần trong tám mã, `legal_status` trong bộ mã của trục mới (§3.4), `direction_faces` giữ như 131;
   (c) bốn cột NULL được trên `sale_offer_records`: `direction_faces text`, `furnished text`, `legal_status text`,
   `view text[]`, và `sale_offers` (view) nối thêm bốn cột ở CUỐI; (d) trigger `BEFORE INSERT OR UPDATE OF field_provenance`
   trên `sale_offer_records` đặt bốn cột từ `field_provenance -> <trường> ->> 'v'` (bỏ qua mục chỉ có `goi_y`). Không sửa
   thân `resolve_offer_fields` — nó đã ghi mọi trường thắng vào `field_provenance`, trigger chỉ chiếu ra cột. Kèm tệp lùi.
2. **Phát biểu từ trường nguồn S06** (`pipeline/lib/dac-trung-s06.mjs`, ghi ở `transform-chotot.mjs` như các trường đã có):
   `method: source_field`, `evidence_tier: fact`, `rule_id` = khoá payload, `evidence = {khoa, ma}`. Hướng: căn hộ đọc
   `balconydirection`, loại khác đọc `direction` (luật GN1 của trục). Nội thất: mã 1, 2 → `furnished`; 3 → `partially`;
   4 → `unfurnished` (nhãn nguồn giữ trong `evidence.nhan`). Pháp lý: theo bảng mã của Hỏi-1. Mã lạ → không ghi, đếm vào
   `bo` như S16.
3. **Phát biểu từ chữ bài** (lối luật xác định — Hỏi-3) (S03 bài đầu của tin, S06 `body` + `subject`): một bộ luật xác định `pipeline/lib/dac-diem-chu.mjs`
   (không model — luật 7), `method: e1_rule`, `evidence_tier: observed`, `rule_id` = mã mẫu, `evidence = {trich}` (≤ 120 ký tự
   quanh chỗ khớp). View: «view/hướng nhìn + hồ|sông|biển|công viên|vườn|nội khu|bể bơi|thành phố|landmark|toàn cảnh» → mã
   tương ứng; «view đẹp/thoáng» không tên → `other`; câu phủ định («không có view», «chắn view») → không ghi. Nội thất, pháp
   lý, hướng ban công từ chữ chỉ ghi khi câu khớp đúng mẫu (ma trận ca §AC-3). Trường nguồn thắng chữ khi cùng tin
   (`assertion_method_rank` có sẵn).
4. **Trục pháp lý mới** `legal_status` (VN, `local: true`): DD 2.1 không có field nói tình trạng sổ của căn
   (`DocumentsAvailable` là danh mục giấy tờ kèm hồ sơ bán, khác nghĩa) — khai đủ sáu điều kiện ADR-0011 trong
   `mappings.yaml`. Mã đề xuất: `so_rieng` (đã có sổ hồng/đỏ riêng) · `cho_so` (đang chờ sổ) · `hdmb` (hợp đồng mua bán) ·
   `so_chung_vi_bang` (sổ chung, vi bằng, giấy tay) · `khong_so`. Mã S06 nào ứng nhãn nào: Hỏi-1. Thuật ngữ «Pháp lý» thêm
   vào `CONTEXT.md` cùng commit.
5. **Cloud**: bốn cột vào `CLOUD_ALLOW.sale_offers`; tệp DDL catch-up `docs/ops/cloud-schema-catchup-2026-12-0x-huong-view.sql`.
   Áp DDL lên Supabase cần lời riêng của Mạnh (Hỏi-2). Trước khi áp, câu cloud của `/ops/deals` không đọc bốn cột (rơi về
   câu cloud khi 42703 như hôm nay) và bộ lọc ẩn bốn ô kèm một dòng «Lọc theo hướng, view, nội thất, pháp lý chỉ có ở máy
   thu cho tới khi cloud có cột».

## 4. Đường đo

`pipeline/scripts/do-phu-dac-diem.mjs` (chỉ đọc): đếm theo nguồn × loại × kind số tin có giá trị ở cột mới, đặt cạnh câu đếm
độc lập từ payload/chữ (§2), in lệch. Dùng cho AC-9 trên bản chép và cho lệnh kiểm sau khi áp lên máy thu.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: `/ops/deals` → thanh lọc (Bán/Thuê, Vị trí, Loại hình, **Hướng · View · Nội thất · Pháp lý**) → chọn một giá trị →
  bảng tải lại theo trang ở máy chủ, URL mang tham số (`direction`, `view`, `furnished`, `legal` — tiếng Anh như `location`, `type`) → mở căn như cũ.
- Biên: ô lọc hiện «Có giá trị x / y tin» của phạm vi đang chọn (kind + vị trí + loại hình); khi đang lọc, dưới thanh có dòng
  «Đang ẩn N tin chưa có <trường>» — không che phần thiếu (ngưỡng CHẾT của ô cơ hội). Giá trị có 0 tin vẫn hiện, mờ, đếm 0.
  Số cạnh từng lựa chọn = số căn danh sách hiện khi chọn, theo tab đang mở và các ô lọc khác đang bật (Mạnh 03/12).
- Lỗi & quay lại: lỗi đọc → khung lỗi có sẵn của trang (`DealsBoLocKhiLoi`) giữ bốn tham số mới; «Xoá bộ lọc» xoá cả bốn.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| `/ops/deals` (chế độ theo trang) | Thu danh sách Căn giá tốt theo điều kiện người vận hành chọn | thanh bên Ops / sheet căn |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-deals-loc-tai | /ops/deals | Skeleton bảng có sẵn (`deal-skeleton.tsx`); bốn ô lọc giữ giá trị đang chọn | chờ |
| ST-deals-loc-rong | /ops/deals | Empty state có sẵn + «Không căn nào khớp hướng/view/nội thất/pháp lý đã chọn» + nút «Xoá bộ lọc» | xoá bộ lọc |
| ST-deals-loc-loi | /ops/deals | Khung lỗi có sẵn + Thử lại; thanh lọc khi lỗi giữ bốn tham số | thử lại |
| ST-deals-loc-phu | /ops/deals | Trong mỗi ô: «Có giá trị x / y tin»; khi lọc: «Đang ẩn N tin chưa có …» | đọc độ phủ, đổi lọc |
| ST-deals-loc-cloud-thieu | /ops/deals (cloud chưa có cột) | Không hiện bốn ô; `Alert` dòng «… chỉ có ở máy thu cho tới khi cloud có cột» | không |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Mỗi ô chọn một giá trị (View: một mã; tin có nhiều view khớp khi mảng chứa mã). Đổi kind (Bán/Thuê) giữ bốn ô; đổi trang về 1.
- 390 px: thanh lọc tối đa ba dòng ô chọn (dòng chữ không đếm), không cuộn ngang; bốn ô đặc điểm xếp lưới hai cột. Tên vị trí
  dài cắt bằng «…» trong nút, mở ô thấy «Đang chọn: <đủ tên>» (Mạnh 03/12).
- Sheet căn có bốn dòng Hướng, View, Nội thất, Pháp lý (Mạnh 03/12).

### 5. Xuất xứ component

| Component | Nấc | Vì sao |
|---|---|---|
| `Select` (`components/ui`) | dùng | cùng ô «Loại hình» đang có |
| `Alert` (`components/reui`) | dùng | dòng «chỉ ở máy thu» |
| Dòng «Đang ẩn N tin» | ghép | `text-xs text-muted-foreground`, không component mới |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: màn đã là bảng + sheet chi tiết (CG3, CG17); việc này chỉ thêm điều kiện lọc vào thanh có sẵn — không tra mẫu.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | người vận hành (vai ops trở lên) |
| Việc chính | thu hẹp Căn giá tốt theo thông số căn để gọi chào hoặc ghép nhu cầu |
| Tần suất | mỗi ngày nhiều lần |
| Số bản ghi | hàng trăm trở lên |
| Thiết bị | máy tính · điện thoại |
<!-- UX-SPEC-TEMPLATE>>> -->

## 5. Câu hỏi ở Cổng Phạm vi

- **Hỏi-1** Nhãn năm mã pháp lý S06 (1, 2, 4, 5, 6). Khuyến nghị: LL nhờ phiên ZT đọc nhãn hiển thị của mỗi mã trên 3 tin
  nguồn (một tin HỎI, ~15 phút làn ZCode), ghi vào `mappings.yaml`; tới khi có nhãn, phát biểu pháp lý từ trường nguồn chưa
  ghi (chỉ phát biểu từ chữ). Lối khác: suy nhãn từ chữ bài (§2) — rẻ nhưng sai nhãn thì bộ lọc nói sai pháp lý.
- **Hỏi-3** View (và nội thất, pháp lý từ chữ) đọc bằng luật xác định ở vòng này hay bằng ba model được phép như ô cơ hội ghi?
  Ước phủ trên bản chép: chữ «view» có ở 4.144/12.663 tin căn hộ bán S06 (33%) và 2.028/4.443 tin bán S03 (46%) — trần của cả
  hai lối; luật bắt tên view (hồ, sông, công viên…) ở 1.000/4.443 tin bán S03 (22,5%), còn «view đẹp» không tên vào `other`.
  Khuyến nghị: luật xác định (rẻ, kịp mốc 10/12, vào cột ngay vì tier `observed`), đo ở AC-9 — dưới 20% thì mở vòng model.
  Lối khác: model ngay — phủ cách nói lạ, nhưng thêm chi phí gọi, phát biểu là suy luận nên cần đường duyệt để vào cột, trễ mốc.
- **Hỏi-4** Bỏ bản bấm được trước Cổng Phạm vi (design-pass)? Khuyến nghị: bỏ — chỉ thêm bốn ô vào thanh lọc có sẵn; E8 viết
  trước tiêu chí bố cục (390 px: thanh lọc ≤ 3 dòng, chữ ô không cắt). Lối khác: dựng bản bấm được trên DB của lượt trước khi
  duyệt (~1–2 giờ M5 đang tải cao) — duyệt bố cục bằng mắt nhưng chậm cổng của hàng mốc.
- **Hỏi-2** (khó đảo — cam kết ra ngoài kho) Áp DDL bốn cột lên Supabase và mở `CLOUD_ALLOW` sau Cổng Bằng chứng. Khuyến nghị:
  có, cùng lượt áp máy thu; lối khác: chỉ máy thu — người vận hành từ xa không lọc được.

## 6. Ngoài phạm vi

View bằng model (đọc chữ S03 bằng ba model được phép) — vòng sau nếu bộ luật xác định phủ dưới ngưỡng; hiện bốn thông số
trên cổng Invest (hàng khác của MS5c); chế độ lọc phía trình duyệt cũ `DealsGrid` (chỉ chạy khi thiếu bảng xếp hạng).
