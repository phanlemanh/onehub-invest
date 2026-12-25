# Review findings: thuoc-tinh-can-theo-tung-ma (round 1)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Danh sách trường phát biểu viết tay ngoài sổ từ vựng, làm `vocab --lint` đỏ**
  Người dùng thấy gì: Phép soát từ vựng chung của kho chuyển từ đạt sang không đạt. Sau này thêm một thuộc tính căn mà quên cập nhật danh sách thì mức chặn lượt ghi có thể không đếm thuộc tính đó.
  Căn cứ: Hôm nay người dùng không thấy gì sai và không mất dữ liệu, sửa rất rẻ; nhưng phép soát đang đỏ có thể chặn việc khác nên người ký nên cân nhắc sửa trước khi gộp.
  file: `pipeline/lib/muc-ghi-thuoc-tinh.mjs`
  severity: medium
  Đề xuất: known-limits

- **Eval E6 (mức chặn lượt ghi) không khai chính tệp chứa luật mức trong `paths`**
  Người dùng thấy gì: Nếu sau này ai đó nới mức chặn lượt ghi, hồ sơ này vẫn được coi là còn hiệu lực. Lớp bảo vệ dữ liệu máy thu có thể yếu đi mà không ai phải chấm lại.
  Căn cứ: Hôm nay mức chặn vẫn đúng và không mất dữ liệu; rủi ro chỉ đến ở lần sửa sau, và bổ sung rất rẻ.
  file: `_acceptance/thuoc-tinh-can-theo-tung-ma/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hai tệp test thuần mới không được bộ chạy nào gọi**
  Người dùng thấy gì: Một số tình huống chỉ được kiểm khi có người chạy tay. Sau này có thay đổi làm hỏng cách chọn lần thu hay cách giữ số thì có thể không ai phát hiện.
  Căn cứ: Hai bài kiểm đang đạt khi chạy tay, người dùng chưa bị ảnh hưởng, và việc đăng ký vào bộ chạy rất rẻ.
  file: `pipeline/tests/thuoc-tinh-can-tung-ma.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **evals.yaml không khai muc-ghi-thuoc-tinh.mjs trong paths: sửa bộ chặn mức ghi thì hồ sơ không bị coi là cũ**
  Người dùng thấy gì: Sau này sửa bộ chặn lượt ghi hoặc câu đếm đối chiếu thì hồ sơ không báo là đã cũ. Bộ chặn có thể hỏng mà cổng vẫn xanh.
  Căn cứ: Chưa gây hại hôm nay và không lộ dữ liệu; chỉ cần bổ sung danh sách theo dõi, chi phí thấp, nên làm cùng với mục tương tự.
  file: `_acceptance/thuoc-tinh-can-theo-tung-ma/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Nhánh cho-da12 giữ im lặng giá trị cũ đã sai khi S10 đổi nhãn sang Shophouse/TMDV**
  Người dùng thấy gì: Khi nguồn đổi một căn từ liền kề sang shophouse, hệ thống có thể vẫn giữ loại nhà cũ và chỉ báo là đang chờ. Người chạy không biết số cũ đó đã không còn đúng.
  Căn cứ: Hôm nay chưa có dự án nào của nguồn này được nối nên chưa ai gặp; cần xem lại khi nối, và hợp đồng đã đòi đo lại trước lượt ghi đầu tiên.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Ô bị rút vì S08 và S10 lệch nhau được ghi lý do «nhom-khong-dat» dù nhóm vẫn đạt ngưỡng**
  Người dùng thấy gì: Khi hai nguồn nói khác nhau về cùng một căn, số bị rút với lý do ghi sai là nhóm không đạt. Người vận hành không được nhắc dừng lại để xem.
  Căn cứ: Chỉ xảy ra khi một dự án được nối cả hai nguồn, hiện chưa có; không lộ dữ liệu, nhưng lý do ghi sai sẽ nằm lại lâu nên cần xử lý trước khi nối.
  file: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «bản chiếu lên cloud trùng trước và sau» không có đối chứng dương, bản chiếu rỗng vẫn xanh**
  Người dùng thấy gì: Phép kiểm dữ liệu lên cloud không đổi vẫn báo đạt ngay cả khi không đọc được dòng nào. Bằng chứng cho lời hứa cloud không đổi vì thế yếu hơn mức nó trông.
  Căn cứ: Hàng này không sửa đường đồng bộ và chưa thấy dữ liệu cloud đổi; người ký có thể xem số dòng được in trong bằng chứng, và thêm đối chứng thì rẻ.
  file: `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): lệnh áp và số dự kiến trong ap.md chỉ được grep, không được chạy hay so với số đo**
  Người dùng thấy gì: Nếu tài liệu áp ghi sai số dự kiến thì phép kiểm không phát hiện. Người áp sẽ bị lệnh từ chối ghi và phải đối lại số.
  Căn cứ: Số sai thì lượt ghi bị chặn và không đổi dữ liệu, người áp tự nhận ra được và sửa rẻ.
  file: `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): biên số dự kiến ở E6 chỉ chạy cho ô mới, không có ca nào cho --du-kien-doi hợp lệ**
  Người dùng thấy gì: Việc khai trước số ô sẽ đổi hoặc mất chưa được kiểm đầy đủ trên lệnh thật. Nếu nối sai, lượt ghi có thể bị chặn nhầm hoặc cho qua nhầm mà bằng chứng vẫn đạt.
  Căn cứ: Chưa thấy lỗi thật nào, luật tính mức đã có bài kiểm riêng chạy tay, và bổ sung ca kiểm thì rẻ.
  file: `pipeline/tests/thuoc-tinh-can-tung-ma.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): kiểm «không lộ tên» của E9 không có đối chứng dương, và vế tên nguồn thật không được đo**
  Người dùng thấy gì: Phép kiểm không lộ tên nguồn trong tài liệu chưa chứng minh được là bắt được lỗi. Một tên nguồn thật viết nhầm vào tài liệu có thể lọt qua phép kiểm này.
  Căn cứ: Chưa thấy tên nào bị lộ, nhưng kho là công khai nên người ký nên biết phần này chưa được máy canh; thêm đối chứng rẻ.
  file: `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật

### 1. Sổ từ vựng — `pipeline/lib/muc-ghi-thuoc-tinh.mjs:24` (medium, nguồn: conventions)

Dòng 24 (`COT`) và dòng 25 (`LA_SO`) viết tay bảy và năm mã của trục `assertion_field`. Quy ước PL6 (`pipeline/mappings.yaml` sinh ra `vocab.generated.mjs`) đòi lấy từ `ASSERTION_FIELD`, như hai lệnh gọi module này đang làm. Đã chạy `cd pipeline && node vocab.mjs --lint`: HEAD in «2 chỗ viết tay ngoài sổ», đúng hai dòng này; ở commit gốc 2ca95a415 in 0 chỗ. `mappings.yaml` không có ngoại lệ `enums_lint_allow` cho tệp này. Phép đo `vocab_lint` trong `_acceptance/config.yaml`, mà eval của `so-tu-vung-mot-nguon` và `truong-nhan-s03-081` gọi, chuyển sang đỏ. Thêm trường vào `TRUONG` mà quên `COT` thì ô của trường ấy không được đếm vào mức chặn 100 ô.

Ghi chú của vòng này: lệnh suite `pipeline_b` không đạt ở ca VL-AC-5 đúng vì hai dòng trên.

### 2. E6 thiếu `paths` — `_acceptance/thuoc-tinh-can-theo-tung-ma/evals.yaml:59` (medium, nguồn: conventions)

Toàn bộ luật của AC-6 (`MUC`, `docCo`, `soO`, `xetMuc`, `ghiTrongMuc`) nằm ở `pipeline/lib/muc-ghi-thuoc-tinh.mjs`. `paths` của E6 chỉ có hai lệnh và tệp itest; không eval nào của hồ sơ khai tệp này. E3, E4, E5, E7, E8 cũng chạy qua module mà không khai. Cần thêm vào `paths`, ít nhất ở E6 và E8.

### 3. Test thuần không được gọi — `pipeline/tests/thuoc-tinh-can-tung-ma.test.mjs:1` (medium, nguồn: conventions)

Tệp này và `pipeline/tests/muc-ghi-thuoc-tinh.test.mjs` không có trong `scripts.test` của `pipeline/package.json`, không có trong `pipeline/test-nua.json`, và không eval hay probe nào gọi (`db.sh` chỉ chạy `.itest.mjs`). Các ca chỉ có ở đây (lần thu S08 không giờ, giờ muộn nhất của lần thu, giữ dòng S10 đang sống khi chờ DA12, cờ khai hai lần) sẽ hỏng mà không ai thấy.

### 4. `paths` và bộ chặn mức ghi — `_acceptance/thuoc-tinh-can-theo-tung-ma/evals.yaml:59` (medium, nguồn: bugs)

Chuỗi `muc-ghi-thuoc-tinh` xuất hiện 0 lần trong evals.yaml. Kho đặt `stale_scope: paths` và `repin_scope: diff`, nên PR sau chỉ sửa tệp lib sẽ không làm bằng chứng DA80 thành cũ. E8 cũng không khai `probes/dem-bu.sql` (glob `probes/may-thu*` không phủ). Cách sửa: thêm tệp lib vào `paths` của E3 tới E8 và `probes/dem-bu.sql` vào E8. Cùng gốc với mục 2.

### 5. Nhánh cho-da12 — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:189` (low, nguồn: bugs)

