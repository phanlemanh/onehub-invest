---
schema_version: 1
feature: Nháp nhãn ghép PL35 thôi hỏng «không phải object JSON» — trần token ra đủ cho thinking của Haiku 5.5, mỗi lời gọi lưu dạng trả lời và ghi sổ ai_calls
slug: va-nhap-ghep-luu-dang-tra-loi
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [data, cli]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-01T04:03:25Z
design_doc: docs/superpowers/specs/2026-12-01-va-nhap-ghep-luu-dang-tra-loi-design.md
---

# Acceptance Contract: va-nhap-ghep-luu-dang-tra-loi

## Context

Việc phụ P4-208 (18/11), GS cắt thành hàng nhỏ dãy U1 (chủ mã PL35). `pipeline/label-nhap-ghep.mjs` nháp nhãn toà · trục · căn
cho lát `hai-khu-ghep`; 117/345 lời gọi hỏng cùng câu «không phải object JSON», không lưu trả lời, không ghi `ai_calls`. Đo
01/12 (DB máy thu chỉ đọc, `--thu`): lát còn 117 thẻ chưa nháp, 0 nhãn người; với trần 600 hiện tại, 4/5 lời gọi Haiku 5.5 dừng
`max_tokens` vì khối thinking ăn trần, JSON bị cắt. Chẩn đoán và bảng phủ ca: design doc.

## Criteria

### AC-1 — Trần token ra đủ cho thinking, hai đường
Given tác tử đường anthropic (client giả ghi tham số) và đường gateway (fetch giả ghi thân yêu cầu),
When mỗi đường gọi một bài,
Then tham số gửi đi mang `max_tokens` = `MAX_TOKEN_RA` = 8000, bằng đúng hằng `MAX_TOKEN_RA` của
`agent/src/enrich/doc-gop-s03/doc.ts`; đường anthropic không gửi `thinking` hay `temperature`. Đột biến trần về 600 thì ca đỏ
gọi tên đường.

