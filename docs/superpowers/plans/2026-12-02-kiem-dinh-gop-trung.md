# GT4 kiem-dinh-gop-trung Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một lượt tuần cho Haiku gom mù mẫu bản chữ S03, so với khoá gom, ghi tỉ lệ gộp nhầm/tách nhầm kèm cận Wilson và thẻ cặp lệch; Ops hiện số và thẻ.

**Architecture:** Module agent `agent/src/enrich/gom-mu-s03/` (mẫu → gom → so sánh → ghi), CLI `agent/scripts/gom-mu-s03.ts`, nối sau PL34 trong `pipeline/doc-gop-hang-ngay.sh`. Ops đọc `dq_check_results` và `review_queue`. Không migration, không sửa route `/api/v1/ops`, không ghi vào tin.

**Tech Stack:** TypeScript (agent, tsx, node:test), AI SDK + Anthropic SDK qua đường PL30, Postgres, Next.js 16 + ReUI (app), bash.

**Spec:** `docs/superpowers/specs/2026-12-02-kiem-dinh-gop-trung-design.md` + `_acceptance/kiem-dinh-gop-trung/contract.md` + `evals.yaml`.

## Global Constraints

- `viec = 'gom-mu-s03'` cho mọi dòng `ai_calls`; `trace = 'gom-mu:<tuần ISO>'` (dùng để cộng tiền tuần).
- `dq_check_results.check_name = 'gt4-gom-mu'`, `entity ∈ {'gop-nham','tach-nham'}`, `detail` JSON có `tuan, k, n, ti_le, thap, cao, model, so_loi, usd, loai`.
- Thẻ: `item_type = 'data_quality'`, `item_id = 'gom:<tuần>:<post A>|<post B>'` (A < B theo chuỗi), tối đa 30 thẻ/tuần.
- Trần tiền TUẦN mặc định 1 USD (Hỏi-1 trên thẻ cuối — trần tuần, khuyến nghị đã duyệt), tính từ token × giá USD/1M của `agent/config/doc-gop-s03.json`.
- Tầng: nặng ≥30, vừa 10–29, nhẹ 3–9 bản chữ/tuần; 4 người/tầng; ≤30 bản chữ/người; chỉ bản chữ có bài trong tin S03 sống (`sale_offers.source = 'S03'`).
- Model chỉ trong `MODEL_DUYET`; model không nhận `offer_id`, khoá luật, tên nhóm, `sender_id` thật.
- Nhãn audit ở `research-local/s03-gom-tin-audit-20261109/` của checkout chính; kho chỉ có `agent/tests/fixtures/gt4-nhan-nen-bam.json` (băm + số đếm). Băm: `nhan-gop-80.csv` = `dc771e39eee082c0c78853eb6035b8e7994213d1ec31cf4886c6809dc93e4d57`, `nhan-tach-40.csv` = `4d5640e44c4a4cbc2828b8ffa28106d797637dce14cd6b9364077684a82ba35c`; đếm gộp `{cung:34,khac:20,ro:18,tim:3,"khong-biet":5}`, tách `{cung:6,khac:20,"khong-biet":3,"khong-phai-tin":1,ro:10}`.
- Mac mini: chỉ chạy test thuần (E1–E5, E9); test DB (E6–E8, E10, E12) chỉ trong lượt S4 có khoá hoặc soát M5.
- UI theo ReUI: `Table`, `Badge` từ `@/components/reui/badge`, `Skeleton`, Alert lỗi có nút «Thử lại»; chữ UI tiếng Việt.

## Review Focus

1. Người gửi có >30 bản chữ (tầng nặng tới 1.387) — mẫu cắt đúng 30, chọn ngẫu nhiên theo hạt giống tuần, không lấy 30 đầu.
2. Model trả mã bản chữ không có trong yêu cầu hay lặp mã ở hai nhóm — lời đó tính hỏng, không tự sửa.
3. Tuần không có tầng nào đủ 2 người → lượt vẫn ghi dòng với `n` thật (có thể 0), Wilson (0,0) = [0,0], không chia cho 0.
4. Chữ bài chứa SĐT viết cách (`09 12 345 678`, `+84 912…`) — che trước khi vào thẻ.
5. Hai lượt chạy chồng (đêm và tay) — khoá advisory riêng, lượt thứ hai thoát 6 không gọi model.

