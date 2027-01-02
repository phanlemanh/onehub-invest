# NB6 danh tính riêng cho trợ lý gắn nhãn — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trợ lý gắn nhãn nộp nhãn bằng một khoá riêng, chỉ mở được cửa nộp lô, thu hồi được, và kho ghi ai nộp.

**Architecture:** Thêm phạm vi `labels:submit` vào cơ chế token máy đang có, và một route chỉ nhận token ấy. `nopLo` nhận tên danh tính, ghi một dòng `ops_audit` trong cùng giao dịch với
lô. Lệnh nộp ở máy thu đọc khoá từ tệp rồi gọi chính hàm route trong tiến trình, nên chỉ có một chỗ kiểm quyền.

**Tech Stack:** Next.js route (TypeScript strict), Node .mjs + pg, tsx. Không thư viện mới, không migration.

**Spec:** `docs/superpowers/specs/2026-12-29-danh-tinh-rieng-tro-ly-gan-nhan-design.md` · hợp đồng và phép đo: `_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/`

## Global Constraints

- Chưa viết mã trước khi NB2 áp xong trên máy thu. Việc đầu tiên khi ấy là lấy `main` có NB2 bằng merge.
- Không ghi gì lên DB máy thu hay cloud khi thi công. Áp sau khi gộp, theo `ap-may-thu.md`, khi Cổng Bằng chứng đã ký.
- Test chạm DB chỉ chạy ở M5 qua khe chấm, trên cụm dùng một lần (`db/db-thu.sh … --chay-trong`). Trên Mac mini chỉ chạy test thuần, với `DATABASE_URL=postgres://127.0.0.1:1/khong`.
- Ca trong `app/tests` cũng chạy ở job app của CI, nơi không có container: nối DB bằng `pg`, không gọi `docker exec`.
- Phạm vi: `labels:submit`. Danh tính trong sổ: `machine:<tên>`. Hành động: `label.batch_submit`. Tên khoá dùng thật: `tro-ly-gan-nhan`; khoá thử lúc áp: `tro-ly-gan-nhan-thu`.
- Tệp khoá: `~/.oneinvest/<tên>.token`, quyền 0600. Khoá không ra stdout, stderr, nhật ký hay hồ sơ.
- `app/src/lib/ops-access.ts` và `app/src/lib/token-may.ts` không đổi. `LEVEL_2_CELLS` giao đi vẫn rỗng.
- Không sửa lỗi ô nhận giá trị sai kiểu: đó là hàng riêng `lo-nhan-tu-choi-gia-tri-sai-kieu`, cùng chạm `labels-batches.ts` và `xuat-xu-nhan.test.tsx`, nên hai hàng làm nối tiếp.

## Review Focus

- `DATABASE_URL` ghi `localhost` mà nối đi máy khác qua `?host=` hay `PGHOST`: lệnh cấp phải xét host mà `pg` thật sự nối, và từ chối (Task 1).
- DB đã nhận băm mà ghi tệp khoá hỏng: không được để lại khoá sống không ai giữ (Task 1).
- Tệp khoá cũ là liên kết trỏ chỗ khác, hoặc quyền 0644: thay bằng tệp mới 0600, không ghi xuyên qua liên kết (Task 1).
- Tệp khoá rỗng, hay có xuống dòng ở cuối: rỗng thì thoát 2, xuống dòng thì bỏ đi và nộp được (Task 2).
- Khoá bị thu hồi đúng lúc một lô đang nộp: lô ấy hoặc vào trọn hoặc không vào, lần sau thì bị từ chối (Task 2).

## Bản đồ tệp

