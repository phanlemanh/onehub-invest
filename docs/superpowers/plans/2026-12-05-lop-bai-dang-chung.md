# Lớp lần đăng S03 chung (GT2) — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một hàm `lanDang` ở `pipeline/lib/lan-dang.mjs` quyết định bài ảnh S03 nào thuộc lần đăng nào; transform-media, đọc ảnh
bằng model và màn gắn nhãn cùng đọc từ đó; một lệnh đo báo ba nơi có khớp nhau và số trước, sau.

**Architecture:** Hàm thuần tính lại mỗi lần (Hỏi-1, Mạnh duyệt 05/12), không bảng, không migration. Không có `album_meta` thì kết quả
trùng `ganBaiAnh` từng cặp. Ba nơi đọc thay lời gọi `ganBaiAnh` bằng lớp. Luật album (AC-2) viết ở đợt B, sau khi GT0 `ma-album-s03` gộp.

**Tech Stack:** Node ESM `.mjs` (pipeline), `node:test`; TypeScript agent; Next.js 16 + ReUI `Badge` (app), vitest.

**Spec:** `docs/superpowers/specs/2026-12-05-lop-bai-dang-chung-design.md` · `_acceptance/lop-bai-dang-chung/contract.md` (đã duyệt
05/12) · `_acceptance/lop-bai-dang-chung/evals.yaml`.

## Global Constraints

- Cửa sổ ghép giữ `CUA_SO_GIAY = 120` và luật hoà của `ganBaiAnh` (chữ đứng SAU ảnh thắng, rồi `post_id` nhỏ hơn); không đổi `do-gop-anh.mjs`.
- Không migration mới; không thêm cột vào bảng `media`. `git diff origin/main -- db/migrations` rỗng.
- `lan-dang.mjs` không import `pg`; `docAlbum(client)` nhận client từ bên gọi.
- Khoá album = `[conversation_id, sender_id, album_meta.group_layout_id]` (đúng `khoaGom` của GT0 `pipeline/do-anh-roi-s03.mjs`).
- Giá trị `cach`: `"rieng"` (ảnh của chính bài chữ) · `"suy-ra"` (nối chữ ↔ ảnh, ảnh lẻ) · `"album"` (ảnh trong album). Nối chữ ↔ ảnh
  KHÔNG BAO GIỜ là `"album"`.
- Cột `eval_label_items.ghep` mới: `{ chu_ref, anh_refs, so_chu_gan, trung_voi, cach, so_anh_album, luat: "lan-dang@1", luc }`. Lát đã
  có ghép không bị ghi lại khi không có `--lam-lai`.
- Đầu ra lệnh đo và probe: không chữ bài, tên nhóm, tên người, không chuỗi `scheme://…@`; DB viết `localhost:5433/<tên DB>`.
- Lệnh chạm DB chỉ chạy trên DB thử `oneinvest_suite_gt2_*` chép theo `GT2_NGUON` (M5: `oneinvest_may_thu`), qua soát M5; Mac mini chỉ
  chạy test thuần (luật GS 29/11).
- Chiều đỏ của probe chạy trên bản tạm (`git archive` vào thư mục tạm + liên kết `node_modules`), không sửa cây làm việc, không có móc
  đột biến trong mã sản phẩm.
- Thuật ngữ «lần đăng» (code `lan_dang`, không slug) vào `CONTEXT.md` cùng commit với nhãn UI mới (Task 7).

## Review Focus

1. Bài thiếu `sender_id` hay `conversation_id` (ảnh hay chữ) → không vào lần đăng nào, như `ganBaiAnh`. Test: Task 1 ô «thiếu khoá».
2. Lát gắn nhãn đóng băng trước GT2 (không `luat`) chạy lại `label-ghep` không `--lam-lai` → cột `ghep` giữ nguyên từng byte. Test: Task 4.
3. Bài mới thu sau khi lát ghép làm lớp tính khác cụm đã đóng băng → lệnh đo không báo lệch giả. Test: Task 5 ca «bài sau `luc`».
4. Ảnh ghép trùng tệp/URL/băm với ảnh riêng của tin bị `noiSau` bỏ → lệnh đo không tính thiếu. Test: Task 5 ca «ảnh trùng».
5. DB chưa có cột `album_meta` (máy thu hôm nay) → `docAlbum` trả Map rỗng, ba nơi chạy như cũ. Test: Task 1 + E12.

