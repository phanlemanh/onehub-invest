# DN8 sửa đồng bộ danh bạ — thiết kế (danh-ba-len-cloud-sua-dong-bo)

Ngày 17/12/2026 (giờ VN). Hàng lộ trình DN8, yêu cầu P4-240 (giám sát duyệt theo lời Mạnh «Mở vòng sửa», 16/12 21:34Z). Vòng sửa của DN4 danh bạ lên cloud
(`_acceptance/danh-ba-len-cloud/`, PR #784 và #786 đã gộp). Số migration giám sát cấp: 175 (tách thì 176).

## Chuyện gì đã xảy ra lúc áp (16/12)

Áp `_acceptance/danh-ba-len-cloud/ap.md` từ main:

| Bước | Kết quả |
|---|---|
| 1. Máy thu: khoá HMAC + 173 + 174 | năm số 913 · 310.390 · 0 · 1.023 · 0 — khớp chạy thử |
| 2. DDL cloud | 56 → 60 bảng, bốn bảng mới rỗng; `--kiem-anon` sạch |
| 3. Quyền `sync_swap` | 0 → 12 dòng (bốn bảng × SELECT, INSERT, DELETE) |
| Đếm mã dự án viết trần (trước lượt sync thật) | tên toà 0 · bí danh toà 0 · **số tầng 107.180** → dừng theo luật |
| Lượt sync launchd 15:56Z và 16:41Z | **quá trần 1.500 s** ở pha đọc (1.521 s, 1.518 s) — cloud không đổi |
| Lùi bước 1 (17:08Z) | 173/174 gỡ, khoá gỡ; lượt 17:24Z xanh 618,6 s, 27 bảng |

Hai chỗ hỏng:

1. **Năm view chiếu tính lúc đọc quá chậm.** Đọc riêng `registry_building_listing_counts` đã hơn 5 phút; `registry_units` gọi một
   LATERAL trên `field_assertions` cho từng căn trong 310 nghìn căn, và nhánh hai của `registry_code_hashes` lại nối `registry_units`
   nên tính lại toàn bộ thuộc tính căn chỉ để lấy `building_key`. Pha đọc của sync có trần chung 1.500 s nên lượt chết trước khi tráo.
2. **Phép đếm mã dự án viết trần đếm nhầm số tầng.** 805/814 mã dự án nguồn (sau khi bỏ tiền tố `du_an/`) là chuỗi toàn chữ số;
   số tầng cũng là chữ số, nên 15 mã một–hai chữ số trùng 107.180 giá trị tầng. Không phải lộ mã: một chuỗi số trơn trong cột tầng
   không mang danh tính nguồn và không phân biệt được với số tầng thật.

Hiện trạng sau lùi: cloud có bốn bảng rỗng và quyền `sync_swap` (giữ nguyên, không cần DDL mới); máy thu không có 173, 174, khoá.

## Cách sửa

### 1. Máy thu: bốn bảng chiếu tính sẵn (migration 175)

Giữ nguyên tên bốn đối tượng sync và data-api đọc (`registry_building_names`, `registry_units`, `registry_code_hashes`,
`registry_building_listing_counts`), đổi chúng từ VIEW thành BẢNG trên máy thu. `registry_buildings` (VT1, 938 dòng, đọc 1–2 s)
giữ là view, không đổi.

- Bốn view của 173/174 đổi tên thành view tính `v_chieu_building_names`, `v_chieu_units`, `v_chieu_code_hashes`,
  `v_chieu_listing_counts` (`ALTER VIEW … RENAME`, chỉ khi đối tượng còn là view — áp lại được).
- `v_chieu_code_hashes` giữ đúng thân 174 (đọc view tính căn): đây là ĐỊNH NGHĨA dùng để so trong test, không ai đọc nó lúc chạy.
- Bốn bảng dựng bằng `CREATE TABLE IF NOT EXISTS … AS SELECT * FROM v_chieu_* WITH NO DATA` (kiểu cột chép đúng view), khoá chính
  như bảng cloud: `(building_key, name)`, `unit_key`, `(code_hmac, object_key)`, `building_key`.
- Bảng một dòng `danh_ba_chieu_phien` (lúc làm tươi, số giây, số dòng mỗi bảng).
- Hàm `lam_tuoi_ban_chieu()` (giám sát phán 16/12: dựng bảng tạm rồi đổi tên, không xoá trên bảng đang có người đọc):
  1. khoá tư vấn (hai lượt không chồng); khoá HMAC vắng → báo lỗi gọi tên `onehub.danh_ba_khoa`, không đổi gì;
  2. dựng bốn bảng `<tên>_moi` từ view tính — tên toà, căn, rồi mã băm tính từ BẢNG `registry_units_moi` vừa dựng (bỏ lần tính
     thuộc tính căn thứ hai mà nhánh căn của view 174 gây ra), rồi số tin; mỗi bảng có khoá chính đặt tên tường minh. Pha này không
     đụng bảng đang có người đọc;
  3. `SET LOCAL lock_timeout = '5s'`; đổi tên bảng đang dùng thành `<tên>_cu`, bảng `_moi` thành tên thật, xoá `_cu`, đổi tên khoá
     chính về tên chuẩn, ghi dòng phiên. Khoá AccessExclusive chỉ giữ từ lệnh đổi tên đầu tới COMMIT ngay sau đó. Có lượt đọc đang giữ
     bảng quá 5 s → lỗi `lock_timeout`, cả giao dịch lùi, bảng cũ giữ nguyên, lượt sau thử lại.
  Không view nào phụ thuộc bốn bảng (view tính đọc bảng gốc), nên đổi tên không vướng phụ thuộc.

### 2. Bước làm tươi theo tuổi trong job cloud-sync

`pipeline/lam-tuoi-ban-chieu.mjs --neu-cu <giây>`: hàm chưa có (máy chưa áp 175) → in một dòng bỏ qua, thoát 0; bản chiếu còn non
hơn ngưỡng → bỏ qua; ngược lại gọi hàm, in số dòng và số giây. `scripts/cloud-sync.sh` gọi bước này SAU `sync-cloud`, với ngưỡng
`CLOUD_SYNC_CHIEU_TUOI_GIAY` (mặc định 72.000 s = 20 giờ, theo Hỏi-2): lượt sync không bao giờ chờ làm tươi; lượt kế gửi bản mới.
Bước này KHÔNG đi qua `job_run`: làm tươi lỗi hay quá giờ (trần `statement_timeout` 30 phút) chỉ in một dòng có tên
`JOB WARN [cloud-sync] bước lam-tuoi-ban-chieu …` vào `cloud-sync.log`, mã thoát của job giữ đúng mã của lượt sync (giám sát phán
16/12). Không thêm plist launchd (luật: plist mới cần lời riêng). Máy thu không có job đêm nào chạy `danh-ba-vat-the` (chỉ chạy tay),
nên bước làm tươi không gắn sau nó.

### 3. sync-cloud không bao giờ đọc view chiếu chậm hay bảng chưa làm tươi

Với mỗi bảng chiếu mới trong FILL, trước pha đọc:

| Ở máy thu | Lượt làm gì |
|---|---|
| vắng (chưa áp 173) | bỏ qua kèm một dòng — như cũ |
| còn là VIEW (đã áp 173, chưa áp 175) | bỏ qua kèm dòng «máy thu chưa áp 175 — view chiếu tính lúc đọc quá trần» |
| BẢNG nhưng `danh_ba_chieu_phien` rỗng | bỏ qua kèm dòng «bản chiếu chưa làm tươi» — không tráo bảng rỗng, cloud giữ dòng cũ |
| BẢNG đã làm tươi | đọc và gửi như bảng FILL thường; bản chiếu cũ hơn 48 giờ thì thêm một dòng cảnh báo |

Nhờ vậy lỗi 16/12 không lặp được: áp 173 mà quên 175 thì sync vẫn xanh, chỉ không gửi bốn bảng.

### 4. Soát chữ rõ: số trơn ở cột tầng

`soatBanChieu` so cột chữ tự do của bản chiếu với tập mã nguồn sống. Sửa tập so:

- thêm dạng đã bỏ tiền tố `du_an/` (đúng chuỗi khách gõ — cùng luật 174), để cột tên toà và tên bí danh bắt được mã dự án viết trần;
- riêng cột `registry_units.floor`: miễn mã toàn chữ số CHỈ khi nó có thể là số tầng thật — dài không quá N chữ số, N = số chữ số
  của tầng số lớn nhất đo trên DB lúc soát (Hỏi-1: nới bộ chặn tầng A là việc người ký). Mã số dài hơn N và mọi mã có chữ cái
  trong cột tầng vẫn chặn.

Hồ sơ áp mới dùng chính bộ soát này làm phép đếm trước lượt sync thật (`sync-cloud.mjs --kho` in «kho bộ chặn: 0»), không còn câu
SQL đếm viết tay riêng.

### 5. Phép đo trên bản chép M5 (trước khi áp lại)

`pipeline/scripts/do-sync-ban-chieu.mjs` chạy trên DB lượt chép từ bản DB máy thu ở M5: áp 173, 174, 175 với khoá thử sinh mỗi lượt
(không dùng khoá thật), gọi `lam_tuoi_ban_chieu()` và ghi số phút (bằng chứng; quá 10 phút thì ghi Known limits — giám sát phán 16/12), rồi chạy `syncOnce` kiểu kho trên trọn FILL (pha đọc, so, che,
soát) và ghi số giây từng pha cùng số dòng mỗi bảng. M5 không có cloud nên hai pha phía cloud (stage, tráo) và bốn pha cố định
(catalog, gate trước, ghi sổ, gate sau) ước từ tốc độ của tám lượt sync thật gần nhất trên máy thu (chép vào tệp, nêu run id):
stage 215 µs/dòng, tráo 88 µs/dòng, phần cố định 55 s. Hệ số máy: lệnh đo thêm pha đọc của các bảng FILL hiện có trên chính bản
chép M5 và chia tổng pha đọc của tám lượt thật cho số ấy; hệ số = max(1,25; tỉ số đo). Tổng ước = (pha máy thu đo × hệ số) + ước
phía cloud; đạt khi ≤ 1.500 s. Số phút làm tươi cũng nhân hệ số trước khi ghi. Đầu ra ghi vào
`_acceptance/danh-ba-len-cloud-sua-dong-bo/evidence/do-sync-m5.txt` (kèm run id, giờ, máy) — `ap.md` chép số chạy thử từ tệp này.
Chiều đỏ: trần 1 s → lệnh thoát 1 gọi tên «quá trần».

## Đánh đổi đã chọn

- Bản chiếu trên cloud chậm tối đa ~20 giờ so với danh bạ máy thu (Hỏi-2). Đổi lại sync mỗi 30 phút không tính lại 310 nghìn căn.
  Lối khác còn sống, nêu trong Hỏi-2: viết lại thân view cho nhanh (bỏ LATERAL từng căn, nhánh mã không nối lại view căn, chỉ mục)
  để bản chiếu sống mỗi lượt — chưa có số đo nào chứng nó xuống dưới trần, khối việc lớn hơn và vẫn tính lại 310 nghìn căn mỗi 30 phút.
- `registry_buildings` vẫn sống mỗi lượt; bốn bảng còn lại theo lần làm tươi. Hai bên lệch nhau tối đa một kỳ làm tươi: toà mới có
  trên cloud trước khi căn của nó có. Cloud không có khoá ngoại giữa chúng nên không gãy lượt; route trả toà với 0 căn tra được.
- Bốn bảng vẫn chép trọn mỗi lượt (+~0,6–0,7 triệu dòng, stage và tráo dài thêm ước ~200 s). Gửi chỉ khi phiên đổi để sau (ngoài
  phạm vi): cần sổ trạng thái phía cloud, thêm đường hỏng.

## Ngoài phạm vi

- Gửi bốn bảng chỉ khi phiên làm tươi đổi; viết lại thân view cho nhanh (index, bỏ LATERAL); làm tươi theo sự kiện nạp.
- Đổi `registry_buildings` sang bảng; DDL cloud mới (bốn bảng và quyền đã có từ 16/12, không đổi).
- Áp lại lên máy thu, lượt sync thật, khoá Vercel, deploy: theo `ap.md` của hồ sơ này, mỗi việc lời riêng của Mạnh.