`if (phan.get(k) === "cho-da12") continue;` bỏ qua ô mà không so giá trị đang sống với giá trị nguồn mới. Thử với dữ liệu giả: dòng sống `property_type=house` (ttc-s10), lần thu 2 đổi nhãn thành «Shophouse»; kết quả 0 rút, 0 thêm, ô đếm vào `giu_cho_da12.co_can`. Số `house` mà nguồn không còn nói vẫn sống, trái mục 7 của quy ước. Cách sửa: chỉ giữ khi giá trị sống trùng giá trị nguồn hiện tại, khác thì rút, hoặc ít nhất đếm và in riêng.

### 6. Lý do rút khi hai nguồn lệch — `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs:168` (low, nguồn: bugs)

Trong `lyDoRut`, `if (o === "co" && phan) return { ly_do: "nhom-khong-dat" }` khớp mọi `phan` khác «dat», kể cả «hai-nguon-lech». Thử: S08 và S10 đều đạt (30/30), dòng sống ttc-s08 = 90, S10 cho 95; dòng bị rút với `nhom-khong-dat`, sai lý do, không kích hoạt bước báo giám sát. Cách sửa: tách `hai-nguon-lech` thành nguyên nhân riêng.

### 7. Bản chiếu thiếu đối chứng dương — `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.mjs:179` (medium, nguồn: measurement)