---

### Task 1: Hàm thuần — Wilson, đếm nhãn, che SĐT, tuần ISO (independent: true)

Phục vụ E1, một phần E5/E12 (che SĐT).

**Files:**
- Create: `agent/src/enrich/gom-mu-s03/thuan.ts`
- Create: `agent/tests/fixtures/gt4-nhan-nen-bam.json` (giá trị ở Global Constraints)
- Test: `agent/tests/gom-mu-s03.test.ts` (tệp test chung của module; các task sau thêm `describe`)

**Interfaces — Produces:**
- `wilson(k: number, n: number, z = 1.96): { thap: number; cao: number }` — cùng công thức `pipeline/lib/do-hang-ngay.mjs:27`.
- `type Nhan = 'cung'|'khac'|'ro'|'tim'|'khong-biet'|'khong-phai-tin'`
- `demNhan(nhan: Nhan[]): Record<Nhan, number>`
- `tiLeNen(gop: Nhan[], tach: Nhan[]): { gopNham: {k:number;n:number;thap:number;cao:number}; tachNham: {...} }` — gộp nhầm k = số `khac` / n = tổng; tách nhầm k = số `cung` / n = tổng.
- `cheSdt(chu: string): string` — thay SĐT (regex audit `(?:\+?84|0)[\s.\-]?\d(?:[\s.\-]?\d){7,9}`) bằng `[SĐT]`, URL `https?://\S+` bằng `[URL]`.
- `tuanIso(d: Date): string` dạng `2026-W48` (giờ VN), `khungTuan(tuan: string): { tu: Date; den: Date }`.

- [ ] Step 1: Test `wilson khớp bản pipeline` — ma trận `[[0,0],[0,5],[5,5],[20,80],[6,40],[1,200]]`, import động `../../pipeline/lib/do-hang-ngay.mjs`, so `thap/cao` sai số < 1e-12; `assert.equal(ma.length, 6)`.
- [ ] Step 2: Test `tiLeNen trên bảng giả từ số đếm của tệp băm` — dựng mảng nhãn từ `dem` của `gt4-nhan-nen-bam.json`; kỳ vọng `gopNham.k=20,n=80`, `Math.round(thap*100)=17`, `Math.round(cao*100)=35`; `tachNham.k=6,n=40`, cận 7 và 29. Ca đỏ: đổi một `khac`→`cung` → `gopNham.k=19`, thông điệp assert chứa «gop-nham».
- [ ] Step 3: Test `cheSdt` — ma trận năm chuỗi (`0912345678`, `0912 345 678`, `+84 912.345.678`, URL, chữ không SĐT); sau che, regex SĐT không khớp; chữ không SĐT giữ nguyên.
- [ ] Step 4: Test `tuanIso` — `2026-12-01T17:30Z` (00:30 VN thứ Ba) → `2026-W49`; `2026-11-30T16:59Z` (23:59 VN CN) → `2026-W48`.
- [ ] Step 5: Chạy `cd agent && node --import tsx --test tests/gom-mu-s03.test.ts` → FAIL (chưa có module).
- [ ] Step 6: Viết `thuan.ts` + tệp băm; chạy lại → PASS.
- [ ] Step 7: Commit `feat(agent): gom-mu-s03 hàm thuần — wilson, đếm nhãn, che SĐT, tuần ISO (GT4)`.

### Task 2: Thước nền đọc nhãn riêng (depends: Task 1)

Phục vụ E1b.

**Files:**
- Create: `agent/src/enrich/gom-mu-s03/nen.ts`, `agent/scripts/gt4-nhan-nen.ts`
- Test: `agent/tests/gom-mu-s03.test.ts` (describe «nen»)

