# Phân bố tin theo mức gắn, đo hằng ngày (DA14, gánh DF7) — thiết kế

Hàng DA14 `chi-so-muc-gan` của `docs/plan/lo-trinh.json`, hồ sơ `_acceptance/chi-so-muc-gan/`. Cổng Đáng: Mạnh chốt gói danh bạ dự
án 09/11 («Theo khuyến nghị»), ô `opportunity.md`. Lần đặt lại lộ trình 15/11 gộp DF7 `phuong-that-trong-truong-loi` vào hàng này
(chan_troi: «Không mở riêng: giao cùng DA14»); Cổng Đáng của DF7 Mạnh duyệt 09/11. Hạng T2: không migration, không đổi
`push-ops-facts.mjs` hay `sync-cloud.mjs`.

## 1. Vấn đề

Chỉ số chính của kế hoạch danh bạ dự án là phân bố tin theo **mức gắn** (CONTEXT.md: mức sâu nhất một tin gắn được vào danh bạ —
căn · trục · toà · phân khu · dự án · xã/phường). Hôm nay số này không nằm ở đâu: Dòng chảy dữ liệu có ba số mốc S03 (Khớp toà, Khớp
trục, Gắn căn) nhưng không có phân bố, không theo nguồn × vùng × loại nhà, và không ai được báo khi một ô tụt.

DF7: ô «Có phường» và «đủ trường lõi» của Dòng chảy dữ liệu đếm mọi tin có `area_id`, kể cả tin chỉ gắn tới tỉnh/thành
(`600_data_flow.sql` dòng `with_ward`, khối `COMPLETE`). Phiếu tin trên Dòng chảy hiện tên tỉnh ở dòng «Phường».

## 2. Số đo trên dữ liệu thật (DB máy thu, 01/12, chỉ đọc)

Mỗi tin đang rao (view `sale_offers`) vào đúng một ô — mức sâu nhất; tin `xung_dot` ở bảng gắn không tính là gắn.

| Nguồn | Căn | Trục | Toà | Phân khu | Dự án | Phường | Chỉ tới tỉnh | Chưa có khu vực | Tổng | Ai đọc phía sau |
|---|---|---|---|---|---|---|---|---|---|---|
| S03 | 64 | 589 | 2.908 | 1.666 | 4.943 | 14 | 94 | 477 | 10.755 | bảng «Mức gắn», cảnh báo |
| S05 | 0 | 0 | 0 | 0 | 0 | 13 | 0 | 17 | 30 | bảng (ô nhỏ, không cảnh báo) |
| S06 | 0 | 0 | 0 | 0 | 15.115 | 137.889 | 0 | 2.865 | 155.869 | bảng «Mức gắn», cảnh báo |

- Nguồn của mức: căn, trục từ view `offer_unit` (`muc` = `can`/`truc`, migration 131 + 138); toà, phân khu từ `offer_building`
  (`muc` = `toa`/`vung`, 117 + 131); dự án từ `offer_project` (`status = 'mot_du_an'`, 105); phường khi `areas.region_type =
  'submarket'`; «chỉ tới tỉnh» khi `region_type = 'market'`. `offer_building` có 52 dòng `xung_dot` — không tính.
- Ô (nguồn × vùng × loại nhà) có từ 30 tin: S03 10/14 ô, S06 22/25 ô, S05 0/7 ô.
- DF7 trên cùng dữ liệu: S03 có `area_id` 10.275, có phường thật 10.169 → «Có phường» S03 giảm 106; S05, S06 không đổi.
- Ngoài phạm vi, vì: tin thuê ngắn hạn S01 (bảng `listings`) không có cột nguồn và không đi qua bảng gắn dự án/toà nào; phường của
  nó luôn từ toạ độ nên cột chỉ mang 100% phường. S02, S08 không phải tin hiển thị.

## 3. Định nghĩa

- **Mức của một tin** = mức sâu nhất theo thứ tự căn > trục > toà > phân khu > dự án > phường > chỉ tới tỉnh > chưa có khu vực.
- **Tỉ lệ cộng dồn** của mức X trong một ô = số tin có mức X hoặc sâu hơn / số tin của ô. Tin đi từ toà xuống trục không làm tỉ lệ
  cộng dồn nào giảm.
- **Vùng** = thị trường (tỉnh/thành) của khu vực tin: `areas.id` khi `region_type = 'market'`, ngược lại `parent_id`; không khu vực
  → `chua-ro`. **Loại nhà** = `sale_offers.property_type` (`unknown` hiện «Chưa rõ loại»).
