# VH3 kênh S03 đứt hiện trên Ops cloud — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang `/ops/collections` trên máy chủ hiện trạng thái kênh S03 và danh sách «Cần chú ý» từ bản tin máy thu, không bao giờ trấn an khi số cũ hay thiếu.

**Architecture:** `ops-cloud.ts` đọc khoá `health` của bản tin thành `CloudKenhS03`. Một tệp thuần mới gom việc và phần chưa đo được từ `CloudOpsView`. Hai khung đã có (`ZaloPipePanel`, `AttentionList`) nhận một prop tuỳ chọn; vắng prop thì HTML y như trước. Bên ghi không đổi.

**Tech Stack:** Next.js 16 (server component), TypeScript strict, ReUI, `node:test` + tsx, PostGIS của riêng lượt.

**Spec:** `docs/superpowers/specs/2026-12-21-ops-cloud-hien-s03-design.md` · hợp đồng `_acceptance/ops-cloud-hien-s03/contract.md` (duyệt 21/12)

## Global Constraints

- Chưa viết mã khi PR 816 (NK2) chưa vào `main` và đường nền chưa đo. Khi đã có: `git merge origin/main`, chạy đường nền, rồi Task 1.
- Không đọc hay ghi cloud. Không sửa `pipeline/push-ops-facts.mjs`, `pipeline/lib/ops-flow.mjs`, `db/migrations/**`, `collector/**`, `_acceptance/config.yaml`, `docs/plan/lo-trinh.json`, `app/src/app/api/v1/ops/collections/**`.
- Ca chạm DB chỉ chạy trên M5 khi dãy giữ khe; Mac mini chỉ chạy `tsc`, `eslint`, test thuần.
- Kiểu `ZaloHealth` giữ nguyên; prop mới luôn tuỳ chọn.
- Ngưỡng: bản tin cũ khi quá 45 phút (`FACTS_STALE_MS`); dò trễ khi `heartbeatAgeMin > 20`, tính lúc đo.
- Chữ: «Kênh kết nối» (Hỏi-1), «Dò trễ» (Hỏi-2), «Kênh đứt», «Chưa có tín hiệu sống», «Chưa kết luận được», «Mọi thứ ổn». Nguồn gọi bằng `sourceLabel("S03", roles)`. Giờ bằng `fmtVnDateTime`.
- Trước khi sửa UI: nạp skill `reui` rồi `onehub-ui`. Chỉ biến thể đã cài, không đặt chiều cao, bo góc, bóng.

## Review Focus

- Bản tin chưa có mà khung ống vẫn in câu «7 ngày qua: 0 tin thấy» → phải ẩn câu ấy, không hiện số 0 chưa đo. (Task 3)
- `lastHeartbeatAt` là chuỗi hỏng trên kênh đang nối → hiện «—», không «Invalid». (Task 1)
- `downSince` còn sót khi `connected = true` → không hiện «đứt từ». (Task 1)
- Khối `lockdown` có nhưng `agentTurnsToday` là null → chưa đo được lượt máy tự trả lời, không ghi «Mọi thứ ổn». (Task 2)
- Bản tin cũ mang trạng thái đứt → vẫn hiện mục «Đứt», kèm nhắc số đã cũ. (Task 2)

## Tệp

| Tệp | Việc |
|---|---|
| `app/src/lib/ops-cloud.ts` | sửa: `CloudKenhS03`, `toCloudKenhS03`, `kenhS03`, `nguonCu` |
| `app/src/components/ops/collections/cloud-attention.ts` | tạo: hàm thuần `viecTrenMayChu` |
| `app/src/components/ops/collections/attention-list.tsx` | sửa: prop `chuaDo?` |
| `app/src/components/ops/collections/pipe-panels.tsx` | sửa: prop `cloud?` của `ZaloPipePanel` |
| `app/src/components/ops/collections/collections-view.tsx` | sửa: dựng hai vùng trên máy chủ, Alert gom |
| `app/tests/kenh-s03-tren-cloud.test.tsx` | tạo: ca AC-1 … AC-7 |
| `app/tests/o-kpi-chi-do-local.test.tsx` | sửa: hai tiêu đề trong `CLOUD_HEADINGS` |
| `scripts/ops-cloud-proto.mjs` | sửa: cờ `--kenh noi\|dut\|do-tre` |
| `_acceptance/ops-cloud-hien-s03/rang/{chay.sh,may-thu-khong-doi.sh,dung-may-thu.mts}` | tạo: lệnh đo |

