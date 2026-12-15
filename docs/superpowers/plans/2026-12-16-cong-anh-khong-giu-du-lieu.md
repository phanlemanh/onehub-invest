# AC4 cổng ảnh không giữ dữ liệu — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mọi lời gọi model của cổng ảnh (`hoiCong`) mang cờ không giữ dữ liệu, không huấn luyện lấy từ `tuyChonGui`; DeepSeek thêm khoá Baseten và `reasoning: "none"`; bản cũ làm test đỏ gọi tên cờ.

**Architecture:** `cong-anh.ts` thêm bảng `MA_GATEWAY` (tên → mã Gateway), dựng lại `TEN_MODEL` từ bảng ấy, và truyền
`providerOptions: tuyChonGui(MA_GATEWAY[m])` cùng `reasoning: "none"` (chỉ DeepSeek) vào `generateText`. Test dựng một Gateway giả
HTTP 127.0.0.1 như `vlm-anh-s03.test.ts`, gọi `hoiCong` không tiêm model, đọc thân yêu cầu trên dây. Một probe chạy test mới trên cây
main trước vòng để chứng chiều đỏ.

**Tech Stack:** TypeScript strict, Vercel AI SDK (`generateText`, `createGateway`), `node:test` qua `tsx`, bash.

**Spec:** `docs/superpowers/specs/2026-12-15-cong-anh-khong-giu-du-lieu-design.md` · hợp đồng `_acceptance/cong-anh-khong-giu-du-lieu/contract.md` (đã duyệt 15/12, Hỏi-1: chỉ khoá DeepSeek) · `evals.yaml` E1–E6.

## Global Constraints

- Không gọi model thật: mọi lời gọi tới Gateway giả `127.0.0.1`; `AI_GATEWAY_API_KEY` trong test là `"khoa-gia"`.
- Không chạm DB: sổ `ai_calls` tiêm `recordCall` giả. Không chạy test nào chạm DB :5433 trên Mac mini.
- Ba mã Gateway ghim bằng chữ: `anthropic/claude-haiku-5.5`, `deepseek/deepseek-v4.1-flash-1017`, `zai/glm-5.3-flash`.
- Cờ ghim bằng chữ: `{gateway:{zeroDataRetention:true,disallowPromptTraining:true}}`; DeepSeek thêm `only:["baseten"]` và `reasoning:"none"` ở gốc thân. Haiku, GLM không có `only`, không có `reasoning`.
- Thông điệp đỏ ghim: `AC4 <model> thiếu cờ <tên cờ>` (model là `haiku|deepseek|glm`; tên cờ là `zeroDataRetention|disallowPromptTraining|only|reasoning`).
- `TEN_MODEL` giữ nguyên ba chuỗi: `gateway:anthropic/claude-haiku-5.5`, `gateway:deepseek/deepseek-v4.1-flash-1017`, `gateway:zai/glm-5.3-flash`.
- Test mới chỉ import ký hiệu đã có ở `0c1199a34dae8185a0daac67786a98c14583e7c9`: `hoiCong, moHinh, MODEL_CONG, TEN_MODEL, GLM_MODEL, DEEPSEEK_MODEL, tuyChonGui` (cùng `type ThanCong`). Không import `MA_GATEWAY`.
- Không sửa `vlm-anh-s03.ts`, `doc-gop-s03/cau-hinh.ts`, `models.ts`.

## Review Focus

1. Đường tiêm model (`o.languageModel`, dùng ở test và có thể ở nơi gọi khác) vẫn phải nhận cờ — cờ đặt ở `generateText`, không ở `moHinh`. Ca: model giả nhận `providerOptions.gateway` đúng (Task 1, ca AC4-tiêm).
2. Gateway trả lỗi 500: yêu cầu đã đi vẫn mang cờ, `hoiCong` ném, sổ ghi `ok:false`. Ca: Task 1, ca AC4-lỗi.
3. Môi trường có `ANTHROPIC_API_KEY`: Haiku vẫn đi Gateway giả (đã là AC-1).
4. `tuyChonGui` đổi vì bộ đọc gộp: literal trong test đỏ gọi tên (đã là AC-1).
5. Thứ tự gọi trong ca AC-1 là haiku → deepseek → glm, kiểm cờ ngay sau mỗi yêu cầu, để bản cũ đỏ ở đúng dòng «AC4 haiku thiếu cờ zeroDataRetention» (E4).

---

### Task 1: Cờ trên dây của cổng ảnh (E1, E2, E3, E5)

`independent: false` (Task 2 chạy test của task này)

**Files:**
- Modify: `agent/src/agents/cong-anh.ts` (khai `TEN_MODEL` và lời gọi `generateText` trong `hoiCong`)
- Test: `agent/tests/cong-anh.test.ts` (giữ nguyên năm ca ACT-AC-4, thêm Gateway giả và năm ca mới)