| Tệp | Việc |
|---|---|
| `scripts/cap-token-may.mjs`, `scripts/cap-token-may.test.mjs` | cấp khoá trợ lý, bốn luật riêng |
| `app/src/app/api/v1/ops/labels/batches/route.ts` (mới) | cửa nộp |
| `app/src/lib/labels-batches.ts` | `nopLo` nhận danh tính, ghi sổ |
| `app/src/lib/api-surface.ts`, `app/tests/viewer-the-duyet.test.tsx` | khai route mới |
| `app/scripts/nop-lo-nhan.ts` | nộp bằng khoá, qua cửa nộp |
| `app/tests/danh-tinh-tro-ly.test.tsx` (mới) | ca `NB6-AC-1` tới `NB6-AC-8` |
| `app/tests/xuat-xu-nhan.test.tsx` | thêm danh tính vào lời gọi nộp |
| `AGENTS.md`, `CONTEXT.md` | luật 7, mục Token máy |
| `_acceptance/danh-tinh-rieng-tro-ly-gan-nhan/ap-may-thu.md`, `rang/` | tờ áp, bộ đo |

Mỗi ca có bản đột biến đỏ nêu ở `evals.yaml`, kèm thông điệp ghim. `rang/do.sh AC-n` theo khuôn `_acceptance/xuat-xu-nhan-lop-cho/rang/do.sh`: 0 ca chạy thì thoát 3.

---

### Task 1: Cấp và thu hồi khoá trợ lý

Phục vụ E5 · `independent: false`, mọi task sau dùng khoá này.

**Files:** Modify `scripts/cap-token-may.mjs`, `scripts/cap-token-may.test.mjs`; Create `rang/do.sh`, `app/tests/danh-tinh-tro-ly.test.tsx`

**Produces:**
- `SCOPE_CHO_PHEP` thêm `"labels:submit"`; `SCOPE_CHI_MAY_NAY = "labels:submit"`
- Lệnh `node scripts/cap-token-may.mjs --name <tên> --scope labels:submit`: thoát 0, khoá ở `<home>/.oneinvest/<tên>.token`

Quyết định thi công:
- Ba luật đứng một mình, cấm `--qua-mgmt`, cấm `--ghi-cloud-env` xét trước khi dựng đường nối nào. Luật DB ở chính máy xét `host` của `pg.Client` vừa dựng, trước `connect()`; nhận
  `localhost`, `127.0.0.1`, `::1`.
- Ghi khoá vào tệp tạm 0600 cùng thư mục, chèn băm vào DB, rồi `rename` sang tên thật. DB không nhận thì xoá tệp tạm, tệp cũ còn nguyên. `rename` hỏng thì thu hồi đúng khoá vừa cấp và thoát 1.
- Hai phạm vi cũ đi đúng đường cũ, từng byte đầu ra.

- [ ] Ở `cap-token-may.test.mjs` viết ca thuần cho năm lối bị từ chối của E5 và ca `?host=`, `PGHOST`: thoát 2, thông điệp nêu `labels:submit` và luật bị phạm, 0 lời gọi mạng, 0 tệp. Đối chứng
  cùng môi trường với `ops:pull` thoát 0.
- [ ] Chạy `DATABASE_URL=postgres://127.0.0.1:1/khong node --test scripts/cap-token-may.test.mjs`. Đỏ vì phạm vi chưa có trong danh sách.
- [ ] Viết ca `NB6-AC-5` (chạm DB): quyền tệp, băm khớp DB, không in khoá, tệp cũ 0644, tệp cũ là liên kết, `rename` hỏng thì 0 khoá còn hiệu lực.
- [ ] Viết mã. Chạy lại lệnh trên: mọi ca đạt, trừ đúng ca «VH4 danh sách scope cho phép khớp đúng các cửa kiemTokenMay»; ca ấy xanh ở Task 2 khi cửa nộp có mặt.
- [ ] Commit.

### Task 2: Cửa nộp, ghi ai nộp, lệnh nộp

Phục vụ E1, E3, E4, E6, E7, E8 · `independent: false`.

**Files:** Create `app/src/app/api/v1/ops/labels/batches/route.ts`; Modify `labels-batches.ts`, `api-surface.ts`, `nop-lo-nhan.ts`, `xuat-xu-nhan.test.tsx`, `viewer-the-duyet.test.tsx:549,634`,
`danh-tinh-tro-ly.test.tsx`

**Consumes:** lệnh cấp khoá của Task 1.

