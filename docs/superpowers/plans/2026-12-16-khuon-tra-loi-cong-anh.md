# AC5 khuôn trả lời cổng ảnh — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cổng ảnh nhận ảnh sạch trả căn cứ rỗng, Haiku trả lời không bị cắt, bộ bóc chịu được lời trả thật — `loi_model` của lô thử từ 82% xuống dưới 5%.

**Architecture:** Hai tệp mã, hai tệp test mới. Phía pipeline (`anh-cong-khai.mjs`) đổi luật khuôn và câu hỏi; phía agent (`cong-anh.ts`) đổi
tham số gọi model, xử lời trả bị cắt, thay bộ bóc JSON. Test AC5 ở tệp mới để không thêm import vào `cong-anh.test.ts` (probe E4 của AC4).

**Tech Stack:** Node ESM (.mjs, `node --test`), TypeScript + AI SDK 7 (`generateText`, `tsx --test`), Gateway giả `node:http` 127.0.0.1.

**Spec:** `docs/superpowers/specs/2026-12-16-khuon-tra-loi-cong-anh-design.md` · hợp đồng `_acceptance/khuon-tra-loi-cong-anh/contract.md` (đã duyệt 16/12, Hỏi-1 và Hỏi-2 theo khuyến nghị) · evals `_acceptance/khuon-tra-loi-cong-anh/evals.yaml`.

## Global Constraints

- Không gọi model thật trong test; không DB; lệnh chấm `config:executors.test.ac5_thuan`.
- Cờ không giữ dữ liệu của AC4 (`providerOptions: tuyChonGui(MA_GATEWAY[m])`) giữ nguyên, DeepSeek vẫn `only: ["baseten"]` + `reasoning: "none"`.
- Haiku: `reasoning: "none"`, không gửi `temperature`. DeepSeek, GLM: `temperature: 0`. GLM không có khoá `reasoning`.
- `MAX_TOKEN_RA = 1024`, một trần cho ba model, xuất từ `cong-anh.ts`.
- `CAN_CU_SACH = "không thấy giấy tờ hay dấu nguồn"`, xuất từ `anh-cong-khai.mjs`.
- `CAU_HOI_CONG` chứa nguyên văn «hai cờ đều false thì quote là chuỗi rỗng ""» và «không thêm chữ nào ngoài object».
- `finishReason === "length"` → `hoiCong` trả `null`, sổ `{ok: false, loi: "het_token_ra"}`, không ném.
- `docJson`: gom mọi object (không phải mảng) parse được; đúng một → trả; 0 hay ≥ 2 → `null`.
- `cong-anh.test.ts` chỉ được đổi assert vế Haiku của «AC4-AC-2» (không thêm import); ma trận ACT-AC-4 của AC1 giữ 13 ô.

## Review Focus

1. Haiku trả quote là `null` (không phải chuỗi) khi ảnh sạch → vẫn sai khuôn (khuôn đòi chuỗi); ca ở Task 1.
2. Cờ true kèm quote chỉ khoảng trắng → `loi_model`, không `giay_to` với căn cứ rỗng; ca ở Task 1.
3. `finishReason` length với chữ rỗng → `null`, sổ `het_token_ra`, không ném; ca ở Task 2.
4. Lời trả có object lồng (`{"a":{"b":1}}`) ngoài object khuôn → bộ bóc không tách object con thành object thứ hai; ca ở Task 2.
5. Gateway thật có nhận `reasoning: "none"` cho Anthropic hay không — không đo được ở đây (không gọi model thật): Known limit, đo bằng lô thử sau gộp (`het_token_ra` ≤ 1%).

---

### Task 1: Luật quote rỗng và câu hỏi (pipeline)

**Files:**
- Modify: `pipeline/lib/anh-cong-khai.mjs` (`CAU_HOI_CONG`, `dungKhuon`, `kiemCong`, thêm `CAN_CU_SACH`)
- Modify: `pipeline/lib/anh-cong-khai.test.mjs:103` (ô «sai khuôn: quote rỗng» → «sai khuôn: quote rỗng khi có cờ true», `{giay_to: true, lo_nguon: false, quote: "  "}`)
- Create: `pipeline/lib/anh-cong-khai-khuon.test.mjs`

**Interfaces:**
- Produces: `CAN_CU_SACH: string`; `kiemCong` trả `quote === CAN_CU_SACH` cho ảnh sạch quote rỗng.