- **Cảnh báo** đặt trên ô nhỏ nhất (nguồn × vùng × loại nhà) và trên từng tỉ lệ cộng dồn của sáu mức: hôm nay thấp hơn trung bình các
  ngày có số trong bảy ngày trước (D−7…D−1) từ 5 điểm phần trăm trở lên (ghi_chu của hàng: «giảm 5 điểm % so với trung bình 7 ngày»).
  Không cảnh báo khi ô hôm nay dưới 30 tin hoặc có dưới 3 ngày lịch sử (Hỏi-2); ô đó mang lý do `o-nho` / `chua-du-ngay`.
- **Lệch cơ cấu không bật đỏ**: hai cơ chế — tỉ lệ cộng dồn (tin xuống mức sâu hơn không là tụt) và cảnh báo chỉ ở ô nhỏ nhất (đổi
  cơ cấu nguồn, vùng hay loại nhà không kéo ô nào tụt). Dòng gộp (cả vùng, cả loại) hiện số nhưng không mang cảnh báo của riêng nó.

## 4. Lưu và ghi

- `pipeline/do-hang-ngay.mjs` thêm một bước: `mucGan(client, ngay)` (lõi thuần ở `pipeline/lib/muc-gan.mjs`) ghi đúng một dòng
  `dq_check_results` mỗi ngày VN: `check_name = 'do1-muc-gan'`, `entity = 'tat-ca'`, `status` = `pass` (không cảnh báo) hay `warn`
  (có cảnh báo). Tên `do1-*` để `gomDo1` đọc như bốn nhóm DO1, bảng chung của `/ops/quality` đã loại `do1-%`, và dòng lên cloud qua
  `FILL` có sẵn của `sync-cloud.mjs` — không đổi tệp nào của đường cloud.
- `detail`: `ngay`; `muc` (thứ tự tám ô); `o` — mỗi ô nhỏ nhất `{nguon, vung, loai, tong, n: [8 số]}`; `gop` — dòng gộp
  `(nguon, *, *)`, `(nguon, vung, *)`, `(nguon, *, loai)` cùng khuôn; `canh_bao` — `{nguon, vung, loai, muc, hom_nay, tb7, giam,
  so_ngay}`; `bo_qua` — số ô theo lý do `o-nho`/`chua-du-ngay`; `nguong` — `{diem: 5, tin_toi_thieu: 30, ngay_toi_thieu: 3}`.
  Phần trăm làm tròn một chữ số. Mọi chuỗi là mã (nguồn S0x, id thị trường, mã loại) — đi qua `chanLo` như mọi dòng DO1.
- Lịch sử: đọc các dòng `do1-muc-gan` có `detail.ngay` trong D−7…D−1 ngay trong giao dịch của lượt; lượt chạy hằng giờ (`cloud-sync-do.sh`)
  xoá và ghi lại dòng của ngày D, nên số của ngày đã qua là số của lượt cuối ngày đó (nếp DO1, SM1).
- Số tính ở pipeline (luật 10); app chỉ đọc `o`, `gop`, `canh_bao`.

## 5. Phường thật (DF7)

- `600_data_flow.sql`: `muc` thêm `a.region_type = 'submarket' AS co_phuong`; `with_ward` và khối `COMPLETE` đếm `co_phuong` thay
  `area_id IS NOT NULL`. Ô «Có phường» và «đủ trường lõi» trên `/ops/data-flow` vì thế chỉ nhận khu cấp phường.
- `app/src/lib/data-flow-queries.ts` (`recordsSql`): `ward` chỉ lấy tên khi `region_type = 'submarket'`; `market` lấy chính khu khi khu là
  thị trường. Phiếu tin không còn hiện tên tỉnh ở dòng «Phường», và `levelOf` (`data-level.ts`) xếp tin chỉ tới tỉnh vào B0.
- Bậc B1 «đủ trường lõi» của thang bậc dữ liệu (`offer_core_complete`, migration 056; `data_level_units()`, 087/105) và cờ `area_id` của
  `CORE_SQL` trong DO1 cùng luật cũ. Sửa chúng cần migration mới (hạng T3) — Hỏi-1.

## 6. Màn

`/ops/quality`, ngay dưới khối «Đo hằng ngày»: khung «Mức gắn» (Frame của ReUI).

