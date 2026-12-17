# BT1 bảng sáu số của nền — thiết kế

Ngày 16/12/2026 · hồ sơ `_acceptance/bang-sau-so-cua-nen/` · hạng T2 · đợt `nen-ba-tang-1512` · căn cứ: ADR-0020 (mục «Sáu số
của chặng 2», bảng luật ranh giới), ROADMAP §3 mục 77 điều 6 (rào chỉ đo được làm sớm), bản phạm vi
`docs/plan/pham-vi-nen-ba-tang-1512.md` §1, §2, §4.

## Vấn đề

ADR-0020 đặt sáu số làm điều kiện khép chặng 2, nhưng chưa lệnh nào trên `main` in được chúng, và ADR không ghi cách đếm ba trong
sáu số. Công cụ đếm duy nhất là bản thử kiến trúc 11/12 (không gộp, đo trên cây đã gom tệp). Mọi hàng sau của chặng 2 (BT9, BT13,
BT14, BT15…) cần chung một thước: «xong khi số N về 0» chỉ có nghĩa khi số N do một lệnh cố định in ra.

## Kết quả

Một lệnh chỉ đọc, `node scripts/ranh-gioi/sau-so.mjs`, in sáu số theo đúng thứ tự và tên của ADR-0020, mỗi số kèm đích và trạng thái
(đo được / chưa có / chưa đo ở đây). Bảng luật nằm ở một tệp máy đọc `scripts/ranh-gioi/luat.json`; mốc nền đo trên `main` nằm ở
`scripts/ranh-gioi/moc-nen.json`. CI in sáu số cùng chênh lệch so với mốc nền vào bản tóm tắt của job, không bao giờ đỏ vì số.

Người nhận: các phiên làm hàng chặng 2 (đo trước, đo sau, cùng lệnh) và phiên giám sát (đọc tiến độ chặng bằng con số).

## Sáu số — định nghĩa máy

| # | Tên (ADR-0020) | Cách đếm | Số trên `main` 143168fb4 (đo nháp 16/12) | ADR ghi «hôm nay» |
|---|---|---|---|---|
| 1 | Lượt chạy tra được bằng truy vấn | Bảng luật khai tên bảng sổ lượt chạy. Chưa khai → `0%`, «chưa có sổ». Khai mà không migration nào tạo bảng → `0%`. Có bảng → không bịa tỉ lệ: «có sổ; tỉ lệ cần DB máy thu, chưa đo ở đây» | 0% | 0% |
| 2 | Tệp chạy thật gọi model ngoài cửa agent | Tệp mã hay lệnh shell trong các khối, ngoài `agent/`, không phải test, mang dấu hiệu gọi model: nhập gói SDK model, hay chuỗi điểm gọi model (`/chat/completions`, `/v1/messages`, `api.anthropic.com`, `ai-gateway.vercel.sh`). Dấu hiệu chỉ tính khi nằm trong chuỗi mã hay tên gói nhập, không tính trong chú thích | 2 (`pipeline/label-nhap-ghep.mjs`, `pipeline/scripts/bench-extraction.mjs`) | 4 |
| 3 | Tệp thu nằm ngoài khối thu | Bảng luật khai danh sách tệp thu (sáu tệp bản thử đã dời). Đếm tệp mang tên đó nằm ngoài `collector/`; tên khai mà không thấy ở đâu → cảnh báo, không đếm | 6 | 6 |
| 4 | Nhập mã thật giữa các khối trái bảng luật | Mỗi chỗ nhập (`import`, `export … from`, `import()`, `require()`) trong tệp mã chạy thật, giải ra một tệp có thật của khối khác, mà cạnh khối nguồn → khối đích không có trong bảng cho phép. Nhập chỉ kiểu (`import type`) và nhập trong test đếm riêng, không vào số | 19 (đường ống → lệnh 10, cổng → đường ống 3, agent → cổng 2, đường ống → cổng 2, đường ống → API 2) · trái luật trong test 228 | 20 |
| 5 | Hợp đồng thu có bản máy kiểm và test ở cả hai phía | Bảng luật khai ba danh sách: tệp bản máy kiểm, test bên thu, test bên nạp. «có» khi cả ba khác rỗng và mọi đường đều là tệp có trong kho; khác đi → «chưa có» kèm thứ thiếu | chưa có | chưa có |
| 6 | Lệnh theo lịch nối bước thu với bước chế biến trong cùng một tệp | Tệp mà một lịch `pipeline/cron/*.plist` chạy, trong đó (ngoài chú thích) vừa có bước thu (chạy một tệp thu, `cli.js collect`, `npm run collect`) vừa có bước của đường ống (gọi một tệp của `pipeline/` không phải tệp thu) | 5 (lệnh hằng ngày của S02, S05, S06 · lệnh tuần của S08 · lệnh đuôi S06 chạy mỗi khoảng 42 phút) | 4 |