---

## Đợt A — viết được ngay (không chạm `album_meta`)

### Task 1: Lớp `lanDang` + `docAlbum` (không album)

Evals: E1, E4 (phần không album), E12. Phụ thuộc: không. `independent: false` (Task 2–5 cần nó).

**Files:**
- Create: `pipeline/lib/lan-dang.mjs`
- Test: `pipeline/tests/lan-dang.test.mjs`
- Create: `_acceptance/lop-bai-dang-chung/probes/lan-dang-don-vi.sh`, `probes/khong-cot-album.sh`, `probes/ban-tam.sh`, `probes/dung-thu.sh`

**Interfaces — Produces:**
- `lanDang(posts, { cuaSoGiay = CUA_SO_GIAY } = {}) → { lan: Map<string, Lan>, theoBai: Map<string, { lan_id: string, vai: "chu"|"anh", cach: "rieng"|"suy-ra"|"album" }> }`
  - `posts`: dòng stg như `loadStgPosts` trả, có thể kèm `album_meta`; hàm tự tách chữ/ảnh bằng `laChiAnh`.
  - `Lan = { chu_ref: string|null, anh_refs: string[], album_keys: string[], so_chu_gan: number, cach: "suy-ra"|"album" }`;
    `anh_refs` xếp theo `posted_at` rồi `post_id`; `so_chu_gan` = max `soChuGan` trên các ảnh (đúng như `ghepChoMau` hôm nay).
  - Lần đăng chỉ sinh khi có ≥ 1 ảnh. `lan_id` = `chu_ref`, hoặc `post_id` nhỏ nhất của album khi không chữ.
  - `theoBai`: bài chữ → `vai:"chu", cach:"rieng"`; bài ảnh → `vai:"anh"`, `cach:"suy-ra"` (đợt B: `"album"` khi có khoá album).
- `capAnhChu(kq) → Map<string,string>`: ảnh → chữ từ kết quả `lanDang` (chỉ lần có `chu_ref`); dùng để so với `ganBaiAnh`.
- `docAlbum(client) → Promise<Map<string, object>>`: kiểm `information_schema.columns` (`stg_zalo_posts.album_meta`) như bộ nạp GT0;
  thiếu cột → Map rỗng; có cột → `SELECT DISTINCT ON (post_id) post_id, album_meta … WHERE album_meta IS NOT NULL ORDER BY post_id, captured_at DESC`.
- `kemAlbum(posts, album) → posts` gắn `album_meta` theo `post_id` (bài không có giữ nguyên).

- [ ] **Step 1: Viết test ma trận trước.** `pipeline/tests/lan-dang.test.mjs`, mỗi ô một `test("<tên ô>")`, mỗi ô assert
  `capAnhChu(lanDang(bai)) deepEqual ganBaiAnh(chu, anh)` và `cach`:
  ô = cùng nhóm+người trong 119 s · khác nhóm · khác người · đúng 120 s (ngoài) · ảnh trước chữ · ảnh sau chữ · hoà hai phía (chữ sau
  thắng) · hoà cùng phía (`post_id` nhỏ thắng) · thiếu `sender_id` · thiếu `conversation_id` · ảnh không có chữ nào · hai ảnh một chữ
  (`anh_refs` đúng thứ tự, `so_chu_gan` = max). Thêm: `theoBai` của chữ là `rieng`, của ảnh là `suy-ra`; tập không `album_meta` có 0 phần
  tử `cach:"album"`. Bài lấy khuôn trường từ dòng stg thật (chữ thay bằng chuỗi giả, `post_id` giả) — test không đọc DB.
  Ca `docAlbum` dùng client giả: trả cột vắng → Map rỗng, không gọi câu SELECT thứ hai; cột có → Map theo `post_id`.
