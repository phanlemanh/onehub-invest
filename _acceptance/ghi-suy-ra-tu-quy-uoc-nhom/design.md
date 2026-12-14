# GCQ2 ghi-suy-ra-tu-quy-uoc-nhom — thiết kế

Hàng GCQ2 (`docs/plan/lo-trinh.json`), mốc MS3 «S03 tới toà 09/12». Đứng trên GCQ1 `quy-uoc-nhom-do-theo-nhom` (đã duyệt Cổng
1.5, chưa có mã — chờ PL18) và DA2 `truong-du-an-tren-tin` (đã ký). Ô cơ hội: `opportunity.md`.

## 1. Việc còn lại sau khi soát vật đã có (02/12)

Câu giao nói ba thứ: dự án, phân khu, toà. Soát kho và DB máy thu:

- **Dự án, phân khu từ nhóm đã có.** TG2 `dong-dau-dia-chi-luc-nap` (đã ký) đóng dấu thẻ địa chỉ nhóm đã duyệt lên tin S03 lúc
  nạp: `project_node_id` và `subzone_node_id` tầng `inferred`, rule `dia-chi-the-nhom`, chữ bài thắng ở dự án, thẻ đổi bản thì
  rút (`pipeline/lib/dia-chi-the-nhom.mjs`). DB máy thu 02/12: 135.134 phát biểu dự án, 3.887 phân khu của rule này. Thẻ địa
  chỉ là quy ước nhóm cho dự án, phân khu (GCQ1 Out of scope: «Dự án, phường, phân khu, bán/thuê theo nhóm — thẻ địa chỉ nhóm»).
- **Toà từ nhóm chưa có.** GCQ1 giữ bí danh toà (`bi_danh_toa[] {viet, toa}`) cho từng thẻ, bật theo (nhóm × trường) khi đạt
  ngưỡng, nhưng ghi vào tin là việc của GCQ2 (GCQ1 Out of scope dòng một).
- **Giá, tầng của quy ước GCQ1.** Giá không có trục phát biểu (`price_vnd` không nằm trong `assertion_field`, transform ghi
  thẳng); che tầng không đo được (20/420 nhãn tầng, GCQ1 §2: luôn `thieu_mau`). → Hỏi-1.

Vì vậy vòng này: **toà từ quy ước GCQ1 đã bật → phát biểu suy ra trên tin**.

## 2. Bảng phủ ca (đếm DB máy thu 02/12, chỉ đọc)

Tin S03 căn hộ đang rao: 9.980. View `offer_building` (117/131) gắn 3.648 tin mức toà, 1.702 mức vùng, 53 xung đột, 4.577 chưa gắn.

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Tin căn hộ có thẻ địa chỉ đã duyệt, chưa toà/vùng | chữ bài không khối (`block_raw`) | 3.559 | ứng viên chính (chữ im) |
| | chữ bài có khối mà ghép toà không ra | 741 | lớp chữ viết riêng (bí danh) |
| Tin có thẻ, chỉ mức vùng | | 1.702 | quy ước nâng lên toà nếu toà thuộc vùng ấy |
| Tin có thẻ, đã có toà | | 3.648 | không đụng (chữ bài thắng) |
| Tin không thẻ, chưa toà | | 277 | ngoài phạm vi: không có quy ước nhóm |
| Theo thẻ (chưa toà/vùng · chỉ vùng · có toà) | TN-011 | 906 · 382 · 609 | bật toà khả dĩ (GCQ1 §2) |
| | TN-026 | 695 · 270 · 463 | bật toà khả dĩ |
| | TN-012 | 281 · 68 · 636 | nhóm duy nhất ≥ 73 nhãn toà |
| | TN-007 · TN-001 · TN-008 · TN-010 | 616 · 315 · 262 · 122 chưa toà/vùng | ít bài quy ước đổi, khó bật |
| Trạng thái trường toà (GCQ1) | `dat` · `duoi_nguong` · `thieu_mau` · `chua_do` · phiên bản mới | ma trận viết trước | AC-1, AC-3 |
| Toà đích | đang hoạt động · đã nghỉ · ngoài danh bạ dự án thẻ | ma trận | AC-1 |
| Bí danh | khớp một toà · khớp hai toà · không khớp · bài khớp ngoại lệ | ma trận | AC-1 |
| Môi trường | DB chưa có bảng quy ước (GCQ1) · chưa áp migration vòng này · đã áp | ca test | AC-7 |

