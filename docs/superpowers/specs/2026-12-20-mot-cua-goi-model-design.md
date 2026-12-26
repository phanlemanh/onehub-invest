# BT9 một cửa gọi model (mot-cua-goi-model) — thiết kế

Hàng BT9 của `docs/plan/lo-trinh.json`, mốc MSD4. Hồ sơ `_acceptance/mot-cua-goi-model/`.

## Vấn đề

ADR-0020 điều 1: agent gọi model qua một cửa. Thước số 2 của `node scripts/ranh-gioi/sau-so.mjs` đếm tệp chạy thật ngoài
`agent/` còn gọi nhà cung cấp model. Ngày 20/12 nó đếm 2 tệp (ô cơ hội ghi 4 — số của lúc cắt hàng; hai tệp đã được làm
trước đó):

| Tệp | Gọi model thế nào | Thiếu gì |
|---|---|---|
| `pipeline/label-nhap-ghep.mjs` | Tự giữ bảng chọn model, gọi thẳng SDK Anthropic hoặc HTTP Gateway, tự lùi, tự ghi `ai_calls` | Không có trần tiền của lượt; bảng model là bản chép của agent (test canh lệch); sổ do đường ống tự ghi theo khuôn riêng |
| `pipeline/scripts/bench-extraction.mjs` | Nhánh llm gọi Ollama máy (`OLLAMA_URL`) | Model máy đã bỏ từ MH1 (21/11) — nhánh chết; không sổ, không trần |

Tệp gọi ngoài cửa thì không có một chỗ để đặt trần tiền, đổi model hay ghi xuất xứ.

## Lối chọn

**Cửa một lời trong `agent/src/runtime/cua.ts`.** `moCua(viec)` đọc model, đường, trần tiền của việc ở
`agent/config/model-agent.json`, mỗi lời đi qua `runAgent` (lối có sẵn: hai đường anthropic/gateway, tự lùi, phân lớp lỗi,
ghi `ai_calls`, trace JSONL). Cửa thêm ba thứ `runAgent` chưa có cho người gọi một lời:
- trần tiền cộng dồn của lượt: lời kế có thể vượt trần (ước token vào + trần token ra) thì không gửi, lớp `het-tran`;
- kiểu đầu ra (`chu` | `json-object`): đầu ra cắt ở trần token, rỗng, không phải object JSON hay bị từ chối → dòng sổ
  `ok=false`, `loi = dau-ra:<dạng>` (trước đây sổ ghi `ok=true` cho mọi lời gọi HTTP thành công);
- trace của người gọi (`traceSo`) vào cột `trace` của sổ, thay đường tệp trace.

**Đường ống gọi cửa bằng tiến trình con, không nhập mã agent.** Bảng luật `scripts/ranh-gioi/luat.json` cho `pipeline`
nhập `db` và `lib` thôi (thước số 4). Nên cửa mở thêm một mặt stdio: `agent/src/runtime/cua-dong.ts` (mỗi dòng một JSON,
cùng lối `mau-soat-cuon-chieu.mjs` chạy bộ đọc gộp bằng `node --import tsx`). Bên gọi chung của đường ống ở
`pipeline/lib/cua-agent.mjs` (`moCuaAgent`): mở một tiến trình mỗi lượt, mỗi lời một id, tiến trình chết thì lời đang chờ
nhận lớp `chet`, không treo. Lối nhập thẳng mã TS bị loại vì phạm bảng luật số 4.

**Lỗi ra khỏi cửa chỉ mang tên lớp + mã HTTP.** Thông điệp lỗi của SDK chép cả thân trả lời của nhà cung cấp; cửa chỉ cho
lỗi của chính nó (`cau-hinh`, `het-tran`) mang chữ. Cùng luật cột `loi` của `ai_calls` (PL29).

**Hai tệp chuyển:**
- `label-nhap-ghep.mjs`: bỏ bảng chọn model, hai bộ gọi, tự lùi và câu ghi sổ; giữ lời dặn và chữ vào y nguyên, giữ trần
  8000 token ra (gửi qua cửa), giữ bảy dạng trả lời và tệp `--ghi-dang`. Lớp `het-tien`, `khoa`, `het-tran`, `cau-hinh`,
  `chet` dừng lát; lỗi khác đi tiếp. Việc «label-nhap-ghep» trong `model-agent.json`: Haiku, trần 1 USD/lượt (lát hai khu
  ~117 lời ≈ 0,08 USD theo giá cấu hình). `--thu` vẫn gọi model nên cửa vẫn ghi sổ — mỗi lời gọi một dòng, không ngoại lệ.
- `bench-extraction.mjs`: nhánh llm bật bằng `--llm`, qua cửa việc «bench-extraction» (Haiku, trần 0,2 USD). Nhánh regex và
  các chuỗi in mà `app/tests/ops-nhan-theo-context.test.tsx` đọc giữ nguyên. Bỏ Ollama (MH1).

Dòng sổ đổi dạng ở hai chỗ: cột `model` theo khuôn của `runAgent` (`<đường>:<mã gọi>`, như mọi agent khác), cột `loi` theo
lớp của cửa (`dau-ra:cat-max-tokens` thay `dang:cat-max-tokens`; lỗi gọi ghi tên lớp lỗi thay chữ `goi`).

## Điều không làm

Đã đọc trang tri thức `onehub-invest-tri-thuc:wiki/chu-de/quy-hoach-nen-du-lieu.md` (đoạn «điều không làm lúc này»). Áp: cửa
và bên gọi không mang tên bảng, trường hay luật bất động sản (lời dặn, chữ vào, cách đọc đầu ra ở lại người gọi); không dựng
lõi chung hay khuôn gói lĩnh vực — cửa là một hàm và một tiến trình stdio trong `agent/src/runtime`.

Ngoài phạm vi: đổi model mặc định, thêm đường gọi mới, chuyển các agent khác đang gọi `runAgent` sang `moCua`, đổi bảng
`ai_calls` (không migration).

## So trước và sau

Bắt khi của hàng đòi mỗi tệp chuyển có so kết quả trước và sau trên cùng mẫu:
- `label-nhap-ghep`: bản main và bản nhánh, cùng 10 bài đầu lát `hai-khu-ghep`, `--thu --ghi-dang` (không ghi nháp), so
  phân bố dạng trả lời và từng ô của nháp. Ước 20 lời ≈ 0,015 USD.
- `bench-extraction`: nhánh regex bản main và bản nhánh trên cùng snapshot mẫu phải in số F1 giống hệt; nhánh llm chỉ có bản
  sau (bản trước gọi Ollama đã gỡ) — chạy `--llm` với `BENCH_LIMIT=10`, ước < 0,005 USD.
Lượt so chạy dưới khoá `s4` (đọc DB máy thu, cửa ghi `ai_calls`); kết quả ghi `evidence/so-truoc-sau.md`, bộ soát thuần
`probes/so-truoc-sau.mjs --kiem` đối chiếu.