- [ ] **Step 2:** `cd pipeline && node --test tests/lan-dang.test.mjs` → FAIL (`lan-dang.mjs` chưa có).
- [ ] **Step 3:** Viết `lan-dang.mjs`: nhóm ảnh theo `ganBaiAnh` (gọi lại chính nó — một nguồn luật), dựng `lan`/`theoBai`.
- [ ] **Step 4:** Chạy lại → PASS.
- [ ] **Step 5: Probe.** `probes/ban-tam.sh <ref> <thư mục>`: `git archive <ref> | tar -x`, liên kết `pipeline/node_modules`,
  `app/node_modules` từ checkout chính. `probes/dung-thu.sh`: chép khuôn `khoa-gom-hai-tang/probes/dung-thu.sh`, biến `GT2_NGUON`, chỉ nhận
  `oneinvest_may_thu|oneinvest_suite_*`. `lan-dang-don-vi.sh`: chạy test (xanh) → bản tạm HEAD, sed đổi luật hoà sang «bài chữ trước thắng»
  trong `pipeline/lib/gop-anh.mjs` của bản tạm, chạy test ở bản tạm → phải đỏ và stdout có tên ô hoà; in `E1 xanh · chiều đỏ đúng`.
  `khong-cot-album.sh`: test thuần (client giả) + `git diff --name-only origin/main -- db/migrations` rỗng.
- [ ] **Step 6:** Commit `feat(pipeline): GT2 lớp lần đăng lanDang + docAlbum (không album)`.

### Task 2: transform-media đọc lớp

Evals: E5. Phụ thuộc: Task 1. `independent: true` (chỉ `pipeline/transform-media.mjs`).

**Files:** Modify `pipeline/transform-media.mjs:59-87` (`baiAnhCuaTin`), `:89-96` (`noiSau`) · Create `probes/ba-noi-truoc-sau.sh` (nhánh `transform`), `probes/ba-noi-truoc-sau.mjs`

**Interfaces:** Consumes `lanDang`, `capAnhChu`, `docAlbum`, `kemAlbum`. Produces `export function khoaTrungMedia(cua) → (row) => boolean`
(tách luật trùng tệp/URL/băm ra khỏi `noiSau`, `noiSau` gọi nó; Task 5 dùng lại).

- [ ] **Step 1:** `baiAnhCuaTin`: `posts = kemAlbum(posts, await docAlbum(c))`, thay `ganBaiAnh(chu, anh)` bằng `capAnhChu(lanDang(posts))`.
  Xoá import `ganBaiAnh` khỏi tệp.
- [ ] **Step 2:** Tách `khoaTrungMedia`; `noiSau` giữ đúng hành vi (test sẵn có của transform-media phải xanh nguyên).
- [ ] **Step 3: Probe** `ba-noi-truoc-sau.sh transform`: dựng DB thử `oneinvest_suite_gt2_tm`, bản tạm `origin/main` (in sha) và HEAD;
  `ba-noi-truoc-sau.mjs --noi transform --goc <dir>` import `baiAnhCuaTin` của từng bản, so `offer_id → [post_id…]`; in số tin so (> 0), số
  tin lệch (= 0); `grep -c ganBaiAnh pipeline/transform-media.mjs` = 0. Chiều đỏ: bản tạm HEAD sed bỏ điều kiện `if (!offerId) continue`
  (bỏ lọc tin) → lệch > 0, in `offer_id` đầu tiên (mã số, không chữ).
- [ ] **Step 4:** `node --check pipeline/transform-media.mjs`; commit `feat(pipeline): GT2 transform-media đọc lớp lần đăng`.

### Task 3: Đọc ảnh bằng model đọc lớp, ghi `cach`

Evals: E6. Phụ thuộc: Task 1. `independent: true` (`pipeline/lib/vlm-anh.mjs`, `agent/src/agents/vlm-anh-s03.ts`).