Ba số lệch ADR (2, 4, 6). ADR không ghi cách đếm của chúng; bản này chọn định nghĩa máy kiểm được, đo lại trên `main` (bản phạm vi
§2: «Mỗi hàng đo lại ở bước đầu»), và in danh sách từng mục để người đọc soi. Số 4 lệch một chỗ vì bản thử đếm bằng regex theo
dòng, bản này đếm bằng bộ phân tích cú pháp. Định nghĩa số 2 và số 6 là câu hỏi ở Cổng Phạm vi (Hỏi-2).

## Bảng luật (`scripts/ranh-gioi/luat.json`)

Khối là thư mục cấp một. Mỗi khối gắn một tầng của ADR-0020:

| Khối | Tầng ADR-0020 | Được nhập mã của |
|---|---|---|
| `collector` | thu | — |
| `pipeline` | đường ống | `db`, `lib` |
| `agent` | cửa agent (khung) | `pipeline`, `db`, `lib` |
| `app`, `data-api` | sản phẩm | `app`: `db`, `lib` · `data-api`: `db` |
| `scripts` | điều phối (lệnh) | `pipeline`, `agent`, `app`, `data-api`, `db`, `lib`, `tools` |
| `db` | sổ migration (khung) | — |
| `lib`, `tools` | bản chép của kit, công cụ | `lib`: — · `tools`: `app`, `data-api`, `lib` |

Bảng cho phép này là bảng của bản thử (ADR-0020 ghi nó là nguồn của bảng luật, commit 39935e19f). Ba dòng «không được» có nói tới nhập mã của
ADR ra đúng năm cặp: `collector→pipeline`, `pipeline→app`, `pipeline→data-api`, `app→pipeline`, `data-api→pipeline`; cả năm bị cấm
trong bảng này và test ghim đủ năm cặp (AC-4). Dòng Agent không nói tới nhập mã; nó được đo ở số 2. Bảng cấm thêm hai cạnh ADR không nói tới: đường ống nhập mã lệnh
(`scripts/lib`) và agent nhập mã cổng. Chốt bảng là câu hỏi ở Cổng Phạm vi (Hỏi-1): ADR ghi «0, bảng luật chốt trước».

Thư mục cấp một có mã JS/TS mà không là khối phải nằm trong danh sách `ngoai_khoi` có lý do (`_acceptance` — hồ sơ nghiệm thu,
`docs`). Thư mục mới có mã mà chưa khai → lệnh in tên nó là «khối lạ», không lặng lẽ bỏ qua.

## Tách nhập mã thật khỏi chuỗi đường dẫn

Bản thử dò bằng regex theo dòng, nên một câu `import … from "../pipeline/x"` nằm trong chuỗi (fixture của test, mã sinh) cũng bị
đếm. Bản này đọc chỗ nhập bằng cây cú pháp đầy đủ của TypeScript (`ts.createSourceFile`), duyệt các nút: khai báo `import` và `export … from` (có cờ chỉ kiểu `import type`, `export type`), lời gọi `import("…")`, lời gọi hàm tên `require` với chuỗi (kể cả biến `require` do `createRequire` tạo). Chú thích và nội dung chuỗi không phải nút nhập nên không bao giờ được đếm. `ts.preProcessFile` (bộ quét nhanh) bị loại: nó không cho biết một câu nhập có phải chỉ kiểu hay không. Gói TypeScript mượn
từ `app/node_modules` như các script khác ở `scripts/` mượn `pg`; ở worktree không có `node_modules` thì tìm ở checkout chính (thư
mục cha của git common dir). Không nạp được TypeScript → lệnh dừng với lời gọi tên (thoát 2), không rơi về regex.

Chuỗi đường dẫn (`path.join(root, "agent/config/…")`, `createRequire(…)("…")` gọi thẳng — gốc giải là đối số chứ không phải tệp —, lệnh shell gọi tệp khối khác) **không** vào số 4.

**Tệp test** nhận theo mẫu khai trong `luat.json`: nằm dưới thư mục `test`, `tests`, `__tests__`, `__mocks__`, `fixtures`, `e2e`, hoặc tên có `.test.`, `.spec.`, `.itest.`. Tệp có chữ «test» trong tên mà không khớp mẫu là tệp chạy thật. `--chi-tiet test` in mọi tệp xếp vào test nhờ mẫu thư mục (không nhờ đuôi) để người soi.
Đếm chúng là việc của BT13b (khối thu tự đứng).

## Chế độ chỉ đo và CI