**Interfaces:**
- Consumes: `tiLeNen`, `demNhan` (Task 1).
- Produces: `thuMucNhanRieng(cwd: string): string` — gốc checkout chính từ `git worktree list --porcelain` (mục đầu) + `research-local/s03-gom-tin-audit-20261109`; biến `GT4_NHAN_DIR` thay khi có. `kiemNen(dir: string, bam: BamNen): { ma: 0|1|2; dong: string[] }`; `docCsvNhan(path, cot: 'nhan'): Nhan[]` (cột `nhan` theo tên đầu dòng).
- CLI `--kiem`: in dòng kết quả, thoát theo `ma`.

- [ ] Step 1: Test bốn ca trên thư mục tạm (`fs.mkdtempSync`, chép hai CSV giả dựng từ số đếm, tệp băm tạm tính lại): đúng → `ma 0`, dòng chứa `gop-nham 20/80 25% [17–35] · tach-nham 6/40 15% [7–29]`; thiếu tệp → `ma 2`, dòng `BLOCKED thiếu nhãn riêng <đường>`; sửa một byte → `ma 1` `BAM LECH nhan-gop-80.csv`; đổi một nhãn và băm lại tệp băm tạm → `ma 1` dòng gọi tên nhãn lệch (`khac 19 ≠ 20`).
- [ ] Step 2: FAIL → viết `nen.ts`, `gt4-nhan-nen.ts` → PASS.
- [ ] Step 3: Chạy thật trên máy thu (chỉ đọc tệp, không DB): `cd agent && node --import tsx scripts/gt4-nhan-nen.ts --kiem` → thoát 0, dòng số như trên.
- [ ] Step 4: `git grep -c 'PR5xx04 73.7m²'` → không dòng nào (kho không chứa chữ nhãn).
- [ ] Step 5: Commit.

### Task 3: Lấy mẫu tuần (depends: Task 1)

Phục vụ E2.

**Files:** Create `agent/src/enrich/gom-mu-s03/mau.ts`; Test `agent/tests/gom-mu-s03.test.ts`.

**Interfaces — Produces:**
- `type BaiVao = { post_id: string; sender_id: string|null; text: string; posted_at: Date; offer_id: string|null; n_reposts_tin: number|null }`
- `type BanChu = { ma: string /* N03-07 */; nguoi: string /* N03 */; sender_id: string; chu: string /* đã chuẩn hoá */; so_lan: number; dau: Date; cuoi: Date; post_ids: string[]; offer_ids: string[]; bai_tin_max: number }`
- `type Mau = { tuan: string; ban: BanChu[]; tang: Record<'nang'|'vua'|'nhe', { nguoi: number; chon: number }>; loai: { thieu_sender: number; bai_thu: number; khong_tin: number } }`
- `chuanHoa(chu: string): string` (thường, bỏ URL, gộp khoảng trắng — như audit).
- `layMau(bai: BaiVao[], tuan: string, o?: { moiTang?: number; moiNguoi?: number }): Mau` — mặc định 4 và 30; hạt giống = băm của `tuan` (PRNG `mulberry32`), không dùng `Math.random`.
- `docBaiTuan(q: Q, tuan: string): Promise<BaiVao[]>` — SQL `stg_zalo_posts` trong `khungTuan`, nối `sale_offers` `source='S03'` qua `unnest(post_ids)`; lọc `testMarker` (import như `hang-ngay.ts`).

- [ ] Step 1: Test ma trận bài giả viết trước (assert số ca = 7: ba tầng đủ người, tầng thiếu 2 người, bài thiếu sender, bài thử, bài không tin, chữ khác hoa thường/URL/khoảng trắng gộp một bản): kỳ vọng ≤4 người/tầng, ≤30 bản/người (người giả 45 bản → 30), loại đúng `loai`, tầng thiếu → `chon = 2`, `layMau` hai lần cùng tuần `deepEqual`, tuần khác khác. Ca đỏ: `layMau` với hạt giống từ `Date.now()` (tiêm qua tham số thử) → thông điệp «MAU KHONG TAI LAP».
- [ ] Step 2: FAIL → viết → PASS.
- [ ] Step 3: Commit.

### Task 4: Gom mù qua đường PL30 + trần tuần (depends: Task 3)

Phục vụ E3, E4.