**Produces:**
- `nopLo(c: Q, vao: LoVao, danhTinh: string): Promise<KetQuaNop>`; `danhTinh` là tên khoá, không có tiền tố
- `POST(req: Request): Promise<Response>`: 200 `{ ok: true, added, status }` · 400 `{ ok: false, errors: string[] }` · 401, 403 từ `kiemTokenMay(req, "labels:submit")` · 503 khi `VERCEL === "1"`
- `node --import tsx scripts/nop-lo-nhan.ts --tep <lô.json> [--khoa <tệp>]`: thoát 0 đã nộp hoặc đã có y hệt · 1 bị từ chối · 2 gọi sai hay không có khoá

Quyết định thi công:
- Thứ tự ở route: khoá, cloud, thân là một đối tượng, `nopLo`. Giống ba route nhãn đang có.
- Dòng sổ ghi bằng `ghiAuditTrong`, sau khi chèn đủ thẻ, trước `COMMIT`. `detail` đúng năm khoá: `batch_id`, `lat`, `model`, `prompt_version`, `items` (số thẻ). Không chép giá trị ô nào.
- Lệnh giữ nguyên chữ in ra và mã thoát của NB2 cho lô được nhận, lô bị từ chối, tệp không phải lô: các ca của NB2 đọc chữ ấy.
- Trong sổ API: `{ route: "v1/ops/labels/batches", methods: ["POST"], mode: "machine" }`. Bảng kiểm kê của `viewer-the-duyet.test.tsx` thêm một dòng, 41 thành 42.
- `xuat-xu-nhan.test.tsx` chỉ đổi lời gọi `nopLo`, chỗ gọi lệnh nộp và phần dựng khoá. Không đổi dòng `assert` nào. Bản chép của lệnh nay trỏ sang bản chép của route, rồi route trỏ sang bản
  chép có danh sách ô thử.

- [ ] Viết ca `NB6-AC-1`, `AC-3`, `AC-4`, `AC-6`, `AC-7`, `AC-8` theo `evals.yaml`, thêm: thu hồi song song với một lô đang nộp; tệp khoá rỗng; tệp khoá có xuống dòng cuối.
- [ ] Chạy ở M5 `bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-1`. Đỏ vì chưa có route.
- [ ] Viết mã.
- [ ] `cd app && npx tsc --noEmit && npm run lint`; `node scripts/check-api-surface.mjs`; `node scripts/check-portal-compliance.mjs`; chạy lại `scripts/cap-token-may.test.mjs`. Tất cả thoát 0.
- [ ] Ở M5 chạy `do.sh` cho AC-1, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, rồi `tests/xuat-xu-nhan.test.tsx` và `tests/viewer-the-duyet.test.tsx`. Tất cả thoát 0. Commit.

### Task 3: Khoá chỉ mở một cửa, đường của người giữ nguyên

Phục vụ E2, E9 · `independent: false` (chung tệp test với Task 2).

**Files:** Modify `danh-tinh-tro-ly.test.tsx`; Create `rang/giu-nguyen.mjs`, `rang/goc.txt`

**Produces:** `THAN_MAU: Record<string, { params?: Record<string, string>; body?: unknown; query?: string }>`, khoá là `<phương thức> <route>`, viết tay cho mọi cặp trong `API_SURFACE` trừ cửa nộp.

- [ ] Viết ca `NB6-AC-2` theo E2. Danh sách cặp đọc từ `API_SURFACE` lúc chạy; cặp không có trong `THAN_MAU` thì đỏ và nêu tên. Băm mọi bảng trước và sau. `openclaw` là bản giả, `HOME` là thư
  mục tạm: route tài khoản Zalo không bao giờ được chạm máy thật, kể cả khi ca đỏ.
- [ ] Ca này phải đạt ngay trên mã của Task 2. Chứng nó đo được bằng ba bản đột biến của E2, mỗi bản đỏ đúng chỗ.
- [ ] `goc.txt` ghi sha của commit gộp NB2 trên `main`. `giu-nguyen.mjs` so hai tệp test của NB2 với sha ấy: tệp pipeline 0 dòng đổi, tệp app 0 dòng `assert` đổi hay mất, đủ 13 và 7 ca; rồi chạy
  cả hai tệp.