---

### Task 1: Đọc trạng thái kênh từ bản tin

**Files:** Modify `app/src/lib/ops-cloud.ts` · Create `app/tests/kenh-s03-tren-cloud.test.tsx`, `_acceptance/ops-cloud-hien-s03/rang/chay.sh`

**Interfaces — Produces:**
```ts
export type CloudKenhS03 = {
  connected: boolean; downSince: string | null; lastHeartbeatAt: string | null
  heartbeatAgeMin: number | null; imLang24h: boolean; lechDanhSach24h: boolean
  uptime24h: number | null; lastPostAt: string | null
}
export function toCloudKenhS03(facts: unknown): CloudKenhS03 | null
// CloudOpsView thêm: kenhS03: CloudKenhS03 | null; nguonCu: boolean
/** Đủ điều kiện tô xanh, chưa xét bản tin cũ. */
export const kenhSong = (k: CloudKenhS03 | null): boolean  // connected && heartbeatAgeMin !== null && heartbeatAgeMin <= 20
```

- [ ] **Step 1: Khung ca thử.** Chép khuôn của `lockdown-cloud-theo-facts.test.tsx` (lược đồ tạm, `captureOpsFacts` → route ingest → trang thật, `region`, `text`, `mutantChain`), đổi tiền tố `vh3_`. `before` chụp SONG SONG năm bản tin một lần bằng `Promise.all`: `dut45`, `dut34h`, `noi`, `noi21`, `canhBao`; mỗi ca sửa bản sao bằng `structuredClone`. Hàm dựng nhật ký:
```ts
/** khuôn dòng của nhật ký cổng thật; phutTruoc tính lùi từ `now` */
const nhip = (now: number, phutTruoc: number, up: boolean) => `${new Date(now - phutTruoc * 60_000).toISOString()} heartbeat zalouser ${up ? "up accs=1/1" : "DOWN accs=a1 reason=session"}`
```
- [ ] **Step 2: Ca đọc trường** (tên `VH3-AC-5 đọc trường`), gọi `toCloudKenhS03` trên `noi`/`dut45` thật:
```ts
assert.equal(doc({ connected: "true" }), null); assert.equal(doc({ connected: null }), null)
for (const v of [undefined, null, "5"]) assert.equal(doc({ heartbeatAgeMin: v }), null)
assert.equal(toCloudKenhS03({}), null); assert.equal(toCloudKenhS03({ health: "x" }), null)
assert.equal(doc({ downSince: T0 }).downSince, null)            // nối mà còn sót giờ đứt
assert.equal(doc({ lastHeartbeatAt: "hỏng" }).lastHeartbeatAt, null)
assert.equal(docDut({ downSince: undefined }).downSince, null); assert.equal(docDut({ downSince: "hỏng" }).connected, false)
```
- [ ] **Step 3:** `rang/chay.sh AC-<n>` → `cd app && exec bash ../db/db-thu.sh oneinvest_suite_vh3 --chay node --import tsx --test --test-name-pattern "^VH3-AC-<n>( |$)" tests/kenh-s03-tren-cloud.test.tsx`. Sau khi chạy, 0 ca khớp thì thoát 1. Một tên bộ chung nên chỉ dựng một bản mẫu; mỗi lệnh có DB của riêng lượt nên bảy lệnh chạy song song được sau khi mẫu đã có. Chạy `chay.sh AC-5` trên M5 → đỏ vì chưa có hàm.
- [ ] **Step 4:** Viết `toCloudKenhS03`: chuỗi giờ chỉ nhận khi `Number.isFinite(Date.parse(v))`; số chỉ nhận khi `Number.isFinite`; cờ chỉ `=== true`. Nối vào `getCloudOpsView` từ `f.facts.health`; `nguonCu = f.blocks.freshness?.state === "stale"`; bản `empty` thêm `kenhS03: null, nguonCu: false`.
- [ ] **Step 5:** Chạy lại → xanh; `npx tsc --noEmit` sạch. Commit `feat(ops): VH3 … — đọc trạng thái kênh từ bản tin`.

### Task 2: Gom việc và phần chưa đo được

**Files:** Create `cloud-attention.ts` · Modify `attention-list.tsx` · Test `kenh-s03-tren-cloud.test.tsx`

