# NK2 thước vận hành nguồn kho — thiết kế

Hàng NK2 (`thuoc-van-hanh-nguon-kho`), lát B của ROADMAP §3 mục 58. Hồ sơ: `_acceptance/thuoc-van-hanh-nguon-kho/`.
Ô Cổng Đáng: Mạnh gõ `build` 20/12 ở thẻ khởi tạo đợt `msd-nam-vong`.

## 1. Vấn đề

Nạp S07 và S10 đã ký nhưng bảng nạp có lúc 0 dòng mà không màn nào báo. Sổ nguồn đã khai họ nguồn, nhịp và bảng nạp (NK1,
migration 122), nhưng chưa có thước nào đọc các khai báo ấy để nói «lần thu gần nhất là khi nào, nạp được bao nhiêu dòng, có
co lại không».

## 2. Hướng đã chọn (lối A, giám sát chốt 20/12, mã tin P2-2012-1)

Một dòng `dq_check_results` mỗi nguồn họ kho mỗi ngày VN, tên kiểm `kho-luot-thu`. Không migration, không sửa đường đẩy cloud.

```
source_registry (family='stock', stg_tables)
  └─ pipeline/sql/605_kho_luot_thu.sql   đếm dòng mỗi (bảng nạp × snapshot) vào bảng tạm của phiên
       └─ pipeline/lib/nguon-kho.mjs      gom thành lần thu, tính biến động + cảnh báo (hàm thuần), chặn tầng A, ghi dq
            ↑ gọi cuối pipeline/do-lam-giau.mjs (job đo mỗi giờ; cloud-sync chạy lại khi job giờ chết)
  dq_check_results ── sync-cloud (FILL có sẵn, che tên nguồn) ──► cloud
       └─ app/src/lib/nguon-kho.ts → khối «Nguồn kho» trên /ops/collections (máy thu và cloud) + khoá nguonKho của
          GET /api/v1/ops/collections
```

Khác khuôn ROADMAP mục 58 (bảng riêng `catalog_flow_snapshot`, migration 123, khối `catalogFlow` của push-ops-facts):
bảng `dq_check_results` đã là nơi các bước đo khác (DO1, DO3, SD5, HD11) ghi số gộp và đã lên cloud, nên không cần migration
hay đổi đường đẩy; hàng giữ T2. Giá: cloud thấy số sau lượt sync-cloud kế bước đo giờ (trễ tới khoảng 75 phút), và một dòng
mỗi nguồn mỗi ngày (chạy lại trong ngày ghi đè dòng của ngày đó).

### 2.1 Lần thu và số đếm

- Lần thu = một `snapshot_id` có dòng ở ít nhất một bảng nạp của nguồn; thêm một ca (21/12, sau lượt chấm 4): snapshot MỚI NHẤT của
  nguồn mà không để dòng nào ở mọi bảng nạp cũng là lần thu gần nhất, 0 dòng, nên `co-rut` bật −100%. Ca này nhận nguồn qua
  `airbnb_snapshots.source` có trong `source_registry.source_ids`; tên chưa khai thì không nhận ra (S09, S16 hôm nay). Giờ của lần thu = `airbnb_snapshots.collected_at`
  của snapshot đó; vắng thì `max(captured_at)` không dùng — xếp theo chuỗi `snapshot_id` (có dấu thời gian) và ghi `luc: null`.
- Số dòng nạp của lần thu = tổng số dòng có `snapshot_id` đó trên mọi bảng nạp đã khai, kèm số theo từng bảng.
- Tổng dòng = tổng mọi dòng của mọi bảng nạp.
- Bước 605 đếm bằng SQL động trong một khối `DO`: chỉ đọc bảng có tên trong `stg_tables`, có thật (`to_regclass`) và có cột
  `snapshot_id`; bảng khai mà không có thật được ghi vào `bang_thieu`.

### 2.2 Cảnh báo (ngưỡng theo bản đề xuất đo nguồn kho Mạnh duyệt 20/11, «Theo khuyến nghị»)

| Mã | Khi nào | Màu |
|---|---|---|
| `nap-0-dong` | nguồn `active`, đã khai ít nhất một bảng nạp, tổng dòng = 0 | đỏ, lý do «đã khai N bảng nạp, 0 dòng» |
| `bang-thieu` | nguồn `active`, có bảng khai mà không có trong DB | đỏ, lý do nêu tên bảng |
| `co-rut` | có ít nhất hai lần thu và dòng lần gần nhất < dòng lần trước × 0,95 (tổng co > 5%) | đỏ, lý do «lần gần nhất ít hơn lần trước X dòng (−Y%)» |
| `chua-khai-bang-nap` | nguồn `active`, không khai bảng nạp nào | vàng |

Đơn vị so của `co-rut` là lần thu (snapshot) so lần thu liền trước, đúng câu nghiệm thu của hàng. Nguồn thu từng lô có thể đỏ
thường trực; thước máy thu (E12) in tỉ lệ cặp co của từng nguồn và cờ «co-rut thường trực» khi quá nửa số cặp co.

`status`: `fail` khi có cảnh báo đỏ; `warn` khi chỉ có vàng; `skip` khi nguồn không `active` (nháp, tạm dừng, đã xong — lý do là
trạng thái); `pass` còn lại.

### 2.3 Tầng A