Cận trên số tin đổi: 3.559 + 741 + 1.702 = 6.002 tin; thực tế chỉ phần thuộc nhóm có trường toà `dat` — ước TN-011, TN-026,
TN-012 (≈ 1.880 tin chưa toà/vùng + 720 chỉ vùng). Đó là con số trên màn của hàng: ô Định vị toà S03 (`offer_building.muc =
'toa'`) từ 3.648 lên.

## 3. Quyết định thiết kế

- **D1 — Phạm vi trường (Hỏi-1).** Khuyến nghị: chỉ toà. Dự án, phân khu đã do TG2 ghi từ thẻ địa chỉ; giá cần trục phát biểu
  mới (RESO `ListPrice` trên `field_assertions`, đổi transform) — hàng riêng; tầng chưa bao giờ bật được với nhãn hiện có. Lối
  khác: thêm tầng (`floor_band`) ngay — mã chết tới khi có nhãn tầng, thêm một trục ma trận.
- **D2 — Nơi ghi.** `field_assertions`, resource `Property`, field `universal_property_id` (UPI toà, khuôn PL20 117),
  `evidence_tier = inferred`, `method = e1_rule`, rule `quy-uoc-nhom-toa`, `method_version = quy-uoc-nhom-toa@1`. `evidence`:
  `{the: card_code, version, content_hash, viet}` — không khoá nhóm, không tên nhóm (tầng A). Không ghi cột chuẩn.
- **D3 — Chữ bài thắng.** Tin (theo post) đã có phát biểu toà hay vùng của bốn rule ghép toà (`ghep-toa-cot`, `-cot-chuan`,
  `-chu-model`, `-model`) → không ghi. Chữ bài đến muộn (lượt sau ghép toà ra) → phát biểu quy ước rút, lý do `chu-bai-thang`.
  Thêm vào view `offer_building`: rule quy ước chỉ tính cho tin không có phát biểu ghép toà nào — rào thứ hai, không phải đường
  thứ nhất. Căn cứ: câu giao «chữ bài nói khác thì chữ bài thắng».
- **D4 — Tin chỉ mức vùng.** Ghi toà từ quy ước chỉ khi toà ấy nằm trong vùng đã gắn (chuỗi `asset_nodes`), không thì không ghi
  (lý do `trai-vung`). Căn cứ: chữ bài thắng — vùng đọc từ chữ bài.
- **D5 — Bật, tắt, rút.** Đọc phiên bản mới nhất của quy ước GCQ1 và trạng thái trường toà. Ghi chỉ khi `dat`. Mọi trạng thái
  khác (`chua_do`, `duoi_nguong`, `thieu_mau`, thẻ bác hay nghỉ; quy ước chỉ thêm nên không có ca «bị xoá») → rút mọi phát biểu `quy-uoc-nhom-toa` của thẻ ấy, lý
  do `tat-quy-uoc`. Phiên bản lên → phát biểu của phiên bản cũ rút (`doi-phien-ban`), phiên bản mới ghi khi đo đạt. Chạy lại cùng
  đầu vào → 0 dòng mới.
- **D6 — Khớp bí danh.** Dùng hàm thuần `apQuyUoc` của GCQ1 (một nguồn), chỉ lấy kết quả trường toà; ngoại lệ, chuẩn hoá do GCQ1
  quyết. Bí danh khớp hai toà → không ghi (`mo-ho`). Toà đích phải `buildings.status = 'active'`.
- **D7 — Chạy ở đâu.** Bước mới trong `transform-zalo.mjs`, NGAY SAU bước ghép toà PL20 (`buocGhepToa`), giao dịch riêng, khoá tư
  vấn `quy-uoc-nhom-toa`, không bao giờ ném (lỗi thành một dòng `JOB WARN`). DB thiếu bảng quy ước GCQ1 hay chưa áp migration vòng
  này → in một dòng «bỏ qua», không lỗi. Khuôn: bước ghép toà và đóng dấu thẻ.