**Files:** Modify `pipeline/lib/vlm-anh.mjs:61-64` (`luotTuDong`), `:123-158` (`chonTapDoc`) · Modify `agent/src/agents/vlm-anh-s03.ts:155,171-174`
(`AnhDoc`, `gopNhan`) · Test: `pipeline/tests/vlm-anh.test.mjs` (thêm ca), test agent cạnh `gopNhan` · Probe `ba-noi-truoc-sau.sh doc-anh`

**Interfaces:** Consumes `lanDang`. Produces: mỗi phần tử `tap[i].anh[j]` có `cach ∈ {"rieng","suy-ra","album"}` cạnh `nguon`;
`AnhDoc.cach: "rieng"|"suy-ra"|"album"`; `probabilities.anh[k].cach` chép từ `AnhDoc`.

- [ ] **Step 1: Test đỏ trước.** `vlm-anh.test.mjs`: ca «ảnh riêng có cach rieng, ảnh ghép có cach suy-ra»; ca «tập bài và sha256 không
  đổi so với ganBaiAnh» (dựng cùng bài, so `tap.map(post_id)` và `anh.map(sha256)`). Test agent: `gopNhan` giữ `cach` của từng ảnh, kể cả
  ảnh lỗi (`error_kind`).
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** `chonTapDoc` dùng `lanDang(that)`; `theoChu` từ `lan` có `chu_ref`; `luotTuDong(dong, nguon, cach)` mang thêm `cach`
  (`rieng` cho ảnh riêng, `theoBai.get(a).cach` cho ảnh ghép); `danhSachAnh` giữ nguyên trường. Agent: thêm `cach` vào `AnhDoc` và vào
  `chung` trong `gopNhan`.
- [ ] **Step 4:** `cd pipeline && node --test tests/vlm-anh.test.mjs`; `cd agent && npx tsc --noEmit` (chỉ 2 lỗi tồn đọng cũ) + test agent → PASS.
- [ ] **Step 5: Probe** `ba-noi-truoc-sau.sh doc-anh`: như Task 2 với `chonTapDoc` (`napTapDoc` trên DB thử): số bài so > 0, lệch tập bài
  và sha = 0, mọi `cach` thuộc tập cho phép. Ca đường ghi: chạy tác tử `vlm-anh-s03` với model giả có sẵn của test agent trên DB thử, đọc
  `silver_labels.probabilities->'anh'`: mọi phần tử có `cach` hợp lệ, ≥ 1 `suy-ra`. Chiều đỏ: (a) bản tạm sed bỏ phần ảnh ghép khỏi `luot`
  → lệch > 0, in `post_id`; (b) bản tạm sed bỏ `cach` khỏi `chung` → ca đường ghi đỏ, in `post_id`.
- [ ] **Step 6:** Commit `feat(pipeline,agent): GT2 đọc ảnh theo lần đăng, ghi cach mỗi ảnh`.

### Task 4: Màn gắn nhãn đọc lớp (`ghepChoMau`, `label-ghep`)

Evals: E7. Phụ thuộc: Task 1. `independent: true` (`pipeline/lib/ghep-mau.mjs`, `pipeline/label-ghep.mjs`).

**Files:** Modify `pipeline/lib/ghep-mau.mjs:13-60` · Modify `pipeline/label-ghep.mjs:96-126` · Test: `pipeline/tests/ghep-mau.test.mjs`
(mới, thuần) · Probe `probes/gan-nhan.sh`

**Interfaces:** Consumes `lanDang`. Produces `ghepChoMau(items, posts, { luc } = {})` → giá trị ghep như Global Constraints:
`cach` = `lan.cach` khi thẻ thuộc một lần đăng, `null` cho ảnh lẻ không lần đăng; `so_anh_album` = số ảnh `cach:"album"` của lần (đợt A
luôn 0); `luat: "lan-dang@1"`; `luc` = ISO giờ ghép (tham số, `label-ghep` truyền `new Date().toISOString()`).

