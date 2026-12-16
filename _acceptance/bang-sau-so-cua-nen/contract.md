---
schema_version: 1
feature: BT1 bảng sáu số của nền — một lệnh chỉ đo in sáu số của chặng 2 (ADR-0020), đếm nhập mã chéo giữa các khối theo bảng luật, tách nhập mã thật khỏi chuỗi đường dẫn, đếm riêng test
slug: bang-sau-so-cua-nen
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: machine-cleared
approved_by: Manh Phan
approved_at: 2026-12-16
design_doc: docs/superpowers/specs/2026-12-16-bang-sau-so-cua-nen-design.md
---

# Acceptance Contract: bang-sau-so-cua-nen

## Context

Hàng nền BT1 của đợt `nen-ba-tang-1512`, miễn số trên màn. ADR-0020 đặt sáu số làm điều kiện khép chặng 2 nhưng chưa lệnh nào
trên `main` in được chúng, và ADR không ghi cách đếm của số 2, 4, 6. Công cụ đếm mẫu ở bản thử kiến trúc 11/12 đọc chỗ nhập bằng
regex theo dòng và đo trên cây đã gom tệp; bản này viết lại trong `scripts/ranh-gioi/`, đọc chỗ nhập bằng bộ quét cú pháp của
TypeScript, và đo lại mốc nền trên `main`. Rào ở chế độ chỉ đo (ROADMAP §3 mục 77 điều 6): CI in số, không chặn PR.
Căn cứ: ADR-0020 «Sáu số của chặng 2» và bảng luật ranh giới · bản phạm vi `docs/plan/pham-vi-nen-ba-tang-1512.md` §1, §2, §4 ·
bản thiết kế `docs/superpowers/specs/2026-12-16-bang-sau-so-cua-nen-design.md`.

## Criteria

