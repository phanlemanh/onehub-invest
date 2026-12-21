# DO2 đo Một Căn Nhà — thiết kế

Hàng DO2 (`docs/plan/lo-trinh.json`), mốc MSD3 «vòng đêm». Ô Cổng Đáng: Mạnh «build DO2 BT9» (20/12). Hàng phục vụ thước
khép của MSD3 «lặp căn trong danh sách giá tốt»: DO2 tạo số «tách nhầm, gộp nhầm» và độ đúng gắn căn chạy mỗi ngày.

## Hiện trạng đo được (DB máy thu, 20/12, câu chỉ đọc)

| Ô | Số | Ai đọc phía sau |
|---|---|---|
| Tin sống gắn tới căn · trục · toà (`offer_registry_link.muc`) | 80 · 990 · 4.801 (đều S03) | mẫu soát gắn đúng (AC-1, AC-3) |
| Tin gắn phân khu · dự án | 2.367 · 28.723 | ngoài mẫu gắn đúng (mức căn, trục, toà theo câu giao) |
| Cặp tin cùng toà, cùng loại tin, diện tích ±1 m², cùng phòng ngủ, giá ±3 %, không cùng căn | 7.791 cặp · 93 toà · 1.012 cặp cùng SĐT | đếm nghi tách (AC-4, AC-5) |
| Cặp ví dụ `offer_3cbed8a9ffbec502` / `offer_33cd107365c787fc` | cùng toà OP1, 64,6 m², 2 PN, 3,57 tỷ, cùng băm SĐT, cả hai chỉ gắn toà | ca bắt buộc của `bat_khi` (AC-5) |
| Căn có ≥ 2 tin | 10 căn · 34 tin | thẻ nghi gộp (AC-4, AC-5) |
| Tin ghi nhận rời chào (`offer_status` ≠ active) | 0 — hàm `ghi_khong_thay_lai` (085) chưa có trên DB máy thu | độ trễ ngừng rao (AC-6) |
| Tin sống không thấy lại quá 21 ngày | S06 85.314 (đo 21/12 theo lần thu cuối; tính theo giờ đăng là 152.855) · S03 7.932 · S05 30 | tồn đọng ngừng rao (AC-6) |

Hai sự thật định hướng thiết kế: (1) tin S03 gắn danh bạ qua `offer_registry_link`, không qua `properties` (bảng cụm S06);
(2) thước tách nhầm của GT4 chỉ đo trong cùng người đăng, nên DO2 phải tự đếm cặp nghi tách ở mức toà. Cặp ví dụ cùng SĐT
nên điều kiện «khác người đăng» bị bỏ: tách nhầm là hai tin của cùng một căn thật mà Một Căn Nhà không nối về một căn.

## Cách làm

Một tệp mã `pipeline/do-mot-can-nha.mjs` (hàm thuần + lệnh), gọi từ `pipeline/do-hang-ngay.mjs --write` như DA14 đã gọi
`mucGan` — bước đêm `do-hang-ngay` của `scripts/cloud-sync.sh` chạy luôn DO2 mà không sửa tệp ấy. Mọi số tính sẵn ở pipeline
(luật 10), ghi `dq_check_results` (đã có trong FILL của sync-cloud), React chỉ đọc.

### Bốn dòng đo (mỗi ngày giờ VN, `detail.ngay`; số theo tuần ISO này và tuần trước)

| check_name | entity | Số |
|---|---|---|
| `do2-gan-dung` | `can` · `truc` · `toa` | n soát, đúng, tỉ lệ, Wilson 95 %, chênh, `co_y_nghia`, `nguong_phat_hien` |
| `do2-tach-nham` | `tat-ca` | cặp nghi tách hôm nay; thẻ đã duyệt tuần này/tuần trước; «Cùng căn» k/n, Wilson, chênh |
| `do2-gop-nham` | `tat-ca` | căn ≥ 2 tin, cặp cùng căn; thẻ đã duyệt; «Khác căn» k/n, Wilson; số tuần của GT4 (`gt4-gom-mu` `gop-nham`, tầng bài) chép kèm nguồn |
| `do2-tre-ngung-rao` | mã nguồn S0x | tin ghi nhận rời chào trong tuần: n, p50/p90 ngày từ lần thấy cuối; tồn đọng: tin sống quá N ngày chưa ghi nhận, n, p50/p90 tuổi; cờ `luat_v6` (`co` · `chua-ap`) |