### AC-2 — Bảy dạng trả lời
Given ma trận viết trước bảy ca (refusal · object trong rào ```json · cắt ở `max_tokens` · chữ rỗng · mảng · không ngoặc ·
JSON hỏng) và hai ca ưu tiên (object đủ mà stop `max_tokens`; stop `length` của gateway),
When gọi `dangTraLoi({ text, stop })`,
Then mỗi ca ra đúng một dạng trong `tu-choi`, `object`, `cat-max-tokens`, `rong`, `mang`, `khong-ngoac`, `json-hong`; số ca =
số dạng + 2; lớp dạng xuất khẩu đúng bảy phần tử.

### AC-3 — Lỗi mang dạng, lát đếm theo dạng
Given tác tử trả lần lượt: object, chữ bị cắt (`max_tokens`), mảng, và một lỗi gọi không phải dạng,
When `nhapLat` chạy lát,
Then lỗi đọc mang thông điệp «trả lời của model không phải object JSON (dạng: <dạng>)»; `kq.dang` đếm
`{object:1, cat-max-tokens:1, mang:1, loi-goi:1}`; lệnh in một dòng «dạng trả lời: …» theo đúng số đó; `kq.loi` = 3.

### AC-4 — Sổ ai_calls mỗi lời gọi, không chép chữ
Given client pg giả ghi câu lệnh và lát bốn bài (đạt · cắt · mảng · lỗi gọi), và bảng `ai_calls` thật dựng từ 052 trong lược đồ tạm,
When `nhapLat` chạy không `--thu`,
Then mỗi lời gọi đúng một câu `INSERT INTO ai_calls` (trên bảng thật: đúng số dòng, không một dòng WARN nào) với `khach='pipeline'`, `viec='label-nhap-ghep'`, model, token, độ trễ ≥ 0, `ok`,
`loi` ∈ {null, `dang:<dạng>`, tên lớp lỗi} dài ≤ 80, `trace = <lát>/<item_id>`; không tham số nào chứa chữ bài hay chữ trả lời.
Cùng lát chạy `--thu` → 0 câu ghi `ai_calls`. Câu ghi `ai_calls` lỗi (bảng thiếu) → một dòng `JOB WARN [label-nhap-ghep] ai_calls`
đúng một lần, lát vẫn nháp hết bài.

### AC-5 — Tệp dạng trả lời theo cờ
Given `--ghi-dang <tệp>` và lát như AC-4,
When lệnh chạy (cả `--thu`),
Then dòng đầu tệp ghi xuất xứ (`sha` của mã, `max_token_ra`, model, giờ); sau đó một dòng JSON mỗi lời gọi gồm `item_id`, `dang`,
`ghi_draft`, `stop`, `in`, `out`, `ky_tu`; dòng dạng khác `object` có chữ thì kèm `dau` và `cuoi` (≤ 160 ký tự mỗi bên), dòng
`object` và dòng lỗi gọi không kèm chữ; không cờ thì không tệp nào được ghi.

### AC-6 — Chẩn đoán trên dữ liệu thật
Given lát `hai-khu-ghep` trên DB máy thu (117 thẻ chưa nháp, chỉ đọc),
When chạy lệnh đã vá `--thu --ghi-dang` và lưu bản tóm không chữ vào `evidence/`,
Then `evidence/chan-doan.md` ghi số dạng trước (trần 600) và sau (trần 8000) kèm lệnh đo, khớp từng số với
`evidence/dang-sau.jsonl` (đếm lại bằng máy); dòng đầu của tệp có `sha` là tổ tiên của HEAD và `max_token_ra` = 8000; sau sửa:
lời gọi dạng `object` ≥ 95% số lời gọi (mỗi lời gọi `object` là một thẻ được ghi nháp, kể cả ô rỗng — 95% của 117 = 112 thẻ,
tức ô màn ≥ 344/349, trên ngưỡng 340 của AC-7), `cat-max-tokens` = 0; tệp evidence không chứa chữ bài.

### AC-7 — Lời áp đủ năm thứ và số trên màn (judgment)
Given `_acceptance/va-nhap-ghep-luu-dang-tra-loi/ap.md`,
When người ký đọc,
Then tệp có đủ lệnh áp (từ `main`), số chạy thử (lấy từ AC-6), sao lưu trước, cách lùi, lệnh kiểm sau; nêu ô màn `/ops/labels`
lát hai-khu-ghep: thẻ có nháp 232/349 → ≥ 340/349, chi phí ước, và không ghi đè thẻ có nhãn người.

### AC-8 — Hồi quy
Given test cũ của PL35 và lời gọi thẳng (`tap-nhan-hai-khu.test.mjs`, `goi-thang-anthropic.test.mjs`),
When so với `origin/main` và chạy lại,
Then hai tệp chỉ được thêm dòng, trừ đúng một dòng được sửa: `assert.equal(sv.ghi[0].body.max_tokens, 600);` của
`goi-thang-anthropic.test.mjs` (ghim trần cũ — nay ghim `MAX_TOKEN_RA`); không dòng nào khác bị xoá hay sửa; cả hai cùng tệp test
mới đều xanh.

## Coverage

- Trục A — dạng trả lời: bảy dạng + hai ca ưu tiên [AC-2]; lỗi mang dạng, đếm theo dạng [AC-3].
- Trục B — đường gọi: anthropic · gateway cùng trần [AC-1].
- Trục C — chỗ lưu: dòng in [AC-3] · `ai_calls` (ghi · `--thu` · bảng thiếu) [AC-4] · tệp `--ghi-dang` (có cờ · không cờ) [AC-5].
- Trục D — dữ liệu thật: trước/sau trên 117 thẻ [AC-6] · lượt áp + số trên màn [AC-7] · hồi quy [AC-8].
- Bảng phủ ca với số đếm DB và cột «ai đọc phía sau»: design doc.

## Out of scope

- `--lam-lai` cho ô toà rỗng do danh bạ thiếu bí danh (46 thẻ gp-toa) — việc danh bạ.
- Đổi model, prompt, tắt thinking hay hạ effort — chưa có số đo chất lượng nháp.
- Sổ `ai_calls` cho các lệnh gọi model khác.
- Màn `/ops/labels` — không đổi mã màn; số trên màn đổi nhờ lượt áp.

## Đường đo

- Ô màn `/ops/labels` lát hai-khu-ghep: thẻ có nháp 232/349 → ≥ 340/349 sau lượt áp ← AC-7 (lệnh kiểm sau trong `ap.md`).
- Tỉ lệ lời gọi đọc được: 1/5 (trần 600, mẫu) → ≥ 95% (trần 8000, 117 thẻ) ← AC-6.
- `ai_calls` có dòng `viec='label-nhap-ghep'`: 0 → bằng số lời gọi của lượt áp ← AC-4, lệnh kiểm sau.

## Notes

- Lượt áp (ghi draft 117 thẻ + dòng `ai_calls` trên DB máy thu) đi cùng chữ ký Cổng Bằng chứng theo `ap.md`; áp sau khi PR gộp,
  từ `main`.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-12:
  - Ngoài-1: không đọc được commit gốc thì thước hồi quy E8 cho qua thay vì báo đỏ.
  - Ngoài-2: thiếu DATABASE_URL thì bài kiểm sổ ai_calls tự bỏ qua thay vì dừng bằng lỗi như các bài kiểm khác.
  - Ngoài-3: gõ `--ghi-dang --thu` thì lệnh bỏ qua `--thu` và ghi thật vào DB máy thu.
  - Ngoài-4: lệnh so sánh của git lỗi thì kiểm hồi quy E8 vẫn báo xanh.
  - Ngoài-5: E8 chỉ kiểm không có dòng xoá lạ, không có ca chứng minh phép so đã chạy.
