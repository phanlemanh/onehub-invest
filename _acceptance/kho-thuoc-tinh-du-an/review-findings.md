# Review findings: kho-thuoc-tinh-du-an (round 4)

## Trong hợp đồng

- **Hồ sơ áp vẫn dùng số chạy thử của bản 162: thiếu một trong năm thứ bắt buộc nên chữ ký không phủ việc áp 171**
  AC: AC-9
  file: `_acceptance/kho-thuoc-tinh-du-an/ap-may-thu/ho-so-ap.md:23`
  severity: medium
  source: conventions
  detail: Theo AGENTS.md mục «Ai quyết gì», hồ sơ áp phải có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Thiếu một thứ thì chữ ký Cổng Bằng chứng không phủ việc áp. Mục §2 của hồ sơ tự ghi «Số dưới đây đo trên bản 162 (05/12), chưa đo lại với 171 … chưa có số mới thì hồ sơ thiếu «số chạy thử» và chữ ký không phủ việc áp». Bảng số vẫn là của bản 162, chạy ở nhánh 4bc153920 ngày 05/12. Thực ra E9 đã chạy lại với 171 ở vòng 2 (sha 9312bc12, 08/12) và vòng 3 (sha 9ae160ff, 09/12, run-log dòng 59), cả hai thoát 0. Nhưng không lượt nào chép số đo vào hồ sơ; evidence-report chỉ ghi «ap-thu-ban-chep: xanh». Hệ quả: nếu ký ở trạng thái này thì việc áp 171 lên DB máy thu không có số chạy thử của đúng migration sẽ áp để so «số thật cạnh số chạy thử», trong khi luật bắt dừng khi lệch. Ví dụ dòng `ref_lookup giữ 182` là số của 162 (162 thêm 49 dòng sổ, 171 thêm 48).

- **Lệnh ke-thua-chu-dau-tu ghi thẳng vào DB máy thu chỉ với --ghi, bỏ qua rào --db-that của lệnh CLI cùng họ**
  AC: AC-5
  file: `pipeline/ke-thua-chu-dau-tu.mjs:16`
  severity: medium
  source: conventions
  detail: Lệnh gọi `kiemDich(thamSoTuUrl(url), { dbThat: true })` với `dbThat: true` viết cứng. Trong `pipeline/lib/danh-ba-vat-the.mjs` (dòng 268–274), `kiemDich` chỉ cho DB không phải `oneinvest_*` (tức DB máy thu `oneinvest`) đi qua khi `dbThat` là true. Lệnh CLI cùng họ `danh-ba-vat-the.mjs` (dòng 403–405) lấy cờ này từ `--db-that` do người gõ; chỉ bước chạy đêm (dòng 289) mới viết cứng true. ke-thua-chu-dau-tu là lệnh tay, chưa vào chuỗi chạy đêm, và hồ sơ ghi «ghi thật để DA16». Vậy mà với mặc định `DATABASE_URL` hay một URL trỏ `oneinvest`, chỉ cần `--ghi` là lệnh rút và ghi phát biểu `registry_inherit` trên DB máy thu, không cần cờ xác nhận DB thật. Đây là lệch khỏi mẫu rào đích sẵn có của danh bạ vật thể, ở đúng ranh giới ghi dữ liệu.
  (AC-5: DB máy thu là máy này nên chưa chắc vi phạm chữ AC.)

- **Hình dạng 6 — đường dẫn hardcode: KTT-AC-8 đối chiếu bản trích DD 2.1 với tệp ở checkout chính của tác giả, không phải cây đang kiểm**
  AC: AC-8
  file: `pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs:671`
  severity: medium
  source: measurement
  detail: `const DD_GOC = process.env.DD_JSON ?? join(homedir(), "dev/onehub-invest/research-local/reso/dd-2.1.json")` ghim cứng đường dẫn vào checkout chính `~/dev/onehub-invest` của máy tác giả, trong khi mọi đường khác của tệp (GOC, HOSO, MIG) đều tính từ cây đang chạy. Ca «KTT-AC-8 bản trích DD 2.1 rút đúng từ dd-2.1.json gốc» (dòng 672–688) vì thế đo tệp gốc nằm ngoài cây đang kiểm. Ca này không có `skip`: `assert.ok(existsSync(DD_GOC))` làm nó đỏ ở mọi máy hay cây không có đúng bố cục home đó, như M5, CI hay worktree khác. Trên máy tác giả, nó lại đọc bất cứ thứ gì đang nằm ở checkout chính. Tệp đã được thêm vào pipeline/test-nua.json, nên E10/E10b (nửa A/B của suite) chạy ca này. Kết quả của E8/E10 vì thế phụ thuộc máy chấm, không phụ thuộc cây đang chấm.

- **Hình dạng 4 — khẳng định âm tính đứng một mình: chiều đỏ của E9 chỉ so «khác», không ghim dạng băm**
  AC: AC-9
  file: `_acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh:49`
  severity: low
  source: measurement
  detail: Chiều đỏ của E9 là `khac=$(Q "BEGIN; UPDATE field_assertions ...; $PB; ROLLBACK;")` rồi chỉ kiểm `[ "$khac" != "$pb0" ]`. Phép kiểm chỉ đòi chuỗi ra khác chuỗi trước, không ghim rằng `khac` là một dòng băm hợp lệ dạng `<số>:<md5>` của câu PB. Vì vậy chuỗi rỗng, chuỗi có thêm dòng thẻ lệnh, hay đầu ra lạc của psql đều làm chiều đỏ xanh, dù phép băm chưa hề được chứng minh là nhạy với một dòng bị sửa. Evals.yaml còn tuyên «sửa một dòng phát biểu trên bản chép giữa hai lần băm → lệnh thoát khác 0», nhưng script không chạy lệnh nào để thấy nó thoát khác 0: chỉ có phép so bất đẳng đó.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