- [ ] **Step 1: Test đỏ trước.** `ghep-mau.test.mjs`: cụm mỗi thẻ bằng cụm của `lanDang` (chu_ref, anh_refs, so_chu_gan, trung_voi giống bản
  cũ trên cùng bài); có `cach`, `so_anh_album`, `luat:"lan-dang@1"`, `luc` đúng tham số; thẻ ảnh lẻ không chữ: `chu_ref:null, cach:null`.
- [ ] **Step 2:** FAIL → **Step 3:** viết; `label-ghep.mjs` truyền `luc`. Nhánh `giu` (lát đã có ghép, không `--lam-lai`) không đổi.
- [ ] **Step 4:** `cd pipeline && node --test tests/ghep-mau.test.mjs` → PASS.
- [ ] **Step 5: Probe** `gan-nhan.sh` (`db-thu.sh oneinvest_suite_gt2_gn --chay`): tạo lát mới từ bài có ảnh ghép → `label-ghep --lat` →
  mọi `ghep` khác null có `luat` và `cach`, cụm bằng lớp; chạy lại không `--lam-lai` → `ghi = 0` và băm cột `ghep` không đổi; lát đóng băng
  dựng sẵn không `luat` chạy lại → cột không đổi (không thêm `luat`). Đối chứng: `--lam-lai` → `ghi > 0`. Chiều đỏ: bản tạm sed
  `giu = daCo && !lamLai` → `giu = false` → ca «không ghi lại» đỏ, in `item_id`.
- [ ] **Step 6:** Commit `feat(pipeline): GT2 ghép thẻ gắn nhãn theo lần đăng, ghi cach + luat`.

### Task 5: Lệnh đo `do-lan-dang.mjs`

Evals: E2, E10, E11. Phụ thuộc: Task 2, 3, 4. `independent: false`.

**Files:** Create `pipeline/do-lan-dang.mjs`, `pipeline/tests/do-lan-dang.test.mjs` · Probes `khop-cu.sh` (+ `khop-cu.mjs`), `ba-noi.sh`,
`so-truoc-sau.sh`, `soat-dau-ra.mjs`

**Interfaces:** Consumes mọi thứ trên + `khoaTrungMedia`. Produces CLI `node pipeline/do-lan-dang.mjs [--json]`, đọc `DATABASE_URL`, một
giao dịch `READ ONLY`, `SET statement_timeout = '60s'`. Hàm thuần xuất ra để test: `soLechTransform(tin, mediaRows, kq)`,
`soLechDocAnh(loai, kq)`, `soLechGanNhan(items, posts, kq)`, `wilson(k, n) → [lo, hi]`, `nhomNhan(items, nhan)`.

Luật so (ghim, test từng luật):
- **transform**: mỗi tin S03, A = `post_id` nguồn của dòng `media` (cột khoá bài nguồn của 053) không nằm trong `post_ids`; E = ảnh của các lần
  có `chu_ref ∈ post_ids`. Thừa = A \ E. Thiếu = E \ A, trừ bài mà MỌI tệp của nó trùng (`khoaTrungMedia`) dòng media đã có của tin.
- **doc-anh**: tập `post_id` có `ly_do:"chi-anh-da-gan"` trong `loai` của `chonTapDoc` = tập ảnh thuộc lần có `chu_ref`.
- **gan-nhan**: chỉ lát có `ghep.luat === "lan-dang@1"`; lớp tính trên bài có `posted_at ≤ ghep.luc`; so `chu_ref`, `anh_refs`. Lát không
  `luat`: in riêng (số thẻ, số khác lớp), không cộng vào lệch.
- In số bài ảnh: ghép album · ghép suy ra · không lần đăng · có từ 2 chữ trong cửa sổ · album thắng luật thời gian (đợt A = 0).
- Nhãn «Ghép sai» = case kind `ghep-sai` (`app/src/lib/labels-normalize.ts` `CASE_KINDS`). Hai nhóm: trước (lát không `luat`), sau (lát
  `lan-dang@1`); mỗi nhóm in thẻ có ảnh ghép đã gắn nhãn (n), số «Ghép sai», tỉ lệ + Wilson 95% khi n ≥ 30, không thì `chưa đủ mẫu`.
