---
schema_version: 1
feature: Hai tệp chạy thật trong đường ống còn gọi thẳng nhà cung cấp model (nháp nhãn PL35, bench trích xuất) chuyển sang một cửa của agent — model theo cấu hình, trần tiền của lượt, mỗi lời gọi một dòng ai_calls
slug: mot-cua-goi-model
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-20T17:01:00Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-20-mot-cua-goi-model-design.md
lo_trinh_ma: BT9
---

# Acceptance Contract: mot-cua-goi-model

## Context

Hàng BT9 «một cửa gọi model», mốc MSD4 (vòng học), hàng nền — miễn số trên màn. Ý định (ADR-0020 điều 1): agent gọi model
qua một cửa; còn tệp gọi ngoài cửa thì không có một chỗ đặt trần tiền, đổi model hay ghi xuất xứ.

Thước: số 2 của `node scripts/ranh-gioi/sau-so.mjs`. Ngày 20/12 nó đếm **2** tệp (`pipeline/label-nhap-ghep.mjs`,
`pipeline/scripts/bench-extraction.mjs`); ô cơ hội ghi 4 là số lúc cắt hàng. Đích 0, đo lại bằng chính lệnh ấy.

Lối làm (chi tiết ở design doc):
- cửa một lời `agent/src/runtime/cua.ts` (`moCua`) chạy qua `runAgent`, thêm trần tiền cộng dồn của lượt, kiểu đầu ra và
  trace của người gọi;
- mặt stdio `agent/src/runtime/cua-dong.ts` cho tiến trình ngoài agent; bên gọi chung của đường ống `pipeline/lib/cua-agent.mjs`
  (đường ống không được nhập mã agent — bảng luật `scripts/ranh-gioi/luat.json`);
- `label-nhap-ghep.mjs` và nhánh llm của `bench-extraction.mjs` gọi qua cửa; hai việc mới trong `agent/config/model-agent.json`.

Đã đọc trang tri thức `onehub-invest-tri-thuc:wiki/chu-de/quy-hoach-nen-du-lieu.md`; áp: cửa và bên gọi không mang tên bảng,
trường hay luật bất động sản, không dựng lõi chung hay khuôn gói lĩnh vực (AC-9 đo phần đầu).

Tiền model của vòng: lượt so trước/sau (AC-10) ước ≈ 0,02 USD (20 lời nháp + 10 lời bench, Haiku). Bản sau của mỗi tệp chạy với
trần cửa 0,05 USD (`--tran-usd 0.05`, cửa tự dừng ở trần); bản trước của nháp (gọi thẳng, 10 lời) không có trần cửa, ước ≈ 0,007 USD.
Tổng không vượt 0,11 USD kể cả khi mọi lời chạm trần token ra. Test và eval còn lại dùng máy chủ giả, không tốn tiền.

## Criteria

**AC-1** — Cửa một lời theo cấu hình
- Given việc `viec-thu` khai trong tệp cấu hình model (model, đường, `tran_usd`)
- When người gọi `moCua("viec-thu").goi({system, input, trace})`
- Then đúng một lời tới nhà cung cấp, mã gọi và trần token ra lấy từ cấu hình (thân không có `temperature`, chỉ các khoá
  `max_tokens`, `messages`, `model`, `system`), và đúng một dòng sổ `ai_calls` với `viec = viec-thu`, `trace` = trace người gọi.

**AC-2** — Đầu ra không dùng được thì sổ ghi lỗi
- Given kiểu đầu ra `json-object`
- When nhà cung cấp trả đầu ra cắt ở trần token, rỗng, không phải object JSON hoặc bị từ chối
- Then dòng sổ của lời đó `ok = false`, `loi = dau-ra:<dạng>`; đầu ra lành cùng fixture thì `ok = true`, `loi` null.

