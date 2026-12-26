# Review findings: s05-tam-dung-cong-tac (vòng 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S05 tự chế mã 42 và biến S05_MA_TAM_DUNG thay cho cổng vòng đời dùng chung pipeline/lib/vong-doi.mjs**
  Người dùng thấy gì: Nguồn S05 báo «đang tạm dừng» theo một cách riêng, khác các nguồn còn lại. Người dùng không thấy khác gì hôm nay, nhưng người bảo trì sau này dễ nhầm khi sửa.
  Căn cứ: Lượt chạy vẫn đúng và không mất hay lộ dữ liệu; đây chỉ là chuyện đồng nhất cách làm, có thể gom lại sau với chi phí nhỏ.
  file: `scripts/apify-facebook-daily.sh`
  severity: medium
  Đề xuất: known-limits

- **Thẻ duyệt còn ghi phạm vi bốn tệp, hợp đồng AC-6 đã mở lên sáu tệp**
  Người dùng thấy gì: Thẻ cho người ký còn ghi thay đổi chỉ chạm bốn tệp, trong khi thực tế là sáu. Người ký có thể hiểu sai phạm vi mình đang duyệt.
  Căn cứ: Không ảnh hưởng sản phẩm hay dữ liệu và sửa rất rẻ; nếu ship như hiện tại thì người ký cần được báo rõ phạm vi đúng là sáu tệp trước khi ký.
  file: `_acceptance/s05-tam-dung-cong-tac/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **pham-vi.sh bỏ sót commit mã vào nhánh qua merge: chốt «còn commit mã sau CUOI thì đỏ» xanh giả**
  Người dùng thấy gì: Phép kiểm phạm vi có thể vẫn báo đạt khi có thay đổi mới được gộp vào từ nhánh phụ. Hiện chưa có thay đổi nào bị lọt.
  Căn cứ: Người dùng không bị ảnh hưởng hôm nay; rủi ro chỉ có nếu còn thêm thay đổi trước khi gộp, nên người gộp cần soát lại danh sách thay đổi.
  file: `_acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **card-plain.json và card.html còn ghi phạm vi bốn tệp, trong khi AC-6 đã mở lên sáu tệp**
  Người dùng thấy gì: Bản diễn giải trên thẻ nói phạm vi bốn tệp, không khớp với hợp đồng và thay đổi thật là sáu tệp. Người ký đọc thẻ sẽ nhận thông tin cũ.
  Căn cứ: Chỉ sai chữ trên tài liệu duyệt, không đụng tới cách chạy hay dữ liệu, và sửa rất rẻ; người ký cần biết con số đúng trước khi ký.
  file: `_acceptance/s05-tam-dung-cong-tac/card-plain.json`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6 (đo mốc ghi cứng thay vì cây đang kiểm): pham-vi.sh so hai sha cố định, mã vào sau CUOI qua commit gộp vẫn báo «đúng 6 tệp mã»**
  Người dùng thấy gì: Nếu ai đó gộp thêm thay đổi qua nhánh phụ sau mốc đã chốt, phép kiểm vẫn báo đúng phạm vi. Hiện tại phạm vi vẫn đúng.
  Căn cứ: Không có hậu quả cho người dùng lúc này và không mất dữ liệu; chỉ cần soát tay thay đổi trước khi gộp, phép kiểm có thể siết sau.
  file: `_acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): bộ thu giả trả 42 vô điều kiện, không có điều kiện S05_MA_TAM_DUNG=1 của bộ thu thật**
  Người dùng thấy gì: Nếu lần sửa sau làm đứt mối nối giữa lịch chạy và bộ thu, bài kiểm thường ngày không báo. Lượt tạm dừng khi đó có thể lại báo hỏng oan.
  Căn cứ: Hiện hệ thống chạy đúng; rủi ro chỉ xuất hiện khi sửa lại phần này, và bổ sung bài kiểm sau tốn ít công.
  file: `scripts/apify-facebook-daily.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chữ nguồn thay vì đầu ra): ca (5) tuyên «không nuốt mã khác 42» nhưng chỉ khớp regex trên mã nguồn, phần chạy thật không gọi thu_may**
  Người dùng thấy gì: Một bài kiểm nói rằng nó bảo đảm lỗi thu không bị che mất nhưng thực ra không kiểm điều đó. Các bài kiểm khác vẫn đang giữ điều này.
  Căn cứ: Người dùng không bị ảnh hưởng vì hành vi đúng và đã có phép kiểm khác canh; sửa sau rẻ.
  file: `scripts/s05-khoa-nap.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion một mình, không ghim thông điệp): ca (c) chỉ đo mã thoát 1, bộ thu mở toang khi DB lỗi vẫn xanh**
  Người dùng thấy gì: Nếu lần sửa sau khiến bộ thu vẫn gọi nhà cung cấp khi không đọc được trạng thái nguồn, bài kiểm này không báo. Hiện tại bộ thu vẫn chặn đúng.
  Căn cứ: Chưa có hậu quả hôm nay, nhưng nếu hồi quy thì có thể phát sinh lượt thu ngoài ý muốn; siết bài kiểm sau tốn ít công.
  file: `pipeline/scripts/s05-ma-tam-dung.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng thiếu ma trận): AC-3 chỉ đo «thu hỏng» ở khoá trống, bỏ ô thu hỏng × khoá bận**
  Người dùng thấy gì: Khi bước thu hỏng đúng lúc lượt khác đang nạp, lượt này dừng sau khi chờ mà không nạp bản sẵn có, giống như trước đây. Trường hợp này chưa được kiểm thử.
  Căn cứ: Không phải lỗi mới, lượt nạp của nguồn kia vẫn tự lấy phần của nó sau đó, và hiện nguồn S05 đang tạm dừng nên khó xảy ra.
  file: `_acceptance/s05-tam-dung-cong-tac/probes/lich.mjs`
  severity: low
  Đề xuất: known-limits