- **D8 — Migration.** Một migration: `offer_building` nhận rule `quy-uoc-nhom-toa` theo D3. Số do giám sát cấp ở S3 → hạng T3.
  `field_assertions`, `offer_building` chỉ ở máy thu (như 117). Nhưng từ VT1 (148), `offer_registry_link` đọc `offer_building` và
  `sync-cloud` chép nó lên cloud, nên **toà do GCQ2 suy ra sẽ lên cloud** ở lượt đồng bộ kế tiếp. GCQ2 không đổi đường ấy.
- **D9 — Bậc B2.** Bậc Định vị (105 `offer_project`) đọc dự án, không đọc toà; vòng này không đổi nó. Nhóm chưa bật không có
  phát biểu nên không tự nhiên vào bậc nào — ca AC-4 khoá điều đó.
- **D10 — Ngưỡng (Hỏi-2).** Khuyến nghị: `dat` của GCQ1 (cận dưới Wilson ≥ 0,80) VÀ tỉ lệ điểm `n_dung / n_doi` ≥ 0,95 — đúng chữ
  «≥ 95%» của lộ trình. Ở n ≈ 30 hai điều kiện trùng nhau (29/30); ở n lớn, cận dưới 0,80 chỉ đòi khoảng 85–87%, nên điều kiện
  thứ hai mới giữ lời 95%. Lối khác: chỉ `dat` của GCQ1 — một nguồn ngưỡng, nhưng nhóm nhiều nhãn bật ở 87%.
- **D11 — Dự án từ thẻ ngoài ngưỡng (Hỏi-3).** TG2 ghi dự án, phân khu cho mọi nhóm có thẻ đã duyệt, không qua ngưỡng quy ước;
  «không tính B2 cho nhóm chưa bật» vì vậy chỉ giữ được ở phần toà. Khuyến nghị: giữ TG2 như đã ký — thẻ do người duyệt từng
  thẻ là cơ chế bật của dự án, phân khu; ngưỡng đo trên nhãn là cơ chế bật của toà. Lối khác: mở hàng chuyển TG2 sang ngưỡng.

## 4. Phụ thuộc

Toàn bộ mã đọc bảng quy ước và `apQuyUoc` của GCQ1. GCQ1 chưa có mã (chờ PL18, đã báo giám sát 02/12). Phần làm được trước:
thiết kế, hợp đồng, evals, migration view, bộ rút/ghi viết trên giao diện GCQ1 đã khai trong kế hoạch GCQ1 (Task Interfaces).
Thứ tự gộp: GCQ1 → GCQ2.

## 5. Thành phần

| Tệp | Việc |
|---|---|
| `db/migrations/NNN_offer_building_quy_uoc.sql` | view nhận rule quy ước, xếp sau ghép toà |
| `pipeline/lib/toa-quy-uoc-nhom.mjs` | hàm thuần `toaTuQuyUoc` (quyết ghi/không + lý do), bộ đọc, bộ ghi + rút |
| `pipeline/transform-zalo.mjs` | gọi bước sau `buocGhepToa` |
| `pipeline/scripts/toa-quy-uoc-db.sh`, `pipeline/scripts/toa-quy-uoc-do.mjs` | đo trên bản chép (AC-9) |
| `pipeline/tests/toa-quy-uoc-nhom*.test.mjs`, `*.itest.mjs` | thước |
| `pipeline/mappings.yaml` | dòng rule mới (nếu sổ rule đòi) |

Không chạm: cột chuẩn, `dia-chi-the-nhom` (TG2), mã và danh sách bảng của đường cloud, app. Dữ liệu suy ra vẫn theo đường có sẵn
`offer_registry_link` lên cloud (D8).

## Đặc tả UX

Không có — hàng không chạm giao diện (entry `bỏ đặc-tả-UX` trong sổ). Con số hiện ở ô Định vị toà sẵn có.