**Interfaces — Consumes:** `CloudOpsView`, `kenhSong`, `issuesOf`, `Issue`. **Produces:**
```ts
export function viecTrenMayChu(cloud: CloudOpsView, nowMs: number, roles?: SourceRoles): { issues: Issue[]; chuaDo: string[] }
// AttentionList: thêm prop chuaDo?: string[]  (vắng = trang máy thu, HTML y như trước)
```

- [ ] **Step 1: Ca thử** `VH3-AC-6 kết luận`, `VH3-AC-6 có việc mà thiếu phần`, `VH3-AC-6 đủ việc` theo đúng ma trận của E6 (11/11, 10/10, 5 loại mục), trên bản tin thật, dựng trang thật. Tên phần kỳ vọng:

| Đầu vào bị đổi | Tên trong `chuaDo` |
|---|---|
| khối `freshness` lỗi, cũ | `sức khoẻ nguồn` |
| khối `lockdown` lỗi, cũ, có lớp `ok === null` | `khoá an toàn` |
| `agentTurnsToday === null` | `lượt máy tự trả lời` |
| khối `s03` lỗi, cũ | `nhóm S03` |
| `kenhS03 === null` | `kênh S03` |
| `imLang24h` | `cảnh báo im lặng của ống S03` |
| `lechDanhSach24h` | `cảnh báo lệch danh sách của ống S03` |
| bản tin cũ (`state === "stale"`) | chỉ một phần tử: `mọi phần, vì số đã cũ` |

- [ ] **Step 2:** Chạy trên M5 → đỏ.
- [ ] **Step 3:** Viết `viecTrenMayChu`: gọi `issuesOf` với đầu vào từ `cloud`, hai cờ 24 giờ luôn `false`, `factsAgeMin: null`. Mục `zalo-down` thay `detail` bằng `đứt từ <giờ> · đăng nhập lại ở cổng Ops trên máy thu` (không có giờ thì bỏ vế đầu). Nối mà `heartbeatAgeMin > 20` thì thêm `{ key: "zalo-probe", title: "Dò kênh <S03> trễ", label: "Trễ", variant: "warning-light", rank: 2 }`, `detail` nêu giờ tín hiệu cuối. Sắp lại theo `rank`.
- [ ] **Step 4:** `AttentionList` khi có `chuaDo` khác rỗng: danh sách rỗng → tiêu đề «Chưa kết luận được», mô tả `Chưa đo được: <phần, …>. Xem ở cổng Ops trên máy thu.`, biểu tượng trung tính, mô tả đầu khung không ghi «Không có việc nào chờ»; danh sách có việc → mô tả đầu khung `<n> việc, nặng nhất trước · chưa đo được: <phần, …>`.
- [ ] **Step 5:** Hai chiều đỏ của E6 bằng `mutantChain`, thông điệp ghim `ổn khi chưa đo`, `giấu phần chưa đo`. Các ca trang chỉ xanh hẳn sau Task 3. Commit.

### Task 3: Dựng hai vùng trên máy chủ

**Files:** Modify `pipe-panels.tsx`, `collections-view.tsx`, `app/tests/o-kpi-chi-do-local.test.tsx` · Test `kenh-s03-tren-cloud.test.tsx`

**Interfaces — Consumes:** Task 1, Task 2. **Produces:**
```ts
// ZaloPipePanel thêm: cloud?: { kenh: CloudKenhS03 | null; stale: boolean; coBanTin: boolean }
```

- [ ] **Step 1: Ca thử** AC-1, AC-2, AC-3, AC-4, AC-5 (mười ca), AC-7, đúng ma trận và thông điệp ghim của E1–E5, E7. Khung ống cắt từ `id="ong-s03"` tới `id="lockdown"`; danh sách cắt từ `id="can-chu-y"` tới tiêu đề «Sức khoẻ nguồn». Ca bản tin trống: khung ống không chứa `0 tin thấy`. Đột biến bộ đọc nhật ký 24 giờ (E1): chép `pipeline/lib/ops-flow.mjs` đã đổi vào tệp tạm cạnh bản thật, trỏ import của bản sao `push-ops-facts` sang đó bằng `mutantPush`, xoá trong `finally`.
- [ ] **Step 2:** Chạy trên M5 → đỏ.
- [ ] **Step 3:** `ZaloPipePanel` nhánh `cloud`: nhãn theo bảng dưới; mô tả đầu khung `Tín hiệu sống cuối <giờ> · tin cuối qua cổng <giờ>`; Alert đứt `Kênh <S03> đứt từ <giờ>` với câu «Đăng nhập lại ở cổng Ops trên máy thu» không liên kết; hai cờ 24 giờ thành một dòng chữ thường «Trong 24 giờ qua có cảnh báo <im lặng / lệch danh sách>; trạng thái hiện tại xem ở máy thu»; câu «Hook S03: …» chỉ khi `coBanTin`.