- AC-1: Given cây đang có, When chạy `node scripts/ranh-gioi/sau-so.mjs`, Then lệnh in đúng sáu dòng theo thứ tự và tên của ADR-0020, mỗi dòng có giá trị, đích và trạng thái (đo được · chưa có · chưa đo ở đây); `--json` mang cùng giá trị; thoát 0; cây không đổi (trạng thái git trước và sau như nhau).
- AC-2: Given `scripts/ranh-gioi/moc-nen.json` ghi sha của `main` đã đo, băm bảng luật, sáu số và danh sách từng mục của số 2, 3, 4, 6, When chạy lại lệnh trên một bản checkout ở đúng sha ấy, Then sáu số và mọi danh sách trùng từng mục với mốc; và hai lượt trên cùng một cây cho JSON trùng từng byte. And mốc được đối chiếu với danh sách đo trước viết từ bước thiết kế (`probes/moc-du-kien.json`: số 2 hai tệp, số 3 sáu tệp, số 4 mười chín chỗ theo năm cạnh, số 6 năm tệp): mỗi mục lệch phải có một dòng sổ ghi lý do, thiếu dòng thì đỏ gọi tên mục.
- AC-3: Given một kho mẫu dùng bảng luật thật, When cấy đúng một chỗ nhập mã trái luật vào tệp chạy thật (mỗi dạng `import`, `export … from`, `import()`, `require()` là một ca), Then số 4 tăng đúng 1 và chi tiết gọi tên tệp, dòng, tệp đích, cạnh khối; When cấy cùng chỗ nhập ấy vào tệp test (theo mẫu nhận tệp test khai trong `luat.json`: thư mục `test`, `tests`, `__tests__`, `__mocks__`, `fixtures`, `e2e` và đuôi `.test.`, `.spec.`, `.itest.`), hoặc dạng `import type`, `export type … from`, Then số 4 không đổi và số đếm riêng (trong test · chỉ kiểu) tăng đúng 1; When một tệp chạy thật có tên chứa chữ «test» mà không khớp mẫu, Then nó vẫn tính là chạy thật; When gọi `require("../x")` qua biến `require` do `createRequire` tạo, Then tính như `require()`; When cấy cùng đường dẫn ở dạng chuỗi, chú thích, template, `path.join`, `createRequire(...)("…")` gọi thẳng, Then số 4 không đổi; When cấy một chỗ nhập theo cạnh được phép, Then số 4 không đổi. Và trên bản chép của cây thật, thêm một dòng nhập trái luật vào một tệp đường ống thì số 4 tăng đúng 1.
- AC-4: Given `scripts/ranh-gioi/luat.json`, When đối chiếu với bảng luật ADR-0020, Then mỗi khối gắn đúng một tầng, và đúng năm cặp khối rút từ ba dòng «không được» có nói tới nhập mã của ADR-0020 đều không có trong bảng cho phép: dòng Thu «nhập mã của đường ống» → `collector→pipeline`; dòng Đường ống «nhập mã của sản phẩm» → `pipeline→app`, `pipeline→data-api`; dòng Sản phẩm «nhập mã của đường ống» → `app→pipeline`, `data-api→pipeline` (dòng thứ tư, Agent, cấm gọi model ngoài cửa và ghi thẳng bảng chính, không nói tới nhập mã; nó được đo ở số 2); When cây có thư mục cấp một chứa mã JS/TS mà không là khối và không nằm trong danh sách ngoài khối, Then lệnh in tên nó là «khối lạ» (đối chứng: cây không có thư mục ấy thì không in).
- AC-5: Given kho mẫu, When cấy một tệp chạy thật ngoài `agent/` mang dấu hiệu gọi model (nhập gói SDK model, hoặc chuỗi điểm gọi model), Then số 2 tăng đúng 1 và tệp có tên trong chi tiết; When cùng dấu hiệu nằm trong chú thích, trong `agent/`, hoặc trong tệp test, Then số 2 không đổi.
- AC-6: Given kho mẫu, When dời một tệp thu đã khai vào `collector/`, Then số 3 giảm đúng 1; When một tên tệp thu đã khai không có ở đâu, Then lệnh cảnh báo gọi tên nó và không đếm; When cấy một lịch `pipeline/cron/*.plist` (chép nguyên khuôn từ một tệp lịch thật của kho, gồm cả dạng `__ROOT__/…` và dạng đường tuyệt đối) chạy một tệp lệnh vừa có bước thu vừa có bước đường ống, Then số 6 tăng đúng 1; When tệp lệnh chỉ có bước thu, hoặc bước thu chỉ nằm trong chú thích, Then số 6 không đổi.
- AC-7: Given bảng luật chưa khai bảng sổ lượt chạy, When đo, Then số 1 là `0%` kèm lý do «chưa có sổ lượt chạy»; When bảng luật khai một bảng mà không migration nào tạo nó, Then `0%` kèm lý do ấy; When đã có migration tạo bảng, Then số 1 không in phần trăm mà in «có sổ; cần DB máy thu, chưa đo ở đây». Given ba danh sách hợp đồng thu, When một danh sách rỗng hoặc một đường không có trong kho, Then số 5 là «chưa có» gọi tên thứ thiếu; When cả ba khác rỗng và mọi đường có thật, Then «có».
- AC-8: Given job `scripts` của `.github/workflows/ci-test.yml` (bước cài phụ thuộc của `app/`, nơi thước mượn TypeScript, đứng trước bước test và bước sáu số), When CI chạy, Then một bước riêng in sáu số và chênh lệch so mốc nền vào bản tóm tắt của job và luôn thoát 0, kể cả khi số xấu đi (cấy vi phạm trên bản chép) hay khi thước hỏng (`--ci` in cảnh báo gọi tên lỗi); khi thước hỏng mà không có `--ci`, lệnh thoát 2 gọi tên lỗi; test của thước chạy trong bước test bắt buộc sẵn có và gồm một ca chạy trên cây thật đòi đủ sáu số; `node scripts/check-ci-test.mjs` vẫn xanh.

## Coverage

Quét bằng morphological-scan (preset test-matrix). Chân ngành: các công cụ giữ ranh giới mô-đun có tên — dependency-cruiser
(luật forbidden/allowed, mức cảnh báo, danh sách vi phạm đã biết), eslint-plugin-boundaries, Nx enforce-module-boundaries — đều
tách nhập động, `require`, nhập chỉ kiểu và tệp test. Ô «nhập chỉ kiểu» lấy từ đó `[NGÀNH: dependency-cruiser]`.

- **Số** (1…6): mỗi số một AC — số 1 và 5 ở AC-7, số 2 ở AC-5, số 3 và 6 ở AC-6, số 4 ở AC-3 và AC-4. Thước CE: bảng «Sáu số» của ADR-0020.
- **Dạng chỗ chạm cho số 4**: `import` · `export … from` · `import()` · `require()` (kể cả biến `require` do `createRequire` tạo) · `import type` · `export type … from` · chuỗi/chú thích/template/`path.join`/`createRequire(...)(...)` gọi thẳng (AC-3). Thước CE: các dạng mà `ts.preProcessFile` trả về và các dạng bản thử đếm nhầm.
- **Vị trí tệp**: chạy thật · test (theo mẫu khai: thư mục test, tests, __tests__, __mocks__, fixtures, e2e; đuôi .test., .spec., .itest.) · tên chứa «test» mà không khớp mẫu · trong `agent/` (riêng số 2) · ngoài khối khai · khối lạ (AC-3, AC-4, AC-5). Thước CE: `git ls-files` cấp một của `main` 16/12.
- **Môi trường**: máy local và worktree (TypeScript mượn) · CI · thước hỏng (AC-1, AC-8). Thước CE: job `scripts` của ci-test.yml và luật của check-ci-test.mjs.
- **Mốc**: sha mốc · cùng cây hai lượt (AC-2).
- `[GIẢ ĐỊNH]` alias đường dẫn của tsconfig không trỏ chéo khối: đo 16/12 chỉ `app` có alias `@/*` trỏ vào chính nó; alias chéo khối mới sẽ không được đếm.