**Files:** Create `agent/src/enrich/gom-mu-s03/prompt.ts`, `gom.ts`; Test `agent/tests/gom-mu-s03.test.ts`.

**Interfaces:**
- Consumes: `napCauHinh`, `keHoach`, `MODEL_DUYET`, `duongDung`, `modelSo`, `tuyChonGui`, `taoModelGateway`, `taoAnthropicMacDinh`, `TaoModel`, `TaoAnthropic` (PL30); `RecordCall`.
- Produces:
  - `PROMPT_VERSION = 'gm1-s03-v1'`; `HUONG_DAN` (đề: gom bản chữ CÙNG một người theo CĂN; mỗi bản một loại `mot_can|ro|tim|khac`; trả JSON `{"nhom":[{"ma":["N01-01",…]}],"loai":{"N01-01":"mot_can",…}}`; rổ khác danh sách thì khác nhóm; không chắc thì tách).
  - `yeuCauNguoi(ban: BanChu[]): string` — chỉ `ma`, `chu`, `so_lan`, `dau`, `cuoi` (ngày VN); KHÔNG `sender_id`, `offer_ids`, `post_ids`.
  - `type KetQuaNguoi = { nguoi: string; ok: boolean; nhom: string[][]; loai: Record<string,string>; vao: number|null; ra: number|null; usd: number }`
  - `kiemDauRa(raw: string, ma: string[]): { nhom: string[][]; loai: Record<string,string> } | null` — null khi JSON hỏng, thiếu mã, mã lạ, mã ở hai nhóm.
  - `tienTuanDaChi(q: Q, tuan: string, gia: {vao:number;ra:number}): Promise<number>` — `SUM(input_tokens), SUM(output_tokens)` của `ai_calls` `viec='gom-mu-s03' AND trace = 'gom-mu:'||tuan`.
  - `gomMu(o: { mau: Mau; model: string /* khoá trong cấu hình, mặc định mac_dinh */; tranTuanUsd: number; daChi: number; taoModel?; taoAnthropic?; recordCall: RecordCall }): Promise<{ ma: 0|1|3; kq: KetQuaNguoi[]; usd: number; dong: string[] }>` — ước mỗi lời `(len(HUONG_DAN)+len(yêu cầu))/3.2 × gia.vao + 2000 × gia.ra` /1e6; ước tổng + `daChi` > trần → không gọi, `ma 3`, dòng `CHAM TRAN GOM MU`; trước mỗi lời `daChi + usd + ước` > trần → dừng, `ma 3`; lời hỏng > nửa số lời → `ma 1`. Model ngoài `MODEL_DUYET` → ném lỗi trước lời đầu. Mỗi lời một `recordCall` với `viec 'gom-mu-s03'`, `trace 'gom-mu:'+tuan`.

- [ ] Step 1: Test «mù»: model giả ghi `messages`; với mẫu fixture có `offer_id = 'offer_abc…'`, `sender_id = '7354009…'`, tên nhóm trong bài thô — chuỗi yêu cầu không chứa từng giá trị (assert từng giá trị). Ca đỏ: `yeuCauNguoi` tiêm `offer_ids` → assert gọi tên giá trị lọt.
- [ ] Step 2: Test model ngoài bảng → 0 lời giả, ném lỗi. Test 5 người, 3 lời trả JSON hỏng/thiếu mã → `ma 1`; mỗi lời đúng một `recordCall` (5 bản ghi, `viec` đúng).
- [ ] Step 3: Test trần ba ca (assert số ca = 3): (a) `daChi=0.95`, ước 0.1 → 0 lời, `ma 3`; (b) giá giả để lời thứ 3 vượt → đúng 2 lời, `ma 3`; (c) `daChi=0.7` → chỉ gọi tới phần còn lại, `daChi+usd ≤ 1`. Đỏ: bỏ cộng `daChi` → ca (c) «VUOT TRAN TUAN»; bỏ kiểm trước mỗi lời → ca (b) «GOI VUOT TRAN».
- [ ] Step 4: FAIL → viết → PASS. Step 5: Commit.

### Task 5: So sánh luật–model và ghi (depends: Task 4)