- [ ] Ở M5 chạy `do.sh AC-2`, `do.sh AC-9`. Thoát 0. Commit.

### Task 4: Luật dùng, từ vựng, tờ áp

Phục vụ E10 · `independent: false`, làm cuối.

**Files:** Modify `AGENTS.md` (luật 7), `CONTEXT.md` (mục Token máy); Create `ap-may-thu.md`, `rang/lo-thu.mjs`, `rang/kiem-ap.mjs`, `rang/ho-so-ap.mjs`

- [ ] `AGENTS.md`: thêm nguyên văn câu ở thiết kế §3.4 vào cuối đoạn «Thang tự chủ nấc 0–4», trước mốc `LUAT7-GT9`, kèm ngày Mạnh duyệt 2026-12-29. Mạnh đã trả lời Hỏi-1 ở Cổng Phạm vi (sổ quyết định).
- [ ] `CONTEXT.md`: mục Token máy nêu hai việc dùng khoá, máy thu kéo lệnh (`ops:pull`) và trợ lý nộp nhãn (`labels:submit`).
- [ ] `ap-may-thu.md` đủ năm khối theo khuôn NB2:

  | Khối | Nội dung |
  |---|---|
  | SAO-LUU | `kiem-ap.mjs chup`: số lô, số dòng nhãn, băm bảng nhãn, số khoá `labels:submit`; chỉ đọc |
  | AP | cấp `tro-ly-gan-nhan-thu` → `lo-thu.mjs` dựng lô một thẻ thật ở lát `hai-khu-truc`, mọi ô «không nêu» → nộp, phải thoát 1 với «ô chưa được ký nấc 2» → thu hồi → nộp lại, phải thoát 1 với 401 → xoá tệp khoá và tệp lô |
  | SO | khoá được nhận 1 lần · 1 khoá đã thu hồi, có giờ dùng · 0 khoá còn hiệu lực · 0 lô thêm · 0 dòng nhãn thêm |
  | LUI | thu hồi khoá thử nếu còn hiệu lực, xoá tệp khoá; mã thì hoàn lại PR |
  | KIEM | `kiem-ap.mjs so`: dòng cuối mở đầu «khớp», thoát 0 |

- [ ] `ho-so-ap.mjs` rút lệnh từ chính tờ áp, chạy trên cụm dùng một lần, `HOME` tạm. Bản sao tờ áp bỏ bước thu hồi phải đỏ.
- [ ] Ở M5 chạy `do.sh AC-10`. Thoát 0. Commit.

### Task 5: Soát trước khi chấm

- [ ] Trên Mac mini, song song: `node --test scripts/suite-neu-doi.test.mjs` (tệp test mới đọc tệp ngoài `app/`, thiếu dòng khai vùng thì job scripts của CI đỏ như ở NB2),
  `node --test scripts/check-api-surface.test.mjs`, `bash scripts/pre-merge-check.sh . --base origin/main`, soát tên nguồn trên HEAD.
- [ ] Ở M5: suite app trọn, pipeline, agent. Rồi hợp đồng sang `implemented`, vào lượt chấm.

## Phép đo đã ký bị chạm

| Phép đo cũ | Chạm vì | Xử lý |
|---|---|---|
| NB2 AC-1 tới AC-4, `xuat-xu-nhan.test.tsx` | `nopLo` và lệnh nộp cần danh tính | sửa chỗ gọi, 0 dòng `assert` đổi; E9 chạy lại cả chín nhóm |
| VT AC-8, `viewer-the-duyet.test.tsx:549,634` | thêm một route Ops | **thêm một dòng kiểm kê, 41 thành 42**, như mọi route mới trước đây |
| VH4, `cap-token-may.test.mjs` | thêm một phạm vi | không đổi ca cũ, chỉ thêm ca |
| `check-api-surface.test.mjs`, `smoke-api-matrix.mjs` | thêm một route chế độ `machine` | không đổi, chế độ đã có |