`snapshot_id` mang tên nguồn thật ở vài nguồn (đo 20/12: S16), nên KHÔNG vào `detail`. `detail` chỉ có: mã nguồn (ở `entity`),
ngày, trạng thái nguồn, nhịp, tên bảng nạp (dạng `stg_s<mã>_…`), giờ và số đếm, cảnh báo. Trước khi ghi, mọi chuỗi của `detail`
đi qua `chanLo` của DO1 với danh sách tên nguồn thật đọc bằng `docSourceNameEntries`; trúng → không ghi dòng nào, bước báo
`JOB WARN [nguon-kho] LO …`. Sổ nguồn rỗng → dừng như bộ soát khác (đóng chặt).

### 2.4 Móc vào do-lam-giau

Cuối `main()` của `pipeline/do-lam-giau.mjs`, sau khi phần DO3 đã COMMIT/ROLLBACK và cả khi DO3 trả `CHUA-AP-086`: gọi
Ngày của dòng là ngày giờ VN (UTC+7) tính trong JS từ đồng hồ; `NK2_NOW` (ISO) tiêm đồng hồ cho test mép ngày.
`buocNguonKho({ write })` với client riêng và giao dịch riêng (khoá advisory `hashtext('nguon-kho')`). Bước không bao giờ ném:
lỗi thành một dòng `JOB WARN [nguon-kho] <lỗi>`; mã thoát của do-lam-giau chỉ do phần DO3 quyết. Không `--write` thì tính trong
giao dịch rồi ROLLBACK, in tóm tắt. Phần đo làm giàu không đổi một byte.

## 3. Ngoài phạm vi (vào hàng sau)

- −mất / +mới theo khoá nguồn và đổi trường (T3 đầy đủ của đề xuất): cần định nghĩa khoá thực thể từng nguồn — NK3/NK4.
- Tồn đọng nạp (snapshot trên đĩa chưa vào DB): SQL không đọc được đĩa; thuộc làn thu.
- Quá nhịp trên thẻ: độ tươi đã có ở lưới «Nguồn và lệnh» và `check-freshness`.
- Lưới Máy móc thiếu job, xanh giả S02 (L2, L3 của bản soát): hàng khác.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: người vận hành mở /ops/collections → cuộn tới khối «Nguồn kho» → thấy mỗi nguồn họ kho một thẻ (điểm ra: không có
  thao tác, chỉ đọc).
- Biên: chưa có dòng đo nào (bước chưa chạy lần đầu) → trạng thái trống kèm lệnh chạy; nguồn nháp, tạm dừng, đã xong → thẻ mờ
  một dòng trạng thái.
- Lỗi & quay lại: đọc dq lỗi → Alert lỗi trong khối kèm nút Thử lại (tải lại trang).

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| /ops/collections · khối Nguồn kho | biết nguồn kho nào nạp được, nạp bao nhiêu, có co lại không | thanh điều hướng Ops / không đi đâu |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-nguon-kho-loading | /ops/collections | Skeleton lưới thẻ (trang dựng phía máy chủ, chỉ thấy khi tải lại) | chờ |
| ST-nguon-kho-empty | /ops/collections | Empty «Chưa có số đo nguồn kho» + lệnh `node pipeline/do-lam-giau.mjs --write` | chạy lệnh trên máy thu |
| ST-nguon-kho-error | /ops/collections | Alert «Không đọc được số đo nguồn kho» + nút Thử lại | bấm Thử lại |
| ST-nguon-kho-ok | /ops/collections | Thẻ: mã + tên trung tính, lần thu gần nhất, dòng nạp lần đó, biến động, tổng dòng, Badge «Đạt» | không cần làm gì |
| ST-nguon-kho-do | /ops/collections | Badge đỏ «Nạp 0 dòng» / «Co rút» / «Thiếu bảng» + câu lý do | báo làn thu |
| ST-nguon-kho-vang | /ops/collections | Badge vàng «Chưa khai bảng nạp» | khai bảng nạp ở sổ nguồn |
| ST-nguon-kho-skip | /ops/collections | Thẻ mờ, Badge xám theo trạng thái nguồn (Nháp · Tạm dừng · Đã xong) | không cần làm gì |
| ST-nguon-kho-cloud | /ops/collections (cloud) | Như ok/đỏ, thêm dòng «Đo lúc HH:MM, lên máy chủ sau lượt đồng bộ kế» | không cần làm gì |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Lưới thẻ: 1 cột ở 375 px, 2 cột từ `md`, 3 cột từ `xl`; thứ tự: đỏ → vàng → đạt → mờ, cùng nhóm theo mã.
- Số dùng `toLocaleString('vi-VN')`; biến động có dấu và phần trăm một chữ số thập phân.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Frame + SectionHeader (section.tsx) | dùng | khung vùng chung của trang Thu thập |
| Card (`components/ui/card`) | ghép | thẻ nguồn |
| Badge (`components/reui/badge`) | dùng | trạng thái theo luật ReUI |
| Alert, Empty, Skeleton | dùng | ba trạng thái dữ liệu bắt buộc |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: bảng-điều-khiển (dashboard-first)
Căn cứ: trang Thu thập đã là bảng điều khiển; khối mới là một vùng thẻ cùng kiểu các vùng có sẵn — không có khuôn thứ hai khả dĩ.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Người vận hành |
| Việc chính | Biết nguồn kho nào đang nạp được và có co rút không |
| Tần suất | mỗi ngày |
| Số bản ghi | vài chục |
| Thiết bị | máy tính |
<!-- UX-SPEC-TEMPLATE>>> -->