## Đường đo

- Ngưỡng «sáu số có mốc nền ghi trong kho, chạy lại ra cùng số» — số từ `moc-nen.json` và lượt chạy lại ở sha mốc · AC-2.
- Ngưỡng «CI in sáu số mà không đỏ» — số từ bước «sáu số của nền (chỉ đo)» của job `scripts` · AC-8.
- Ngưỡng «cấy một chỗ nhập mã chéo thì số thứ tư tăng đúng một» — số từ lệnh trên kho mẫu và trên bản chép cây thật · AC-3.

## Out of scope

- Chặn PR theo số — BT14 chuyển rào sang chặn.
- Đếm chuỗi đường dẫn, lời gọi lệnh chéo khối và chỗ gọi vào khối thu — BT13b.
- Tính tỉ lệ lượt chạy bằng truy vấn DB — BT5, BT6 thêm khi có sổ lượt chạy.
- Kiểm hợp đồng thu phủ đủ mọi nguồn đang thu — BT3.
- Sửa mã thu, lệnh hằng ngày, lịch launchd (làn ZCode; ROADMAP §3 mục 77 «Lời này KHÔNG phủ»).
- Sửa số «hôm nay» trong ADR-0020; số đo lại ghi ở ROADMAP §2 khi gộp.

## Notes

- Số đo nháp trên `main` 143168fb4 (16/12, trước khi viết mã): 1 = 0% · 2 = 2 · 3 = 6 · 4 = 19 · 5 = chưa có · 6 = 5. ADR ghi
  0% · 4 · 6 · 20 · chưa có · 4. Lệch ở số 2, 4, 6; lý do từng số ở bản thiết kế. Mốc chính thức ghi ở S3 bằng `--ghi-moc`.
- Danh sách tệp thu và dấu hiệu gọi model khai tay trong `luat.json`: thứ chưa khai thì không thấy.
- Số 6 đọc chữ của tệp mà lịch chạy, không lần theo tệp con nó gọi.
- Lượt CI thật của bước sáu số chỉ có sau khi PR mở (máy mở PR sẵn sàng trước thẻ Cổng Bằng chứng); E9 chạy bước ấy trên máy với tóm tắt tạm. Mã lượt CI thật ghi vào gói Cổng Bằng chứng.
- Ngoài-1 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Trong bản tóm tắt của CI và phần so với mốc, tên số được in không dấu («so 4» thay vì «số 4»). Số liệu vẫn đúng, chỉ là chữ khó nhìn hơn. — `scripts/ranh-gioi/sau-so.mjs`
- Ngoài-2 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Tập lệnh đếm ca của hồ sơ nghiệm thu có thể báo xanh cho một ca bị bỏ qua. Hiện chưa có ca nào bị bỏ qua nên số báo vẫn đúng. — `_acceptance/bang-sau-so-cua-nen/probes/ca.sh`
- Ngoài-3 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Nếu một tệp mà lịch chạy bị xoá hay hỏng liên kết, số 6 sẽ giảm đi mà không có cảnh báo, trông như vấn đề đã được sửa. Chỉ xảy ra khi cây làm việc lệch với danh sách tệp của git. — `scripts/ranh-gioi/sau-so.mjs`
- Ngoài-4 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Nếu luật «ghi mốc cần chỉ gốc» bị hỏng sau này, bài test có thể ghi đè tệp mốc nền thật rồi mới báo đỏ. Hiện bài test đang xanh nên chưa xảy ra. — `scripts/ranh-gioi.test.mjs`
- Ngoài-5 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Bài test cho trường hợp nhập mã hợp lệ chưa chứng minh được là thước đã nhận ra đúng tệp đích. Nếu phần nhận đường hỏng riêng ở đó, bài test vẫn xanh. — `scripts/ranh-gioi.test.mjs`
- Ngoài-6 (máy định tuyến 2026-12-16, đề xuất S4 known-limits): Nếu sau này bảng sáu số trong ADR đổi thứ tự, bài test vẫn xanh dù lệnh in lệch thứ tự so với tài liệu. Hiện hai bên đang khớp. — `scripts/ranh-gioi.test.mjs`
