# Review findings: dc-ac-1-tach-khoi-bo-chung (round 1)

Soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc: hợp đồng, evals, thiết kế, sổ quyết định, probe, diff cả hàng; thử cách node 24.21 lọc
ca trên tệp nháp, không chạm DB) cộng đọc nhật ký M5 của người chấm. Không lỗi high, không probe nào xanh giả ở trạng thái mã hôm nay.
Đã soát và đúng: `db-thu.sh --chay` chuyển đối số bằng `"$@"` nên mẫu có dấu cách không bị tách; neo `^` không khớp tên ghép với
describe nên không bỏ nhầm ca anh em; ca chạy riêng dùng bảng TEMP và DB lượt riêng; regex của `chung-goc.mjs` khớp đúng chữ tệp ca in
(`toFixed(3)`, «giây»); `chung-goc.sh` bóc đúng khối `  test:`; `diff-s4v.mjs` giới hạn đúng dòng 336–377. Ngoài ranh giới đã khai chỉ có
tài liệu (`design_doc`, plan) và hai tệp máy sinh; diff không chứa đường dẫn máy hay địa chỉ nội bộ.

## Trong hợp đồng

Các mục dưới là phép đo hẹp hơn câu AC hay lệch chữ; hành vi hiện tại đúng, nên không làm vòng này REJECT.

- **Bộ đếm của SCB-AC-3 chỉ nhận `test("…")`/`it("…")` nháy kép, còn runner lọc cả describe cùng tên, ca tên backtick, ca con `t.test`;
  E2 chỉ soát trong `dong-chay-cloud.test.tsx` (AC-1, AC-2)** — thử trên tệp nháp với node 24.21: `--test-skip-pattern` khớp tên ca và
  cả tên describe bao ngoài, lọc mất cả nhóm `describe("DC-AC-1 thời gian thật nhóm")` kèm ca con, ca tên backtick và ca con; `demKhop`
  đếm được 2 trên cùng nguồn. Sau bản sửa S2 (sổ d-20261205T010711Z-8) E2 đo trong một tệp, nên vế «trên toàn đầu ra đúng một ca bị bỏ»
  của AC-2 và cách xử P2 ở `gap-probe.md` hẹp hơn chữ. Hôm nay grep «thời gian thật» trong `app/tests` ra đúng một ca. Sau này ai
  thêm describe hay ca backtick mở đầu bằng tên ấy ở tệp khác thì bộ chung lặng lẽ bỏ nó mà E1, E2 vẫn xanh. Sửa rẻ: mở regex sang
  `(?:test|it|describe|suite)(?:\.\w+)?\(\s*(["'\`])…` và chỉnh chữ AC-2.
  file: `app/tests/suite-chung-bo-ca.test.tsx` (dòng 98) · `_acceptance/dc-ac-1-tach-khoi-bo-chung/probes/bo-trong-chung.mjs` (dòng 28-37) · severity: medium
- **Mẫu `--test-name-pattern` khớp 0 ca thì node vẫn in `pass 1` và thoát 0; suite `dc1_thoi_gian_that` chỉ xét mã thoát (AC-3)** —
  thử trên tệp nháp: mẫu không khớp in `✔ <tệp>`, `ℹ pass 1`, thoát 0, nên suite của làn ghim xanh rỗng. Đã chặn gián tiếp: đổi tên
  ca là chạm `app/tests`, SCB-AC-3 đỏ «khớp 0 ca»; E5 đòi dòng `# DC-AC-1 thời gian thật: trung vị …`.
  file: `_acceptance/config.yaml` (executors.suite.dc1_thoi_gian_that) · severity: low
- **E7 chỉ gắn cờ eval có chữ «thời gian thật»; hai eval chạy `npm test` của app ngầm bao ca này; ba hồ sơ YAML hỏng bị bỏ qua (AC-6)**
  — `phat-bieu-db-do-tren-main` E9 (expected «npm test toàn bộ xanh, gồm dong-chay-cloud») và `can-cung-tieu-chi-gom-tin-suy-ra` E9
  (suite app_ui) nay không còn bao ca thời gian thật mà E7 không cờ. Ba hồ sơ `buoc-chup-khong-in-ten-that`, `enrich-qua-de-xuat`,
  `thuoc-song-song-dem-theo-ten-ca` có `evals.yaml` không đọc được bằng YAML chuẩn, probe in cảnh báo và bỏ qua; người chấm grep cả ba:
  0 dòng nhắc DC-AC-1 hay dong-chay-cloud.
  file: `_acceptance/dc-ac-1-tach-khoi-bo-chung/probes/bang-phu.mjs` (dòng 37) · severity: low
- **AC-4 viết «in ba lần đo», ca dừng sau hai lần khi cả hai cùng phía trần (AC-4)** — E5 trên M5 in hai lần đo (20.471, 19.847);
  luật dừng sớm là của tệp ca (Mạnh duyệt 01/12, `dong-chay-cloud.test.tsx:335, 357`), evals.yaml đã cho phép `a, b[, c]`. Chỉ lệch
  chữ AC.
  file: `_acceptance/dc-ac-1-tach-khoi-bo-chung/contract.md` (AC-4) · severity: low
- **Không có đối chứng đỏ cho lệnh `suite` khác lệnh `test` của key trần (AC-3)** — nhánh kiểm «hai lệnh cùng một chuỗi» ở
  `scripts/suite-neu-doi.test.mjs:355-358` và `suite-chung-bo-ca.test.tsx:139` không có ca đột biến ép nó đỏ; hai đối chứng thiếu key
  thứ chín và thừa key lạ thì đỏ thật.
  file: `scripts/suite-neu-doi.test.mjs` (dòng 355-358) · severity: low
- **AC-2 và E2 viết «# SKIP», probe đo bằng vắng mặt (AC-2)** — node 24.21 lọc ca khỏi đầu ra, không in `# SKIP`, không tăng
  `skipped`; người chấm thấy đúng vậy trên M5 (app_ui: không dòng ca nào mang tên ấy, `skipped 14` bằng lượt app_ui HT58 vòng 1 trên nền main; pass 1418 = 1417 + hai ca SCB mới − ca bị lọc). Lệch đã ghi sổ ở S2;
  phép đếm tổng − 1 vẫn phân biệt trong phạm vi một tệp (giới hạn ở mục đầu).
  file: `_acceptance/dc-ac-1-tach-khoi-bo-chung/evals.yaml` (E2) · severity: low

## Ngoài hợp đồng — người quyết ở Gate 2

Không có mục nào.