- Hàng chọn nguồn (Tabs S03 · S05 · S06, tham số `?muc-gan=`), hàng chọn loại nhà (Tabs «Tất cả loại» và từng loại có trong nguồn).
- Bảng (Table của shadcn): dòng đầu «Mọi vùng» (dòng gộp), rồi từng vùng xếp theo số tin giảm dần; cột Tin · Căn · Trục · Toà · Phân
  khu · Dự án · Phường · Chỉ tới tỉnh · Chưa có khu vực. Ô hiện phần trăm theo mức sâu nhất, số tin ở dòng phụ `text-xs`.
- Cảnh báo: Alert `warning` trên bảng liệt kê ô tụt («S06 · Hà Nội · Căn hộ — Dự án trở lên 41,2% (trung bình 7 ngày 47,0%, −5,8 điểm)»); ô của
  vùng có cảnh báo mang Badge `warning-light`. Chưa đủ ba ngày lịch sử: Alert `info` một dòng.
- Trống: Empty có lệnh chạy tay; đang tải: Skeleton; lỗi đọc: Alert `destructive` có nút Thử lại.
- Chữ: nhãn mức lấy từ CONTEXT.md (Căn, Trục, Toà, Phân khu, Dự án, Phường); thêm thuật ngữ «Chỉ tới tỉnh» và «Tỉ lệ cộng dồn» vào
  CONTEXT.md cùng commit.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: mở `/ops/quality` → cuộn tới «Mức gắn» → chọn nguồn → (tuỳ) chọn loại nhà → đọc cảnh báo trên bảng (điểm ra: cùng trang)
- Biên: chưa có dòng `do1-muc-gan` nào; mới có 1–2 ngày (chưa cảnh báo); nguồn không có tin loại đang chọn; ô dưới 30 tin
- Lỗi & quay lại: đọc DB lỗi → Alert có nút Thử lại ngay trong khung; khối DO1 khác không bị ảnh hưởng

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| /ops/quality — khung «Mức gắn» | thấy phân bố tin theo mức gắn và ô nào tụt | thanh bên Ops «Chất lượng» / cùng trang |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-muc-gan-loading | /ops/quality | Skeleton hai hàng Tabs + bảng | chờ |
| ST-muc-gan-empty | /ops/quality | Empty «Chưa có số mức gắn» + lệnh `node pipeline/do-hang-ngay.mjs --write` | chạy lệnh ở máy thu |
| ST-muc-gan-error | /ops/quality | Alert destructive «Không đọc được số mức gắn» + nút Thử lại | bấm Thử lại |
| ST-muc-gan-chua-du-ngay | /ops/quality | bảng + Alert info «Cảnh báo bật khi có đủ 3 ngày số» | đọc bảng |
| ST-muc-gan-canh-bao | /ops/quality | Alert warning liệt kê ô tụt + Badge warning-light ở dòng vùng | mở dòng vùng, xem lý do |
| ST-muc-gan-du | /ops/quality | bảng vùng × tám mức, không cảnh báo | đọc |
| ST-muc-gan-loai-trong | /ops/quality | Empty nhỏ «Nguồn này không có tin loại đã chọn» + nút «Tất cả loại» | bấm «Tất cả loại» |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Hai Tabs ghi tham số URL (`?muc-gan=S06&muc-gan-loai=apartment`), tải lại giữ lựa chọn; khổ 375 px bảng cuộn ngang trong khung

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Frame, Alert, Badge (ReUI) | dùng | khung và trạng thái chuẩn của khối DO1 |
| Tabs, Table, Skeleton, Empty (shadcn) | dùng | cùng bộ với bảng lát DO1 |
| BangMucGan | ghép | bảng vùng × mức ghép từ Table, như `BangLat` |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-điều-khiển (dashboard-first)
Căn cứ: khung nằm trong trang đo `/ops/quality` đã là bảng điều khiển; cùng khuôn bảng lát của khối DO1 ngay trên — một khuôn khả dĩ, không tra mẫu ngoài

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Người vận hành |
| Việc chính | Xem phân bố tin theo mức gắn mỗi ngày và biết ô nào tụt |
| Tần suất | mỗi ngày |
| Số bản ghi | vài chục |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

## 7. Ngoài phạm vi

- Sửa bậc B1 của thang bậc và `CORE_SQL` (cần migration) — Hỏi-1, khuyến nghị tách hàng.
- Dựng lại số các ngày trước (bảng gắn chỉ giữ trạng thái hiện tại).
- Thuê ngắn hạn S01 (§2).
- Gửi cảnh báo ra kênh ngoài Ops (tin nhắn, email).