Phục vụ E5.

**Files:** Create `agent/src/enrich/gom-mu-s03/so-sanh.ts`, `ghi.ts`; Test `agent/tests/gom-mu-s03.test.ts`.

**Interfaces — Produces:**
- `type CapLech = { a: BanChu; b: BanChu; phia: 'luat-gop-model-tach'|'model-gop-luat-tach'; bai_tin: number }`
- `soSanh(mau: Mau, kq: KetQuaNguoi[]): { gopNham: {k:number;n:number;thap:number;cao:number}; tachNham: {...}; lech: CapLech[] }` — bản chữ «luật gộp» khi chung `offer_id`; bản loại `ro|tim` loại khỏi cặp; gộp nhầm = tin luật ≥2 bản (sau loại) mà model chia ≥2 nhóm / tin luật ≥2 bản; tách nhầm = tin luật bị model nối với tin luật khác cùng người / số tin luật trong mẫu; chỉ lời `ok`.
- `chonThe(lech: CapLech[], tran = 30): CapLech[]` — xếp `bai_tin` giảm dần, rồi `a.ma`.
- `ghiTuan(q: Q, o: { tuan; so: ReturnType<typeof soSanh>; the: CapLech[]; model; soLoi; usd; lapTuan: boolean }): Promise<{ dong: number; the: number }>` — `lapTuan` → DELETE hai dòng của tuần rồi INSERT; thẻ `INSERT … ON CONFLICT DO NOTHING` (unique pending có sẵn) với `evidence = { tuan, phia, a: {chu: cheSdt(..), so_lan, dau, cuoi, offer_id}, b: {...} }`.
- `tuanDaCo(q: Q, tuan: string): Promise<boolean>`.

- [ ] Step 1: Test ma trận năm ca cặp viết trước (assert số ca = 5): (1) luật gộp – model gộp → không lệch; (2) luật gộp – model tách → gộp nhầm k=1/n=1, lệch `luat-gop-model-tach`; (3) luật tách – model gộp → tách nhầm k=2/n=2 (hai tin bị nối), lệch `model-gop-luat-tach`; (4) luật tách – model tách → 0; (5) bản `ro` trong tin luật cùng bản `mot_can` → không vào cặp, tin còn 1 bản → không vào mẫu số gộp nhầm. Đỏ: đảo `phia` → ca (2) gọi tên ca.
- [ ] Step 2: Test `chonThe` 35 cặp → 30, thứ tự `bai_tin` giảm. Test evidence thẻ không khớp regex SĐT.
- [ ] Step 3: FAIL → viết → PASS. Step 4: Commit.

### Task 6: CLI lượt tuần + test DB (depends: Task 5)

Phục vụ E6, E7.

**Files:** Create `agent/scripts/gom-mu-s03.ts`, `agent/src/enrich/gom-mu-s03/luot.ts`; Test `agent/tests/gom-mu-s03-db.itest.ts`.

**Interfaces — Produces:**
- `chayTuan(o: { q: Q; tuan?: string /* mặc định tuần ISO trước bây giờ */; tranTuanUsd?: number /* 1 */; lapTuan?: boolean; thu?: boolean; model?: string; taoModel?; taoAnthropic? }): Promise<{ ma: 0|1|3|6; dong: string[] }>` — khoá advisory `[7303, 4]` (thoát 6 khi đang có lượt); `tuanDaCo && !lapTuan` → `ma 0`, dòng `DA CO TUAN <tuần>`, 0 lời; `--thu` in mẫu và ước, không gọi.
- CLI cờ: `--tuan`, `--tran-tuan-usd`, `--lap-tuan`, `--thu`, `--cau-hinh`; mã thoát = `ma`.