## Chi tiết kỹ thuật

### 1. Mã 42 và biến S05_MA_TAM_DUNG

`scripts/apify-facebook-daily.sh:31` · medium · nguồn: conventions

Khuôn có sẵn (TV2b) là script lịch hỏi `node "$ROOT"/pipeline/lib/vong-doi.mjs S0x` ở đầu lượt: mã 3 thì in lý do và thoát 0, mã lỗi khác thì dừng. Đang dùng ở `scripts/airdna-daily.sh:10-15`, `chotot-daily.sh:13`, `smoke-daily.sh:16`, `thu-duoi-s06.sh:165`, `s08-danh-muc/s08-weekly.sh:22-23`. Vòng này thêm giao thức thứ hai (mã 42 ở `apify-facebook-collector.mjs:237-239`, hàm bọc `thu_may`, cờ `TAM_DUNG`). `decisions.jsonl` chỉ cân hai lối khác, không nêu lối gọi CLI sẵn có. Luật chạy vẫn nằm ở `docTrangThai` nên hành vi không sai. Nếu đổi sang CLI thì phải giữ AC-3. Vòng 1 đã nêu điểm này; mã không đổi.

### 2. Thẻ duyệt ghi bốn tệp

`_acceptance/s05-tam-dung-cong-tac/card-plain.json:22` · low · nguồn: conventions

Mục AC-6 của thẻ viết chỉ đổi bộ thu S05, script lịch S05 và hai tệp test; `card.html:33` in lại đúng câu ấy. Commit ef1354f44 đã mở AC-6 lên sáu tệp (thêm `scripts/s05-khoa-nap.test.mjs`, `pipeline/test-nua.json`); E9 và `pham-vi.sh` đã theo sáu tệp. Cần sửa câu trong `card-plain.json` rồi sinh lại thẻ trước khi trình Cổng Bằng chứng.

### 3. Chốt phụ của pham-vi.sh

`_acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh:21` · medium · nguồn: bugs

`git log --first-parent --no-merges "$CUOI"..HEAD` bỏ mọi commit nằm ở nhánh được gộp vào và cả commit gộp. Đây đúng là đường bản sửa 8d5e6db92 (chính là CUOI) vào nhánh qua merge 425d7f534. Bộ rà thử đặt CUOI = 701d8411e thì lệnh dòng 21 ra rỗng dù 8d5e6db92 đã đổi hai tệp; `git log --no-merges 701d8411e..HEAD --not origin/main` thì in ra. Ở HEAD hiện tại chưa có mã bị lọt. Hướng sửa: bỏ `--first-parent` và loại main bằng `--not origin/main`, hoặc so `git diff --name-only $(git merge-base origin/main HEAD) HEAD`.