- `sau-so.mjs` chỉ đọc cây; không ghi tệp nào trừ `--ghi-moc`.
- Thoát 0 với mọi giá trị số. Thoát 2 khi thước hỏng (bảng luật sai khuôn, không nạp được TypeScript, không đọc được git).
- `--ci`: in bảng, chênh lệch so mốc nền, ghi bản markdown vào `$GITHUB_STEP_SUMMARY`; thước hỏng → in `::warning::` gọi tên lỗi
  và thoát 0. Lý do: `scripts/check-ci-test.mjs` cấm `continue-on-error` và `|| true` trong `ci-test.yml`, nên lệnh tự giữ «không đỏ».
- Thước hỏng không trôi im: test của thước (`scripts/ranh-gioi.test.mjs`) chạy trong bước test bắt buộc của job `scripts` (glob
  `scripts/*.test.mjs` đã có), gồm một ca chạy thước trên cây thật đòi thoát 0 và đủ sáu số (không so giá trị).
- CI thêm đúng một bước «sáu số của nền (chỉ đo)» vào job `scripts`; không sửa bước nào khác.

## Mốc nền và «chạy lại ra cùng số»

Mốc còn được đối chiếu với danh sách đo trước viết ở bước thiết kế (`_acceptance/bang-sau-so-cua-nen/probes/moc-du-kien.json`, đo
bằng bản nháp độc lập với lệnh): mục lệch phải có một dòng sổ ghi lý do, nên lệnh không thể lặng lẽ ghi một mốc khác định nghĩa đã
duyệt.

`--ghi-moc` ghi `moc-nen.json`: sha của cây đo, băm bảng luật, sáu số, danh sách từng mục của số 2, 3, 4, 6, số đếm trong test.
JSON không mang giờ chạy nên hai lượt trên cùng cây ra cùng byte. Mốc nền đo trên `origin/main` (một worktree tạm ở sha ấy, lệnh
chạy với `--goc <thư mục>`), không chép số ADR hay số bản thử. `--so-moc` in chênh lệch từng số và mục thêm, mục bớt.

## Lệnh

```
node scripts/ranh-gioi/sau-so.mjs                 # bảng sáu số
node scripts/ranh-gioi/sau-so.mjs --chi-tiet 4    # từng chỗ của số 4 (tệp:dòng → tệp đích, cạnh, tầng)
node scripts/ranh-gioi/sau-so.mjs --json          # máy đọc
node scripts/ranh-gioi/sau-so.mjs --so-moc        # kèm chênh lệch so mốc nền
node scripts/ranh-gioi/sau-so.mjs --ci            # dùng trong CI
node scripts/ranh-gioi/sau-so.mjs --goc <dir> --ghi-moc   # đo cây khác, ghi mốc
```

## Tệp

- `scripts/ranh-gioi/sau-so.mjs` — lệnh và các hàm đo (xuất ra để test).
- `scripts/ranh-gioi/luat.json` — bảng luật, dấu hiệu, danh sách tệp thu, chỗ khai sổ lượt chạy và hợp đồng.
- `scripts/ranh-gioi/moc-nen.json` — mốc nền.
- `scripts/ranh-gioi.test.mjs` — test (ngoài thư mục vì CI chỉ chạy glob `scripts/*.test.mjs`, và `scripts/suite-neu-doi.mjs`
  đòi bước test giữ nguyên glob đó).
- `.github/workflows/ci-test.yml` — thêm một bước.
- `_acceptance/config.yaml` — không đổi; evals gọi lệnh trực tiếp.

## Không làm

- Chặn PR theo số (BT14 chuyển rào sang chặn).
- Đếm chuỗi đường dẫn, lời gọi lệnh chéo khối và chỗ gọi vào khối thu (BT13b).
- Tính tỉ lệ lượt chạy bằng truy vấn DB (BT5, BT6 thêm phép đo khi có sổ).
- Kiểm hợp đồng phủ đủ mọi nguồn đang thu (BT3).
- Sửa mã thu, lệnh hằng ngày, lịch launchd (làn ZCode, và mục 77 «Lời này KHÔNG phủ»).
- Sửa số «hôm nay» trong ADR-0020: ghi số đo lại ở ROADMAP §2 khi gộp.

## Rủi ro

- Danh sách tệp thu khai tay: một tệp thu mới đặt ngoài `collector/` mà không khai thì số 3 không thấy. Ghi ở Known limits; BT13
  chốt lại danh sách khi gom.
- Dấu hiệu gọi model là danh sách: đường gọi model mới (gói khác, điểm gọi khác) không thấy cho tới khi thêm dấu hiệu.
- Số 6 đọc chữ của tệp lịch chạy, không lần theo tệp con mà nó gọi.