**AC-3** — Trần tiền cộng dồn của lượt
- Given trần của lượt đã gần cạn (ước token vào + trần token ra của lời kế vượt phần còn lại)
- When người gọi gửi lời kế
- Then cửa không gửi, ném lỗi lớp `het-tran`; trần rộng cùng fixture thì gửi. Lời đang bay (gửi song song, chưa trả) giữ chỗ
  phần ước tối đa của nó trong trần: ba lời cùng lúc dưới trần chỉ đủ một lời thì một lời gửi, hai lời `het-tran`.

**AC-4** — Lớp lỗi ra khỏi cửa, không chép thân nhà cung cấp
- Given nhà cung cấp trả 402, 401; việc không khai trong cấu hình
- When lời gọi chạy
- Then lỗi mang lớp `het-tien`, `khoa`, `cau-hinh`; lời lỗi vẫn có một dòng sổ `ok = false`; dòng lỗi gửi ra tiến trình ngoài
  chỉ mang tên lớp và mã HTTP, không chép chữ trả lời của nhà cung cấp.

**AC-5** — Mặt stdio và bên gọi của đường ống
- Given tiến trình `cua-dong.ts` và bên gọi `moCuaAgent`
- When mở cửa, gửi nhiều lời, gửi dòng hỏng, tiến trình chết giữa lời, việc không khai
- Then dòng sẵn sàng đầu tiên mang model và trần; mỗi lời một dòng trả cùng id; dòng hỏng lớp `khac`; dòng kết mang số USD đã
  chi; tiến trình chết → lời đang chờ và lời sau nhận lớp `chet`, không treo; việc không khai → `san:false` lớp `cau-hinh`,
  thoát 2.

**AC-6** — Nháp PL35 đi qua cửa
- Given `label-nhap-ghep.mjs` mở cửa việc `label-nhap-ghep`
- When nháp một lát
- Then mỗi lời gửi lời dặn + chữ vào như bản cũ, `max_tokens = MAX_TOKEN_RA` (8000) ở cả đối số mở cửa và từng lời, kiểu
  `json-object`, trace `<lát>/<item_id>`; lớp `het-tien`, `khoa`, `het-tran`, `cau-hinh`, `chet` dừng lát sau đúng một lời,
  lỗi máy chủ thì đi tiếp; bảy dạng trả lời và tệp `--ghi-dang` giữ nguyên; đường ống không còn câu ghi `ai_calls`; đầu-cuối
  với tiến trình cửa thật và máy chủ Anthropic giả: `POST /v1/messages`, model `claude-haiku-5-5`, 402 bài đầu → dừng lát.

**AC-7** — Sổ ai_calls đầu-cuối trên bảng thật
- Given cụm dùng một lần, lược đồ tạm dựng từ `db/migrations/052_ai_calls.sql`, tiến trình cửa thật, máy chủ giả
- When nháp ba bài (đạt · cắt · lỗi 400)
- Then đúng ba dòng `ai_calls` (`khach = pipeline`, `viec = label-nhap-ghep`, ok `[true,false,false]`, `loi` thứ hai
  `dau-ra:cat-max-tokens`, trace `hai-khu-ghep/1..3`, token `[[300,120],[300,8000],[null,null]]`), không chữ bài, không chữ
  lỗi nhà cung cấp; lược đồ không có bảng → lát vẫn chạy hết.

**AC-8** — Bench trích xuất đi qua cửa
- Given `bench-extraction.mjs`
- When chạy không cờ, và chạy với `--llm`
- Then không cờ: chỉ nhánh regex, không mở cửa; `--llm`: nhánh llm mở cửa việc `bench-extraction`, kiểu `json-object`, dừng
  khi lớp `het-tien`, `khoa`, `het-tran`, `cau-hinh`, `chet`; không còn `OLLAMA_URL`; các chuỗi in mà
  `app/tests/ops-nhan-theo-context.test.tsx` đọc giữ nguyên; đầu ra cửa báo hỏng (`loi_ra`) đếm là lời lỗi. Nối vòng với
  tiến trình cửa thật và máy chủ giả: mỗi lời một dòng `ai_calls` trên bảng thật.