**Interfaces:**
- Consumes: `tuyChonGui(gateway: string)` từ `agent/src/enrich/doc-gop-s03/cau-hinh.ts`; `DEEPSEEK_MODEL` từ `vlm-anh-s03.ts`.
- Produces: `export const MA_GATEWAY: Record<ModelCong, string>` trong `cong-anh.ts`; `TEN_MODEL[m] === "gateway:" + MA_GATEWAY[m]`.

- [ ] **Step 1: Viết test đỏ**

Đầu tệp test (sau import hiện có): dựng Gateway giả như `vlm-anh-s03.test.ts` dòng 13–31 — mảng `yeuCau: {model, json}[]` ghi header
`ai-language-model-id` và thân JSON; công tắc `traLoi500` để trả 500; trả lời thường là
`{"giay_to": false, "lo_nguon": false, "quote": "phòng"}`. Đặt `process.env.AI_GATEWAY_BASE_URL = http://127.0.0.1:<cổng>/gw`,
`AI_GATEWAY_API_KEY = "khoa-gia"`, `AI_SDK_LOG_WARNINGS = false`; `after(() => sv.close())`. Thêm import `after` và `tuyChonGui`.

Hàm `kiemCo(model: string, than: any): void` trong tệp test, kiểm theo thứ tự: `zeroDataRetention === true`,
`disallowPromptTraining === true`, rồi với `deepseek`: `only` deepEqual `["baseten"]`, `reasoning === "none"`; lệch thì
`throw new Error(\`AC4 ${model} thiếu cờ ${ten}\`)`.

Hàm `goiBaModel()` (nhớ kết quả qua một Promise): đặt `ANTHROPIC_API_KEY = "khoa-gia"` (khôi phục giá trị cũ sau), rồi với lần lượt
`haiku`, `deepseek`, `glm`: gọi `hoiCong({model, cau_hoi: CAU, anh_webp_base64: ANH}, {recordCall: async () => {}})` không tiêm model,
lấy yêu cầu vừa tới, gọi `kiemCo(model, json)` NGAY. Trả `{haiku, deepseek, glm}` → `{model: header, json}`.

Các ca:
- `AC4-AC-1 cờ Gateway trên dây theo từng model`: `await goiBaModel()`; header lần lượt ba mã ghim; với từng model
  `deepEqual(json.providerOptions, tuyChonGui(mã))` và `deepEqual(json.providerOptions, <literal>)`; `yeuCau.length` tăng đúng 3.
- `AC4-AC-2 DeepSeek khoá Baseten và tắt lập luận`: DeepSeek `only` deepEqual `["baseten"]`, `reasoning === "none"`; Haiku, GLM
  `!("only" in json.providerOptions.gateway)` và `!("reasoning" in json)`.
- `AC4-AC-3 bộ kiểm cờ đỏ khi gỡ cờ`: đối chứng dương `kiemCo` không ném trên thân nguyên; với mỗi model × mỗi cờ boolean, bản sao
  `structuredClone` xoá cờ → `assert.throws(..., /^AC4 <model> thiếu cờ <cờ>$/)`, đặt `false` → cùng lỗi; DeepSeek xoá `only` và xoá
  `reasoning` → lỗi tương ứng.
- `AC4-tiêm model giả vẫn nhận cờ`: `modelGhi()` sửa để ghi cả `o.providerOptions`; `hoiCong` tiêm model với `deepseek` →
  `providerOptions` deepEqual literal DeepSeek.
- `AC4-lỗi Gateway vẫn mang cờ`: bật 500, gọi `glm` → `assert.rejects`; yêu cầu tới Gateway qua `kiemCo("glm", …)`; `recordCall` nhận
  `ok: false`. Tắt 500 sau ca.

- [ ] **Step 2: Chạy để thấy đỏ**

Run: `cd agent && node --import tsx --test tests/cong-anh.test.ts`
Expected: FAIL; ca AC4-AC-1 đỏ với `AC4 haiku thiếu cờ zeroDataRetention`; năm ca ACT-AC-4 vẫn xanh.

- [ ] **Step 3: Sửa `cong-anh.ts`**

Thêm `import { tuyChonGui } from "../enrich/doc-gop-s03/cau-hinh.js";`. Khai
`export const MA_GATEWAY: Record<ModelCong, string> = { haiku: "anthropic/claude-haiku-5.5", deepseek: DEEPSEEK_MODEL, glm: GLM_MODEL };`
và dựng `TEN_MODEL` bằng `"gateway:" + MA_GATEWAY[m]` cho cả ba. Trong `generateText` thêm
`providerOptions: tuyChonGui(MA_GATEWAY[m])` và `...(m === "deepseek" ? { reasoning: "none" as const } : {})` (như `vlm-anh-s03.ts`).
Sửa chú thích đầu tệp một dòng: cổng ảnh gửi kèm cờ của bộ đọc gộp (AC4).