- Thoát 1 khi bất kỳ lệch nào khác 0, in tên nơi + `post_id` (hay `item_id`) đầu tiên.

- [ ] **Step 1: Test thuần trước** `do-lan-dang.test.mjs`: mỗi luật so một ca xanh + một ca lệch; ca «ảnh trùng» không tính thiếu; ca
  «bài sau `luc`» không tính lệch; `wilson(0,30)` cận dưới 0; n = 29 in `chưa đủ mẫu`; đầu ra không chứa trường chữ bài/tên.
- [ ] **Step 2:** FAIL → **Step 3:** viết → **Step 4:** PASS.
- [ ] **Step 5: Probes.** `khop-cu.sh` (E2): DB thử, `khop-cu.mjs` so `capAnhChu(lanDang)` với `ganBaiAnh` trên mọi bài → số cặp so (in), lệch 0;
  chiều đỏ `--cua-so-mot-ben 60` → lệch > 0, thoát 1, in `post_id`. `ba-noi.sh` (E10): DB thử → chạy `transform-media.mjs` của nhánh (ghi
  `media`) → `label-ghep` một lát mới → dựng một lát cũ không `luat` → `do-lan-dang.mjs` thoát 0; chiều đỏ: bản tạm sed lời gọi `lanDang`
  trong `transform-media.mjs` thêm `{ cuaSoGiay: 60 }`, chạy transform bản tạm rồi `do-lan-dang` → thoát 1, in `transform` + `post_id`.
  `so-truoc-sau.sh` (E11): in bảng số; bản sao bớt một nhãn `ghep-sai` → số in giảm đúng 1; `soat-dau-ra.mjs` (bộ soát: không chuỗi
  `scheme://…@`, không đoạn ≥ 20 ký tự trùng `text` của bài nào) xanh trên đầu ra thật, đỏ khi cấy một đoạn chữ bài.
- [ ] **Step 6:** Commit `feat(pipeline): GT2 lệnh đo do-lan-dang — ba nơi đồng nhất, số trước/sau`.

## Đợt B — sau khi GT0 `ma-album-s03` gộp vào main

Điều kiện mở: `git merge-base --is-ancestor <sha gộp GT0> HEAD` (lấy main khi GS gọi «GT2: lấy main»). Chưa gộp thì dừng ở cuối đợt A,
báo GS một dòng.

### Task 6: Luật album trong lớp + ba nơi

Evals: E3, E4 (phần album), E6 (`cach:"album"`). Phụ thuộc: Task 1–5, GT0. `independent: false`.

**Files:** Modify `pipeline/lib/lan-dang.mjs` · Test `pipeline/tests/lan-dang-album.test.mjs` · Probe `probes/lan-dang-album.sh`

**Interfaces:** `Lan.album_keys` = khoá `JSON.stringify([conversation_id, sender_id, group_layout_id])`; `theoBai` ảnh album `cach:"album"`;
`lan.cach:"album"` khi có khoá. Thêm `demAlbumThang(posts, kq) → number` (ảnh album mà `ganBaiAnh` gán chữ khác chữ của lần) cho Task 5.

- [ ] **Step 1: Fixture qua bộ nạp GT0.** Test dựng `RawItem` có `meta.albumMeta`, chạy `albumMetaOf` của `pipeline/import-airbnb.mjs` (GT0) để
  ra `album_meta` — không viết tay khuôn `album_meta`. Ô: album một chữ · album vắt hai chữ (ảnh 1 gần chữ X, ảnh 2 gần chữ Y → cả album về
  chữ gần nhất với bất kỳ ảnh) · album không chữ (`lan_id` = `post_id` nhỏ nhất, `chu_ref:null`) · cùng `group_layout_id` khác hội thoại → hai
  album · khác người → hai album · album xen ảnh lẻ. Một assert mỗi ô; `cach` chữ↔ảnh vẫn không bao giờ `album`.