**AC-9** — Rào ranh giới
- Given cây của nhánh
- When chạy `node scripts/ranh-gioi/sau-so.mjs`
- Then số 2 = 0 (từ 2), số 4 không tăng (20); `cua.ts`, `cua-dong.ts`, `cua-agent.mjs` không chứa tên bảng hay trường lĩnh
  vực (danh sách cấm ở eval).

**AC-10** — So trước và sau trên cùng mẫu
- Given bản main và bản nhánh của mỗi tệp chuyển, cùng mẫu
- When chạy lượt so (nháp: 10 bài đầu lát `hai-khu-ghep` trên DB máy thu, `--lam-lai`, câu ghi nháp bị chặn trong tiến trình;
  bench: cùng snapshot, nhánh regex hai bản + nhánh llm bản sau với `BENCH_LIMIT=10`, trần cửa 0,05 USD)
- Then `evidence/so-truoc-sau.md` ghi sha hai bản, phân bố dạng trước/sau, số ô nháp khớp, số F1 regex hai bản giống hệt, số
  dòng `ai_calls` của lượt sau bằng số lời gọi, bench llm ít nhất 8/10 tin ra object; bộ soát `probes/so-truoc-sau.mjs --kiem` đọc tệp thô và đỏ khi lệch.

## Coverage

Trục (mỗi trục một ô ít nhất một AC):
- Đường vào cửa: trong agent (`moCua`) → AC-1..4 · qua stdio → AC-5 · bên gọi đường ống → AC-5, AC-6, AC-8.
- Kết cục lời gọi: thành công → AC-1 · đầu ra hỏng → AC-2 · hết trần lượt → AC-3 · lỗi nhà cung cấp (hết tiền, khoá, máy chủ,
  400) → AC-4, AC-6, AC-7 · cấu hình sai, thiếu khoá → AC-4, AC-5, AC-6 · tiến trình chết → AC-5, AC-6.
- Sổ: dòng mỗi lời → AC-1, AC-7 · không chữ → AC-4, AC-7 · bảng thiếu → AC-7.
- Tệp chuyển: nháp PL35 → AC-6, AC-7, AC-10 · bench → AC-8, AC-10.
- Rào: thước số 2, số 4, lĩnh vực trong cửa → AC-9.
Thước CE: mỗi tệp đếm ở thước số 2 lúc mốc có một AC chuyển + một phần so trước/sau.

## Đường đo

- Thước số 2 (đích 0, mốc 2): số in bởi `node scripts/ranh-gioi/sau-so.mjs --chi-tiet 2` · AC-9 bảo đảm.
- «Mỗi tệp chuyển có so trước/sau trên cùng mẫu»: `evidence/so-truoc-sau.md` + bộ soát · AC-10.
- «Mỗi lời gọi có một dòng trong ai_calls»: AC-1 (đơn vị), AC-7 (bảng thật), AC-10 (lượt thật trên DB máy thu: số dòng sổ của
  lượt sau = số lời gọi).

## Out of scope

- Chuyển các agent khác đang gọi `runAgent` (đọc gộp S03, cổng ảnh, chấm bóng…) sang `moCua` — chúng đã đi qua cửa của runtime.
- Đổi model mặc định, thêm đường gọi hay nhà cung cấp mới.
- Đổi bảng `ai_calls` (không migration); dạng cột `model`, `loi` theo khuôn `runAgent` có sẵn.
- Lõi chung hay khuôn gói lĩnh vực cho cửa (trang tri thức «điều không làm lúc này»).

## Hạn chế đã biết

Vòng này sửa ba tệp test đường ống cho khớp cửa (ca gọi thẳng nhà cung cấp dời về `agent/tests/`) mà KHÔNG sửa hồ sơ đã ký trỏ
tới chúng (giám sát duyệt ở yêu cầu P5-3, 20/12). Các eval dưới đây mô tả cơ chế cũ; sau khi BT9 gộp và ký, một hàng dọn (giám sát
cấp mã) đánh dấu chúng `status: not-run` kèm `superseded_by: mot-cua-goi-model#AC-6` (AC-7 cho E4b). Chữ ký Cổng Bằng chứng của
hồ sơ này phủ luôn việc thay ấy.