| Điều kiện, xét từ trên xuống | Nhãn | Biến thể |
|---|---|---|
| `kenh === null` | Chưa có tín hiệu sống | `outline` |
| `!connected`, tươi / cũ | Kênh đứt | `destructive-light` / `outline` |
| `!kenhSong(kenh)`, tươi / cũ | Dò trễ | `warning-light` / `outline` |
| còn lại, tươi / cũ | Kênh kết nối | `success-light` / `outline` |

- [ ] **Step 4:** `CloudCollections` theo thứ tự ở §3.5 của thiết kế, giữ chỗ khối «Nguồn kho» của NK2; bọc `<div id="can-chu-y" className="scroll-mt-4">` (chỉ khi `state !== "none"`) và `<div id="ong-s03" className="scroll-mt-4">` (luôn dựng). `MACHINE_ONLY_REGIONS` còn `["xoay vòng", "nhóm S03"]`, `NEEDS_FACTS_REGIONS` thêm `"Cần chú ý"` ở đầu. Sửa câu chú thích của hàm cho khớp.
- [ ] **Step 5:** Thêm hai tiêu đề vào `CLOUD_HEADINGS` của ca ON3-AC-4; ca «chưa có bản tin» chỉ có «Ống S03 …». Không đổi các lệnh cấm chữ của ca ấy.
- [ ] **Step 6:** Trên M5, chạy song song bảy lệnh `chay.sh AC-1 … AC-7`, và riêng các tệp có sẵn chạm vùng này: `o-kpi-chi-do-local`, `lockdown-cloud-theo-facts`, `nhom-s03-tren-cloud`, `kev2-thu-thap`, `gio-ops-gio-vn`, `ops-nhan-ma-nguon`, `collections-khong-so-s02` → xanh. Commit.

### Task 4: Trang máy thu không đổi, bản thử nhìn được

**Files:** Create `rang/may-thu-khong-doi.sh`, `rang/dung-may-thu.mts` · Modify `scripts/ops-cloud-proto.mjs`

- [ ] **Step 1:** `may-thu-khong-doi.sh`: `git archive $(git merge-base HEAD origin/main) app` ra thư mục tạm và bản sao mã của cây ra thư mục tạm thứ hai, nối `node_modules`; chạy cùng một `dung-may-thu.mts` ở cả hai (song song), mỗi bên ghi năm tệp HTML (nối, đứt, dò trễ, chưa có nhịp, có hai cảnh báo) từ cùng props và `nowMs` cố định, không chạm DB; `cmp` từng cặp. In sha gốc, số tệp khác của vùng, `5/5 giống hệt`. HTML dưới 1.000 ký tự hay thiếu «Ống S03» → thoát 1. `--doi-chung` đổi «Kênh kết nối» ở bản sao của cây → thoát 1, `trang máy thu đổi: noi`.
- [ ] **Step 2:** Chạy cả hai chiều trên Mac mini (không DB) → 0 và 1.
- [ ] **Step 3:** `ops-cloud-proto.mjs`: `demoHome(now, kenh)` thêm nhịp vào nhật ký giả — cùng khuôn dòng của Task 1: `noi` nhịp nối 5 phút trước; `dut` ba nhịp đứt, nhịp đầu 45 phút trước; `do-tre` nhịp nối 25 phút trước. Giá trị lạ → báo lỗi. Vắng cờ → nhật ký y như trước.
- [ ] **Step 4:** Trên M5 dựng năm trạng thái của E9, tự nhìn ở 1280 px sáng, tối và 390 px; sửa chỗ lệch bảng trạng thái. Commit.

### Task 5: Soát trước khi chấm

- [ ] `cd app && npx tsc --noEmit`, `npm run lint`, `npm run build` chạy song song trong ba lệnh; trả lại `app/next-env.d.ts` nếu build đổi nó.
- [ ] Bước tự soát của skill `reui` trên bốn tệp giao diện (tối đa hai lượt).
- [ ] `/verify app`; suite app đủ trên M5.
- [ ] Hợp đồng sang `implemented`, commit, vào bước chấm.