Wilson, tuần ISO, `phanRa`, `chanLo`, `gopOCam` dùng lại từ `pipeline/lib/do-hang-ngay.mjs` (không chép). Chuẩn hoá tên toà,
trục dùng `chuanTen`, `chuanTruc` của `pipeline/lib/ghep-tin-truc-can.mjs` (cùng luật chấm PL36).

### Mẫu soát cặp tin–căn (gắn đúng) — dùng chung màn soát với DO1

Mỗi ngày D chọn tối đa 8 tin S03 sống: căn ≤ 2, trục ≤ 3, toà phần còn lại, thứ tự tất định `md5(offer_id || D)`, bỏ tin đã có
thẻ. Ghi `eval_label_items` lát `do2-tin-can`, `ref_id` = bài đầu của tin, `stratum` = D, `draft` theo khuôn DO1:
`{hien:"gan-can", cach_doc:{"gan-can":{trang_thai:"co", o:{building, stack, floor}}}, offer_id, muc}` — giá trị là tên toà, mã trục,
tầng mà máy gắn. Màn `/ops/labels?lat=do2-tin-can` chỉ hiện Toà, Trục, Tầng, điền sẵn nháp (ngoại lệ có tên như `hai-khu-truc`,
«máy nháp, Mạnh feedback» theo ghi chú hàng). Luật đúng theo mức: toà đúng khi tên toà người ghi khớp; trục đúng khi toà (nếu
người ghi) và trục khớp; căn đúng khi toà, trục, tầng khớp. Người để trống trục mà máy gắn trục là sai (máy gắn quá chữ bài).

### Thẻ cặp nghi tách, nghi gộp — thước của GT4

Mỗi ngày tối đa 4 thẻ `review_queue` loại `data_quality`, mã `gom:do2-<tuần>:<offerA>|<offerB>`, evidence khuôn `GomEvidence`
(`phia` = `do2-nghi-tach` · `do2-nghi-gop`, hai bản chữ đã che SĐT, URL). Thẻ hiện bằng `GomCard` sẵn có (nút Cùng căn · Khác căn ·
Không biết); `review-card-gom.tsx` thêm nhãn hai `phia` mới. Tiền tố `gom:do2-` không khớp `gom:<tuần>:` nên không lẫn vào số
thẻ của GT4. Nghi tách (≤ 2/ngày) rút từ cặp nghi tách; nghi gộp (≤ 2/ngày) rút từ cặp cùng căn. Quyết chỉ ghi vào thẻ (luật 7);
DO2 không đổi khoá gộp, không nối căn.

### Lát

Mọi nhóm số có `lat` theo thị trường, phường/xã, dự án, toà; số gắn tới trục có thêm chiều `truc`. Ô chưa gắn: `chua-gan`
(tin không gắn tới mức ấy). Tối đa 30 ô + `khac`; tổng mỗi chiều bằng tổng chung (bộ tự soát, lệch thì dòng `fail`).
Thẻ cặp lát theo tin A.

### Mặt `/ops/quality`

Khối «Một Căn Nhà» dưới «Làm giàu»: bảng bốn hàng (Gắn đúng theo mức · Tách nhầm · Gộp nhầm · Độ trễ ngừng rao) cột tuần này,
tuần trước, n, Wilson, dấu «chênh có ý nghĩa»; lát theo `?lat-do=` chung; lát Toà có bảng phụ theo trục. Loader
`app/src/lib/ops/quality-mot-can-nha.ts`; `dq-checks.ts` bỏ `do2-*` khỏi bảng chung; `dq-labels.ts` thêm nhãn.

## Đặc tả UX

<!-- <<<UX-SPEC-TEMPLATE -->
### 1. Luồng