Dòng 178-179 chỉ so băm trước và sau. Số căn, số toà chỉ được in ở dòng 137, không assert khác 0; view rỗng ở cả hai lần vẫn đạt. Cũng không có chiều đỏ chứng minh băm đổi khi số bù lọt vào bản chiếu. Probe tiền nhiệm `_acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.mjs` có cả hai đối chứng (dòng 64, 133).

### 8. Lệnh áp chỉ được grep — `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs:11` (medium, nguồn: measurement)

Chỉ câu lùi được rút nguyên văn để chạy. Lệnh áp `--ghi --db-that --du-kien-moi 67 --du-kien-doi 0 --du-kien-mat 0` chỉ khớp regex; dòng 13-15 so chữ với chữ trong chính `ap.md`. `may-thu.mjs` dòng 170 không lấy số từ `ap.md`. Ghi sai số trong `ap.md` thì E8, E9 vẫn xanh còn lệnh áp thật sẽ từ chối ghi.

### 9. Biên số dự kiến chỉ chạy cho ô mới — `pipeline/tests/thuoc-tinh-can-tung-ma.itest.mjs:303` (medium, nguồn: measurement)

Hai vòng ma trận (dòng 303, 376) chỉ truyền `--du-kien-moi`. `--du-kien-mat` chỉ có điểm 0 và 101; `--du-kien-doi` không lần nào được truyền với giá trị hợp lệ. Ma trận đủ ba loại nằm ở `muc-ghi-thuoc-tinh.test.mjs`, gọi thẳng `xetMuc` và không eval nào chạy tệp đó.

### 10. E9 «không lộ tên» — `_acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs:5` (low, nguồn: measurement)

Phép đo duy nhất là `lanThu()` đếm chữ khớp `a__b__<số>` rồi đòi bằng 0; không có mẫu cấy chứng minh regex bắt được. Không assert nào về tên nguồn thật, và `pipeline/CLAUDE.md` không được đưa qua `lanThu`.

⚠ Cụm ngoài vùng phủ: 6/10 lỗi rơi vào file không bộ đo nào phủ (pipeline/lib/muc-ghi-thuoc-tinh.mjs, _acceptance/thuoc-tinh-can-theo-tung-ma/evals.yaml, pipeline/tests/thuoc-tinh-can-tung-ma.test.mjs, _acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