| Hồ sơ | Eval | Vì sao không còn đúng |
|---|---|---|
| va-nhap-ghep-luu-dang-tra-loi | E8 | Lệnh `label-nhap-ghep-hoi-quy.sh` đòi hai tệp test cũ chỉ thêm dòng so với 8d5b77da5; vòng này viết lại ca gọi thẳng thành ca qua cửa → lệnh đỏ ở lần ghim lại kế. |
| va-nhap-ghep-luu-dang-tra-loi | E4 | Expected «đúng 3 INSERT INTO ai_calls» của đường ống; nay đường ống 0 câu ghi sổ, cửa ghi (VNG-AC-4 mới đo điều ấy). Lệnh vẫn xanh. |
| va-nhap-ghep-luu-dang-tra-loi | E4b | Expected «lược đồ không bảng → một WARN 42P01» và cột theo `SQL_AI_CALL`; nay bộ ghi của cửa ghi dạng cột `runAgent`, lỗi bảng thiếu không in WARN. Lệnh vẫn xanh. |
| va-nhap-ghep-luu-dang-tra-loi | E1 | Expected nhắc «fetch giả nhận max_tokens 8000» của đường Gateway và thông điệp đỏ gọi tên «anthropic»/«gateway»; nay trần đi qua đối số cửa, thông điệp gọi tên «loi»/«doi-so». Lệnh vẫn xanh. |
| goi-thang-anthropic | E8 | Expected «thiếu khoá ném lỗi gọi tên biến», «tự lùi → chuyen-duong, 3 bài qua Gateway»; nay thiếu khoá → lớp cau-hinh dừng lát, tự lùi nằm trong cửa (agent/tests). Lệnh vẫn xanh. |

## Notes

- `tap-nhan-ghep-tin-hai-khu` (pl35_ham, pl35_db) và `ops-nhan-theo-context` cũng chạy tệp vòng này đổi; expected của chúng vẫn
  đúng (đã đọc từng eval), không vào bảng trên.
- Đường nền chạy sau khi mã của vòng đã viết (thứ tự S1 lệch: mã viết trước khi lượt nền được cấp); dòng đỏ của nền phải đọc
  với điều ấy.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-21:
  - Ngoài-1: bench dừng sớm (hết tiền, hết trần, sai khoá) vẫn ghi «pass» kèm F1 sai lên trang Ops; đo lại là có số đúng.
  - Ngoài-2: cửa không kiểm trần token và kiểu đầu ra của từng lời; hiện mọi bên gọi đều gửi đúng.
  - Ngoài-3: sổ `ai_calls` hỏng hay thiếu bảng thì nháp vẫn chạy mà không có cảnh báo.
  - Ngoài-5: bench dừng giữa chừng vì trần tiền vẫn hiện điểm thấp giả ở trang Ops.
  - Ngoài-6: sổ chi phí không ghi được thì cả nháp lẫn bench đều không báo.
  - Ngoài-7: bộ soát chữ lĩnh vực trong cửa không bắt được từ «toà».
  - Ngoài-8: phép đo «bench dừng khi gặp lỗi» chỉ thử một trong năm lớp lỗi.
  - Ngoài-9: ca BT9-E1 chỉ kiểm có trường model, không kiểm đúng tên model (ca khác có kiểm).
  - Ngoài-10: chiều đỏ của VNG-AC-1 dùng số viết tay, chưa chứng được nó bắt lỗi thật.
  - Ngoài-11: dữ liệu giả của dòng trả không giống dòng cửa thật ghi khi đầu ra hỏng.
  - Ngoài-12: bảng dạng đầu ra bị từ chối thiếu nhánh `content_filter`.
  - AC-10 (Treo-11): bộ soát so trước/sau không tự phát hiện khi mã cửa đổi mà chưa đo lại.