- [ ] **Step 2:** FAIL → **Step 3:** viết luật 2, 3 của thiết kế → **Step 4:** PASS + test Task 1 vẫn xanh.
- [ ] **Step 5:** `do-lan-dang` in «ghép theo album», «album thắng» bằng `demAlbumThang`; `ghepChoMau` điền `so_anh_album`.
- [ ] **Step 6: Probe** `lan-dang-album.sh`: test xanh; bản tạm sed gán từng ảnh album theo luật thời gian → ô «album vắt hai bài chữ» đỏ, in
  khoá album. Commit `feat(pipeline): GT2 lớp lần đăng dùng mã album (GT0)`.

### Task 7: Thẻ gắn nhãn hiện «M ảnh cùng album»

Evals: E8, E9. Phụ thuộc: Task 6. `independent: false`.

**Files:** Modify `app/src/lib/labels-anh.ts:42-61` (`Ghep`, `GhepHien`, `docGhep`, `ghepHien`) · Modify
`app/src/components/ops/labels/anh-bai.tsx:27-37` · Test `app/tests/labels-anh-lan-dang.test.tsx` · Create `pipeline/scripts/gt2-ui-seed.mjs`
· Modify `CONTEXT.md` (thuật ngữ «lần đăng») · Probe `probes/the-app.sh`

**Interfaces:** `Ghep` thêm `cach: "suy-ra"|"album"|null`, `so_anh_album: number`, `luat: string|null` (lát cũ: null/0/null).
`GhepHien` thêm `soAnhAlbum: number` (0 khi `cach !== "album"` hoặc lát cũ). Không trường nào mang mã bài xuống trình duyệt.

- [ ] **Step 1: Fixture thật.** Script nhỏ trong test gọi `ghepChoMau` (Task 4, 6) trên bài fixture của Task 6 để ra bốn giá trị `ghep`:
  album · suy ra · không chữ có album · lát cũ (giá trị `ghep` cũ không `cach`, lấy từ một dòng cột thật đã có trước GT2, mã bài giả).
- [ ] **Step 2: Test đỏ.** Render `AnhBai`: album → «Ghép suy ra · N ảnh» và «M ảnh cùng album»; suy ra và lát cũ → không có nhãn album;
  không chữ có album → «Không có tin chữ trong 2 phút» + nhãn album. Mã bài: lấy mọi `post_id` trong props đầu vào (đối chứng: có mặt), assert
  vắng trong HTML, kể cả `data-*` và `title`.
- [ ] **Step 3:** Viết: `Badge variant="info-light"` cùng hàng `data-labels-ghep`, chữ `{fmtInt(soAnhAlbum)} ảnh cùng album`, thuộc tính
  `data-labels-ghep-album=""` (rỗng). Thêm «lần đăng» vào `CONTEXT.md` (nhãn · `lan_dang` · không slug · định nghĩa · `_Avoid_`: «album» khi
  nói cả lần đăng).
- [ ] **Step 4:** `cd app && npx vitest run tests/labels-anh-lan-dang.test.tsx && npx tsc --noEmit && npm run lint` → PASS. Tự soát ReUI
  (`.agents/skills/reui/SKILL.md`) trên hai tệp app.
- [ ] **Step 5:** `gt2-ui-seed.mjs`: nạp bài qua bộ nạp GT0 (snapshot thử), chạy `label-ghep` một lát; chỉ chạy trên DB tên
  `oneinvest_suite_gt2_ui` (từ chối tên khác). `the-app.sh`: chạy test; chiều đỏ trên bản tạm: (a) `ghepHien` bỏ điều kiện `cach === "album"`
  → ca lát cũ đỏ, in trạng thái; (b) thêm `data-post={post_id}` vào badge → ca mã bài đỏ, in `post_id`.
- [ ] **Step 6:** Commit `feat(ops-labels): GT2 thẻ gắn nhãn hiện ảnh cùng album`.

## Sau Task 7

S4 qua soát M5 (E2, E5, E6, E7, E10–E13 chạm DB; E9 ui-check). Đường nền đã xanh ở 8d38f5910.