- [ ] Step 1: Itest (DB trống của `db-thu --chay-trong`, áp migration theo khuôn `doc-gop-s03-db.itest.ts`): nạp bài/tin giả hai người; model giả → hai dòng `dq_check_results` `gt4-gom-mu`, số thẻ `gom:` đúng; chạy lại → 0 lời giả, đếm dòng và thẻ không đổi; `lapTuan` → vẫn hai dòng, thẻ không nhân đôi. Đỏ: tắt `tuanDaCo` → «GOI LAI TUAN DA CO».
- [ ] Step 2: Itest băm: `md5(string_agg(t::text, '|' ORDER BY …))` của `sale_offer_records`, `stg_zalo_posts`, `silver_labels` trước = sau; chỉ `ai_calls`, `dq_check_results`, `review_queue` thêm dòng. Đỏ: bản lượt tiêm `UPDATE sale_offer_records SET n_reposts = n_reposts` (đổi `updated_at` hoặc giá trị) → «TIN BI GHI sale_offer_records».
- [ ] Step 3: Viết `luot.ts` + CLI. Không chạy itest trên Mac mini ngoài khoá — chạy trong S4.
- [ ] Step 4: `cd agent && npx tsc --noEmit` xanh (trừ hai lỗi tồn đọng đã biết). Commit.

### Task 7: Lịch đêm trong doc-gop-hang-ngay.sh (depends: Task 6; independent với Task 8–9)

Phục vụ E9.

**Files:** Modify `pipeline/doc-gop-hang-ngay.sh`; Test `pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs`.

- Thêm sau bước `hom-kia`, chỉ khi mã của cả hai bước PL34 ∈ {0,1,3}: hàm `gom()` gọi `scripts/gom-mu-s03.ts` (cùng `ENV_FILE`, `NODE`); chạy bằng lệnh thường (không `job_run`) để mã của nó không vào `JOB_RC`; mã ≠ 0 và ≠ 6 → `echo "JOB WARN [doc-gop-hang-ngay] gom-mu-tuan ma <n>" >&2`. Đường 4/5/75 đã `exit` sớm thì bước gom tự không chạy; thêm nhánh: `hom-kia` thoát 75 → không gom.
- [ ] Step 1: Test node giả (`DOC_GOP_NODE` trỏ script ghi lệnh vào tệp, mã theo biến): ma trận sáu mã PL34 (0,1,3,4,5,75; assert = 6) × cột «gom chạy» (chạy, chạy, chạy, không, không, không); thứ tự `hom-qua, hom-kia, gom`; gom thoát 1 khi PL34 0 → stderr có dòng WARN, mã tệp 0. Đỏ: bản chép tạm đặt gom trước `hom-qua` → ca thứ tự đỏ; cho gom chạy sau 75 → ca 75 đỏ.
- [ ] Step 2: FAIL → sửa tệp → PASS: `node --test pipeline/scripts/doc-gop-gom-mu-tuan.test.mjs`.
- [ ] Step 3: `node --test scripts/nap-ts-order.test.mjs pipeline/scripts/goi-thang-anthropic.test.mjs` vẫn xanh (test cũ nhắc tệp). Commit.

### Task 8: Khối Ops «Gom tin S03 — thước tuần» (independent: true với Task 7, 9; depends: Global Constraints)

Phục vụ E10, E11.

**Files:** Create `app/src/lib/ops/quality-gom-mu.ts`, `app/src/components/ops/quality/gom-mu.tsx`; Modify `app/src/app/ops/quality/page.tsx`; Test `app/tests/gom-mu-s03-khoi.test.tsx`.

**Interfaces — Produces:**
- `type DongTuan = { tuan: string; gopNham: {k;n;thap;cao}|null; tachNham: {...}|null; soThe: number; daDuyet: number; cungCan: number }`
- `gomMuSql(): string`; `gomDongTuan(rows): DongTuan[]` (≤8, mới trước); `loadGomMu(db: Queryable): Promise<DongTuan[]>` — thẻ đếm từ `review_queue` `item_type='data_quality' AND item_id LIKE 'gom:'||tuan||':%'`, `cungCan` = `status='approved'`, `daDuyet` = `status IN ('approved','rejected')`.
- `GomMu({ data }: { data: DongTuan[] })`, `GomMuSkeleton()`, `GomMuLoi({ onRetry })` — Card tiêu đề «Gom tin S03 — thước tuần»; bảng cột: Tuần · Gộp nhầm · Tách nhầm · Thẻ lệch · Đã duyệt cùng căn; ô tỉ lệ dạng `20/80 · 25% [17–35]`; trống → «Chưa có lượt tuần nào» + mã lệnh `cd agent && node --import tsx scripts/gom-mu-s03.ts --tuan <tuần>`.
- Page: khối mới trong `Suspense` cạnh `LamGiauKhoi`; lỗi bộ đọc → `GomMuLoi` (nút «Thử lại» gọi `router.refresh()` trong client wrapper).