- [ ] **Step 4: Chạy để thấy xanh**

Run: `cd agent && node --import tsx --test tests/cong-anh.test.ts && cd .. && node --test pipeline/lib/anh-cong-khai.test.mjs`
Expected: PASS mọi ca (5 ACT-AC-4 + 5 AC4), pipeline xanh.
Run: `cd agent && npx tsc --noEmit`
Expected: chỉ còn hai lỗi tồn đọng đã biết ở `loop.ts`/`models.ts`, không lỗi mới ở `cong-anh.ts` hay `cong-anh.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add agent/src/agents/cong-anh.ts agent/tests/cong-anh.test.ts
git commit -m "feat(agent): AC4 cổng ảnh gửi kèm cờ không giữ dữ liệu (cong-anh-khong-giu-du-lieu)"
```

### Task 2: Probe bản cũ đỏ (E4)

`independent: false` (chạy test của Task 1)

**Files:**
- Create: `_acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh` (lệnh `config:executors.script.ac4_ban_cu_do` đã khai)

**Interfaces:**
- Consumes: `agent/tests/cong-anh.test.ts` của HEAD (Task 1).
- Produces: mã thoát 0 khi bản cũ đỏ đúng dòng ghim và bản HEAD xanh; 1 kèm `AC4 bản cũ không đỏ đúng cờ` khi không.

- [ ] **Step 1: Viết probe**

`set -euo pipefail`; gốc = `git rev-parse --show-toplevel`; ghi `git status --porcelain` trước; `T=$(mktemp -d)`;
`git worktree add --detach "$T/cay" 0c1199a34dae8185a0daac67786a98c14583e7c9`; `trap` gỡ worktree (`git worktree remove --force`) và
`rm -rf "$T"`; `ln -s <gốc>/agent/node_modules "$T/cay/agent/node_modules"` (gốc có symlink thì theo đích); chép đè
`agent/tests/cong-anh.test.ts`. Kiểm import của test chỉ trong danh sách ghim ở Global Constraints (grep dòng `import`). Chạy test
cũ bằng `env -u AI_GATEWAY_API_KEY -u ANTHROPIC_API_KEY -u AI_GATEWAY_BASE_URL node --import tsx --test tests/cong-anh.test.ts`
trong `$T/cay/agent`, lưu đầu ra; yêu cầu mã ≠ 0 và đầu ra chứa `AC4 haiku thiếu cờ zeroDataRetention`. Rồi chạy cùng lệnh trong
`<gốc>/agent`; yêu cầu mã 0. In `ban_cu=<mã> ban_moi=<mã>`. Sau trap, so `git status --porcelain` với trước. Lệch bất kỳ → in
`AC4 bản cũ không đỏ đúng cờ` (hay `AC4 probe để lại dấu vết`) và thoát 1.

- [ ] **Step 2: Chạy probe trên HEAD — xanh**

Run: `bash _acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh; echo exit=$?`
Expected: `ban_cu=1 ban_moi=0`, `exit=0`; `git worktree list` không còn cây tạm.

- [ ] **Step 3: Chiều đỏ của probe**

Probe nhận biến `AC4_SHA_CU` (mặc định sha main cũ ở trên). Đặt `AC4_SHA_CU=HEAD`: bản «cũ» đã có cờ nên test xanh → probe phải
in `AC4 bản cũ không đỏ đúng cờ` và thoát 1.
Run: `AC4_SHA_CU=HEAD bash _acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh; echo exit=$?`
Expected: dòng ghim, `exit=1`.

- [ ] **Step 4: Commit**

```bash
git add _acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh
git commit -m "test(acceptance): AC4 probe bản cũ đỏ gọi tên cờ (cong-anh-khong-giu-du-lieu)"
```

### Task 3: Chốt S3

`independent: false`

- [ ] **Step 1:** Chạy `config:executors.test.act_thuan` trọn (không DB) — xanh.
- [ ] **Step 2:** Sàn thiết kế S3 (`design-floor-s3.mjs`, bậc M1, vòng không chạm tệp giao diện → không ghi gì).
- [ ] **Step 3:** `contract.md` → `status: implemented`, sinh lại `PRODUCT-MAP.md`/`LO-TRINH.html`, commit.
- [ ] **Step 4:** S4 chạy cả đường nền S1 còn nợ và các suite chạm DB: xin lượt qua lõi đợt; giám sát xếp sang M5. Không chạy trên Mac mini khi chưa giữ s4.