- Suôn sẻ: `/ops/quality` → cuộn tới khối «Một Căn Nhà» → đọc bốn hàng tuần này so tuần trước → chọn lát (Phường/xã, Dự án,
  Toà) → đọc ô (điểm ra: bấm «Soát mẫu» tới `/ops/labels?lat=do2-tin-can` hay «Duyệt thẻ cặp» tới `/ops/review`).
- Biên: tuần chưa có thẻ soát → hàng hiện «chưa soát» kèm đường soát, không hiện 0 %; luật ngừng rao chưa áp → hàng độ trễ hiện
  tồn đọng và cảnh báo «luật ngừng rao chưa chạy».
- Lỗi & quay lại: đọc bảng kiểm lỗi → Alert trong khối + «Thử lại»; phần còn lại của trang vẫn đứng (RegionError).

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| /ops/quality khối «Một Căn Nhà» | xem độ đúng Một Căn Nhà tuần này so tuần trước, theo lát | thanh bên Chất lượng / `/ops/labels`, `/ops/review` |
| /ops/labels lát `do2-tin-can` | sửa nháp toà, trục, tầng máy gắn cho một tin | khối «Một Căn Nhà» / bài kế |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-mot-can-nha-loading | /ops/quality | Skeleton hai khung, aria «Đang tải số Một Căn Nhà» | chờ |
| ST-mot-can-nha-empty | /ops/quality | Empty «Chưa có số đo Một Căn Nhà» + lệnh `node pipeline/do-hang-ngay.mjs --write` | chạy lệnh ở máy thu |
| ST-mot-can-nha-chua-soat | /ops/quality | ô tỉ lệ «chưa soát», kèm liên kết soát | soát mẫu / duyệt thẻ |
| ST-mot-can-nha-luat-v6 | /ops/quality | Alert warning «Luật ngừng rao chưa chạy trên máy thu — chỉ có tồn đọng» | báo giám sát |
| ST-mot-can-nha-ready | /ops/quality | bảng bốn hàng + bảng lát (+ bảng trục khi lát Toà) | chọn lát |
| ST-mot-can-nha-error | /ops/quality | Alert destructive + «Thử lại» | thử lại |
| ST-labels-do2-nhap | /ops/labels | ba ô Toà, Trục, Tầng điền sẵn, huy hiệu «Nháp máy · gan-can» | sửa rồi lưu |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Lát dùng chung `?lat-do=` với khối «Đo hằng ngày» và «Làm giàu»; không thêm tham số URL mới.
- Số trình `text-sm` tabular; meta `text-xs`; không dùng màu cho trạng thái ngoài Badge/Alert variant.

### 5. Xuất xứ component

| Component | Nấc | Vì sao |
|---|---|---|
| Frame, FramePanel, Tabs, Empty, Skeleton, Alert, Badge (ReUI/shadcn) | dùng | như khối «Làm giàu» |
| bảng số (`Table` shadcn như `lam-giau-bang.tsx`) | ghép | cùng khuôn bảng của DO1, DO3 |
| GomCard | dùng | thẻ «Cùng căn?» của GT4, chỉ thêm nhãn `phia` |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-điều-khiển (dashboard-first)
Căn cứ: luồng hiển nhiên — khối thứ tư cùng loại trên một trang bảng điều khiển đã có (DO1, DA14, DO3, GT4); không tra mẫu.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Người vận hành (Mạnh) |
| Việc chính | xem mỗi sáng Một Căn Nhà có gắn đúng, có tách, gộp nhầm, ngừng rao có trễ không |
| Tần suất | mỗi ngày |
| Số bản ghi | vài chục ô mỗi lát |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->

## Ngoài phạm vi

- Đổi khoá gộp, nối hay tách căn (GT5, gắn căn); áp migration 085 lên máy thu (việc áp riêng, cần lời của chủ kho).
- Bảng `properties` (cụm S06) — không phải căn đã gắn (CONTEXT «Căn nhà»).
- Chấm đạt/đỏ theo đích (báo cáo ngày làm); chiều trục trong bộ chọn lát chung (`LAT_DO`).