- [ ] Step 1: Test bộ đọc trên dòng giả 10 tuần → 8 dòng, tuần mới nhất đầu; render khối (`renderToStaticMarkup`) có đủ năm tiêu đề cột và `[17–35]`; rỗng → chữ trạng thái trống và lệnh; lỗi → nút «Thử lại».
- [ ] Step 2: FAIL → viết → PASS (chạy trong S4 vì app test đi `db-thu`; trước đó chạy `cd app && npx tsc --noEmit && npm run lint`).
- [ ] Step 3: Self-check ReUI (`.agents/skills/reui/SKILL.md`) trên hai tệp. Commit.

### Task 9: Thẻ cặp trên /ops/review (independent: true với Task 7, 8)

Phục vụ E8, E12, E13.

**Files:** Create `app/src/components/ops/review-card-gom.tsx`; Modify `app/src/components/ops/review-card.tsx` (rẽ nhánh `gom:` cạnh `nguoi:`, `answerLabel` cho `gom:`: approved «Cùng căn», rejected «Khác căn», deferred «Không biết»); Test `app/tests/gom-mu-s03-the.test.tsx`; Create `agent/scripts/gt4-ui-seed.mjs` (seed cho E11/E13: ba tuần dq, năm thẻ, hai đã quyết).

**Interfaces — Produces:**
- `type GomEvidence = { tuan: string; phia: 'luat-gop-model-tach'|'model-gop-luat-tach'; a?: BanTheEv; b?: BanTheEv }`, `BanTheEv = { chu: string; so_lan: number; dau: string; cuoi: string; offer_id: string|null }`
- `GomCard({ item, render })` — hai cột «Bản A», «Bản B»; dòng phía lệch «Luật gộp, model tách» / «Model gộp, luật tách»; `NutDapAn` 1 «Cùng căn» (approved), 2 «Khác căn» (rejected), 3 «Không biết» (deferred) qua `useDecide`; thiếu `a.chu` hay `b.chu` → `Alert` cảnh báo, không nút.

- [ ] Step 1: Test render: hai phía đúng chữ; ba nút đúng nhãn và gọi decide với đúng status (mock fetch); thiếu chữ → 0 nút; HTML không khớp regex SĐT. Đỏ: evidence chưa che → ca SĐT đỏ.
- [ ] Step 2: Test route decide trên DB thử: ba thẻ `gom:` × ba trạng thái (assert = 3), thẻ đổi status + có dòng audit; băm sáu bảng (`sale_offer_records, stg_zalo_posts, silver_labels, properties, property_candidates, enrichment_proposals`) trước = sau; đối chứng dương: bản route tiêm INSERT `silver_labels` (qua mô-đun giả lập SQL client) → «BANG BI GHI silver_labels»; thẻ `entity_match` không ứng viên → 422.
- [ ] Step 3: FAIL → viết → `cd app && npx tsc --noEmit && npm run lint` xanh. Self-check ReUI. Commit.

### Task 10: Đóng S3

- [ ] `CONTEXT.md`: thêm thuật ngữ «Thước gom tuần» (nhãn · `gom-mu-s03` · slug không có · định nghĩa · _Avoid_ «audit gom») và «Thẻ cặp gom».
- [ ] Sàn thiết kế S3 (`design-floor-s3.mjs`), rồi đặt contract `status: implemented`; xin khoá s4.

## Thứ tự

Task 1 → 2, 3 → 4 → 5 → 6 → 7; Task 8 và 9 độc lập với 2–7 (chỉ cần khuôn evidence ở Global Constraints), làm tuần tự trong main loop sau Task 6 để bộ seed dùng đúng `ghiTuan`.