- [ ] **Step 1: Test E1 «AC5-AC-1 …»** — ma trận bảy ô theo evals E1 (mỗi ô một assert, so `CAN_CU_SACH` với chữ ghim); chiều đỏ: chép mô-đun vào thư mục tạm cạnh tệp (mẫu ACT-AC-3), một bản giữ `dungKhuon` cũ (đòi quote khác rỗng mọi lúc) → thông điệp «AC5-AC-1 ảnh sạch quote rỗng: loi_model, cần cong_khai»; một bản bỏ hẳn phép kiểm quote rỗng → «AC5-AC-1 cờ true quote rỗng: giay_to, cần loi_model».
- [ ] **Step 2: Test E2 «AC5-AC-2 …»** — hai chuỗi ghim có trong `CAU_HOI_CONG`; mẫu ảnh sạch qua `kiemCong` ra `cong_khai`; chiều đỏ trên chuỗi câu hỏi AC1 cũ chép làm hằng → «AC5-AC-2 câu hỏi thiếu luật quote rỗng».
- [ ] **Step 3: Chạy, thấy đỏ** — `node --test pipeline/lib/anh-cong-khai-khuon.test.mjs` → FAIL (`CAN_CU_SACH` undefined / ô ảnh sạch ra loi_model).
- [ ] **Step 4: Sửa mã** — `dungKhuon(t)` nhận `quote.trim() === ""` chỉ khi hai cờ false; `kiemCong` ghi `CAN_CU_SACH` khi quote rỗng; `CAU_HOI_CONG` đổi dòng khuôn quote và thêm hai câu luật.
- [ ] **Step 5: Sửa ô cũ của ma trận AC1** rồi chạy `node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs` → PASS.
- [ ] **Step 6: Commit.**

### Task 2: Tham số gọi, lời trả bị cắt, bộ bóc JSON (agent)

**Files:**
- Modify: `agent/src/agents/cong-anh.ts` (`MAX_TOKEN_RA`, `hoiCong`, `docJson`)
- Modify: `agent/tests/cong-anh.test.ts` (ca «AC4-AC-2»: vế Haiku `reasoning === "none"`, vế GLM giữ `!("reasoning" in …)`)
- Create: `agent/tests/cong-anh-khuon.test.ts`

**Interfaces:**
- Consumes: `kiemCong`, `CAN_CU_SACH`, `CAN_CU_LOI` của Task 1 (ca E6 import thẳng `../../pipeline/lib/anh-cong-khai.mjs`).
- Produces: `MAX_TOKEN_RA = 1024`; `docJson(raw: string): unknown`; `hoiCong` trả `null` khi `finishReason` là `length`.

- [ ] **Step 1: Test E3 «AC5-AC-3 …»** — Gateway giả riêng của tệp (mẫu `cong-anh.test.ts`), ba lời gọi không tiêm model; bộ kiểm tham số `kiemThamSo(m, than)` ném đúng thông điệp ghim; chiều đỏ trên ba bản sao thân Haiku (thêm temperature, bỏ reasoning, trần 200).
- [ ] **Step 2: Test E4 «AC5-AC-4 …»** — ma trận dạng lời trả theo evals E4 cộng ô object lồng (Review Focus 4); chiều đỏ: bộ bóc cũ chép làm hàm phải sai hai ô đã nêu.
- [ ] **Step 3: Test E5 «AC5-AC-5 …»** — Gateway giả có công tắc trả `finishReason {unified: "length"}` (JSON dở · object trọn rồi đuôi cắt · chữ rỗng) và `stop`; sổ đúng một dòng mỗi lời gọi.
- [ ] **Step 4: Test E6 «AC5-AC-6 …»** — `kiemCong` với `goiModel = (than) => hoiCong(than, {recordCall})` qua Gateway giả: ảnh sạch rào json → `cong_khai` + `CAN_CU_SACH`; length → `loi_model` + `CAN_CU_LOI.sai_khuon` + sổ `het_token_ra`; mẫu sạch rồi cờ true → `loi_model`.
- [ ] **Step 5: Chạy, thấy đỏ** — `cd agent && node --import tsx --test tests/cong-anh-khuon.test.ts` → FAIL.
- [ ] **Step 6: Sửa mã** — `generateText` nhận `maxOutputTokens: MAX_TOKEN_RA`, `temperature: 0` chỉ khi khác Haiku, `reasoning: "none"` cho Haiku và DeepSeek; `r.finishReason === "length"` → đặt `loi = "het_token_ra"`, trả `null`; sổ `ok: loi === null`. `docJson`: quét từng `{`, tìm `}` khớp theo độ sâu, bỏ qua ngoặc trong chuỗi JSON (theo dấu `"` và `\`); object parse được thì nhận và nhảy qua đoạn của nó (object con không đếm riêng).
- [ ] **Step 7: Sửa ca AC4-AC-2**, chạy `npx tsc --noEmit` (agent) và lệnh `ac5_thuan` trọn → PASS.
- [ ] **Step 8: Commit.**