### 4. card-plain.json và card.html

`_acceptance/s05-tam-dung-cong-tac/card-plain.json:22` · low · nguồn: bugs

Cùng điểm với mục 2. AC-6 trong `contract.md`, biến MONG của `pham-vi.sh`, quyết định d-20261223T103838Z-10 và diff thật đều là sáu tệp. Thẻ dựng lại từ `card-plain.json` sẽ cho người ký đọc phạm vi sai.

### 5. Đo hai sha ghi cứng

`_acceptance/s05-tam-dung-cong-tac/probes/pham-vi.sh:21` · medium · nguồn: measurement

Cùng gốc với mục 3. Dòng 17 đo `git diff $GOC $CUOI`, không đo HEAD. Bộ rà thử trên bản clone tạm: sửa `scripts/lib/job-step.sh` bằng commit thẳng thì đỏ; cùng thay đổi vào bằng `merge --no-ff` thì in «ZC33-AC-6 đạt: đúng 6 tệp mã». Chiều đỏ ở dòng 19 chỉ thử hàm so chuỗi `kiem`, không thử chốt dòng 21.

### 6. Bộ thu giả trả 42 vô điều kiện

`scripts/apify-facebook-daily.test.mjs:61` · medium · nguồn: measurement

`boThuGia(root, 42, ...)` sinh tệp chỉ có `process.exit(42)`. Bộ rà thử bỏ `S05_MA_TAM_DUNG=1` khỏi `thu_may` rồi chạy tệp này qua `S05_TEST_SH` thì vẫn 3/3 xanh. Lỗi này chỉ bị bắt ở `probes/lich.mjs` và `noi.test.mjs`.

### 7. Ca (5) chỉ khớp regex

`scripts/s05-khoa-nap.test.mjs:143` · medium · nguồn: measurement

Assert chỉ khớp `thu_may()` có gọi `node ... apify-facebook-collector.mjs`, không chạm phần trả mã. Bộ rà thử đổi `return "$rc"` thành `return 0` thì cả hai regex vẫn khớp; phần chạy thật gọi `job_step ... bash -c 'exit 7'`, không đi qua `thu_may`. Hành vi hiện được ca 3 của `apify-facebook-daily.test.mjs` và AC-3 của `lich.mjs` giữ.

### 8. Ca (c) chỉ đo mã thoát

`pipeline/scripts/s05-ma-tam-dung.test.mjs:142` · medium · nguồn: measurement

Dòng 141-144 không ghim câu «S05 vong-doi lỗi — dừng (fail-closed)», không dựng nhà cung cấp giả, không đếm lời gọi. Bộ rà thử một bản phá (catch không thoát, gán nhóm cứng rồi đi tiếp): bộ thu gửi POST tới nhà cung cấp, nhận 401 vì token giả, thoát bằng cùng mã nên ca (c) vẫn xanh. Ca này không đặt `APIFY_API`, nên với bản phá như vậy lời gọi đi tới địa chỉ thật mặc định. `cong-tac-that` ca (e) chỉ đếm lời gọi cho lời gọi không có biến.

### 9. AC-3 thiếu ô thu hỏng × khoá bận

`_acceptance/s05-tam-dung-cong-tac/probes/lich.mjs:137` · low · nguồn: measurement

Vòng lặp AC-3 `for (const ma of [1, 2, 41, 137])` luôn chạy với khoá trống. Ô «thu hỏng × khoá bận» không có ca đo và không được ghi «ngoài phạm vi». Ở ô đó script dừng tại dòng 109 (bận >5′), không nạp và không trả mã của bộ thu. Hành vi giống bản cũ, không phải hồi quy.

⚠ Cụm ngoài vùng phủ: 2/9 lỗi rơi vào file không bộ đo nào phủ (_acceptance/s05-tam-dung-cong-tac/card-plain.json) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
