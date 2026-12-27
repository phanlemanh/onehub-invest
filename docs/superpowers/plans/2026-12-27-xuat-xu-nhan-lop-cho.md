# NB2 ghi ai lưu nhãn, model, nấc — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi nhãn đánh giá ghi ai lưu, model, nấc, giờ duyệt; nhãn máy nộp nằm ở bảng chờ tới khi người chấp thuận; nhãn cũ ghi lại theo bốn sổ.

**Architecture:** Migration 188 thêm cột vào `eval_labels` và ba bảng chờ riêng, nên các tệp đang đọc bảng nhãn không phải đổi. Đường lưu của màn gắn nhãn tự suy nấc và nguồn
nháp trong giao dịch lưu. Lô đi qua một lệnh nộp ở máy thu và một route Ops. Nhãn cũ ghi bằng hai lệnh tách khỏi migration.

**Tech Stack:** PostgreSQL SQL, Next.js route (TypeScript strict), Node .mjs + pg. Không thư viện mới.

**Spec:** `docs/superpowers/specs/2026-12-26-xuat-xu-nhan-lop-cho-design.md` · hợp đồng và phép đo: `_acceptance/xuat-xu-nhan-lop-cho/`

## Global Constraints

- Không ghi gì lên DB máy thu hay cloud trong hàng này. Áp sau khi gộp, theo `ap-may-thu.md`, khi Cổng Bằng chứng đã ký.
- Test chạm DB chỉ chạy ở M5 qua khe chấm, trên cụm dùng một lần (`db/db-thu.sh … --chay-trong`), riêng E9 trên bản chép. Trên Mac mini chỉ chạy test thuần, với
  `DATABASE_URL=postgres://127.0.0.1:1/khong`.
- `saved_by`: `human` · `machine` · `unknown`, mặc định `unknown`. `provenance_basis`: `at_save` · `ledger`. Trạng thái lô: `pending` · `approved` · `returned` · `withdrawn`.
  Xuất xứ khi đọc: `human_blind` · `human_after_draft` · `machine_batch` · `unknown`.
- Lô chỉ nhận nấc 2 và ô có trong danh sách đã ký. Danh sách giao kèm là rỗng; không cờ, không biến môi trường nào thay được nó.
- Bốn sổ có chữ bài: không vào kho, không lên GitHub; đầu ra của lệnh và phép đo chỉ có số đếm. Bốn bảng nhãn không lên cloud.
- Không biết thì để rỗng, không đoán: model, phiên bản lời nhắc, giờ duyệt.
- Bố cục và chữ trên màn không đổi.
- Mã của commit gốc đem so là `56a1c7958199e4345d1198a6449b819466f4817c`, ghim ở `rang/goc.txt`; lấy cả cây bằng `git archive`, không dùng merge-base.
- Thứ tự gộp: sau PL22. `sync-cloud.mjs` và `CONTEXT.md` viết ở commit cuối, khi HT85 đã vào `main`.

## Review Focus

- Ràng buộc DB gặp ô rỗng: `CHECK` ra `NULL` thì PostgreSQL cho qua, nên dòng `machine` thiếu cả `reviewed_at` lẫn `provenance_basis` có thể lọt. Phải bị từ chối (Task 1).
- Mã đã gộp mà migration chưa áp, hoặc đã lùi: lưu nhãn và phép đo hằng ngày vẫn chạy như hôm nay (Task 2, Task 4).
- Nháp đổi nội dung mà giữ nguyên tên cách đọc: lưu phải bị chặn, vì người gắn chưa thấy nháp mới (Task 4).
- Người gắn kẹt vòng 409: biểu mẫu không hiện nháp trong khi máy chủ thấy nháp. Phải lưu được, nấc 0 (Task 4).
- Người chấp thuận đang mở một thẻ thì lô chứa thẻ ấy được duyệt: bấm Lưu phải báo thẻ đã có nhãn, không báo «đã lưu» rồi mất phần vừa sửa (Task 5).

## Bản đồ tệp

| Tệp | Việc |
|---|---|
| `db/migrations/188_xuat_xu_nhan.sql`, `db/migrations/lui/lui-188.sql` | lược đồ và lùi |
| `pipeline/lib/xuat-xu-nhan.mjs` | luật xếp xuất xứ, một nơi, cho mọi lệnh đọc |
| `pipeline/label-dong-bang.mjs`, `pipeline/{,lib/}eval-classify.mjs`, `pipeline/{,lib/}do-hang-ngay.mjs` | in xuất xứ |
| `pipeline/label-xuat-xu-rut-so.mjs`, `pipeline/label-xuat-xu-ghi.mjs` | nhãn cũ |
| `app/src/lib/labels-queries.ts`, `labels-cuon-chieu.ts`, route `ops/labels`, ba tệp ở `components/ops/labels/` | người lưu ở màn |
| `app/src/lib/autonomy-levels.ts`, `labels-batches.ts`, `api-surface.ts`, `app/scripts/nop-lo-nhan.ts`, route `ops/labels/batches/[batchId]` | lớp chờ |
| `pipeline/lib/bang-cam-cloud.mjs`, `pipeline/sync-cloud.mjs` | chặn bốn bảng nhãn lên cloud |
| `CONTEXT.md`, hồ sơ `_acceptance/xuat-xu-nhan-lop-cho/` | tên code, tờ áp, phép đo |

Test: `app/tests/xuat-xu-nhan.test.tsx` (ca `NB2-AC-1` tới `NB2-AC-4`), `pipeline/scripts/xuat-xu-nhan.itest.mjs` (ca `NB2-AC-5` tới `NB2-AC-9`). Mỗi ca có bản đột biến đỏ trên cùng dữ
liệu, kèm thông điệp ghim. `rang/do.sh AC-n` theo khuôn `_acceptance/che-ten-nguon-trong-chu-bai/rang/test-app.sh`: 0 ca chạy thì thoát 3.

---

### Task 1: Lược đồ và lùi

Phục vụ E5, E10 · `independent: false`, mọi task sau đứng trên nó.

**Files:** Create `188_xuat_xu_nhan.sql`, `lui-188.sql`, `rang/do.sh`, `rang/goc.txt`, `pipeline/scripts/xuat-xu-nhan.itest.mjs`

**Produces:**
- `eval_labels` thêm `saved_by text NOT NULL DEFAULT 'unknown'`, `draft_source text`, `model text`, `prompt_version text`, `autonomy_level smallint`, `reviewed_at timestamptz`,
  `reviewed_by text`, `batch_id text`, `provenance_basis text`.
- Ràng buộc có tên: `eval_labels_saved_by_check`, `eval_labels_level_check` (0–4), `eval_labels_reviewed_check`, `eval_labels_blind_check` (nấc 0 thì `draft_source`, `model` rỗng),
  `eval_labels_provenance_basis_check`, `eval_labels_batch_fk` (không cascade).
- `eval_label_batches(batch_id PK, lat, model, prompt_version, autonomy_level = 2, content_sha256, status, submitted_at, decided_by, decided_at, withdrawn_by, withdrawn_at)`;
  `batch_id` khớp `^[a-z0-9][a-z0-9-]{2,63}$`.
- `eval_label_pending(batch_id, item_id, field, value, not_stated, basis)` khoá chính (batch_id, item_id, field); `eval_label_pending_reasons(batch_id, item_id, reason)` khoá chính
  (batch_id, item_id). `item_id` tham chiếu `eval_label_items` `ON DELETE CASCADE`, như các bảng nhãn hiện có. `field` và `basis` cùng danh sách giá trị với `eval_labels`.

- [ ] Viết ca `NB2-AC-5`: bảy ca từ chối của E5, thêm ca `machine` có `reviewed_by` mà rỗng cả `reviewed_at` lẫn `provenance_basis`; mỗi ca so đúng tên ràng buộc. Hai đối chứng vào
  được. So danh sách `field`, `basis` của bảng chờ với `eval_labels`. Chiều đỏ: gỡ từng ràng buộc.
- [ ] Viết nửa lược đồ của ca `NB2-AC-9`: áp hai lần; lùi so ảnh chụp cột, bảng, ràng buộc, view, băm nhãn; còn một lô `pending` hoặc một nhãn có `batch_id` thì lùi dừng, thông điệp có
  số; áp lại sau khi lùi.
- [ ] Viết migration theo kiểu mẫu `185_hang_viec.sql`. `eval_labels_reviewed_check` dùng `IS NOT NULL` và `IS NOT DISTINCT FROM`. `lui-188.sql` ghi ở đầu tệp: lùi làm mất xuất xứ ghi
  lúc lưu.
- [ ] Chạy ở M5 `bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-5`, thoát 0. Commit.

### Task 2: Xuất xứ trong tệp đóng băng và hai phép đo

Phục vụ E6, E7 · `independent: false` (chung tệp itest với Task 1, Task 3).

**Files:** Create `pipeline/lib/xuat-xu-nhan.mjs`; Modify `label-dong-bang.mjs`, `lib/eval-classify.mjs`, `eval-classify.mjs`, `lib/do-hang-ngay.mjs`, `do-hang-ngay.mjs`,
`pipeline/scripts/tap-nhan-hai-khu.itest.mjs:275`

**Produces:**
- `XUAT_XU = ["unknown", "machine_batch", "human_after_draft", "human_blind"]`, yếu tới mạnh
- `xuatXu({ saved_by, draft_source }): string` — `machine` → `machine_batch`; `human` có nguồn nháp → `human_after_draft`, không có → `human_blind`; còn lại `unknown`
- `yeuNhat(ds: string[]): string`
- `dongBang(nhan)`: mỗi dòng thêm `provenance`, `model`; model hai người khác nhau thì `null`. `docTapDongBang` kiểm băm trên dòng gốc rồi mới điền `unknown`, `null` cho dòng thiếu.
- `chamTheoXuatXu(tin): Record<string, O[]>`, `giuNhapTheoXuatXu(the, ngay): Record<string, KetQua>` — gọi lại đúng `chamO`, `giuNhap` trên từng nhóm thẻ.

Một thẻ vào đúng một nhóm: xuất xứ yếu nhất trong các dòng nhãn đã vào phép chấm, không tính ô bị bỏ. Nhờ vậy tổng các nhóm bằng số chung; phân khúc vắng ở một nhóm thì ghi 0. Hai hàm
cũ và dòng ghi `dq_check_results` không đổi, phần tách chỉ in ra. Câu SELECT lấy cột mới qua `to_jsonb(l) ->> 'saved_by'`, nên DB chưa áp 188 thì ra `unknown`, không lỗi.

- [ ] Viết ca `NB2-AC-6`: lát 9 thẻ, bảng xuất xứ viết tay, đủ sáu cặp; năm tệp trong `pipeline/eval-sets` và một tệp do mã ở commit gốc sinh. Bảng viết trước: ba tệp có `dong` đọc
  được, hai tệp `pl20-doc-bu*` ném lỗi như hôm nay.
- [ ] Viết ca `NB2-AC-7`: bảng số viết tay; số chung bằng đầu ra của cây commit gốc trên cùng DB.
- [ ] Thêm ca chạy `dongBangLat`, `docNhanNguoi`, `docThe` trên DB đã lùi 188: không lỗi, mọi thẻ `unknown`.
- [ ] Viết mã. Dòng 275 của phép đo PL35 đòi đúng năm khoá mỗi dòng: thêm `model`, `provenance`.
- [ ] Chạy ở M5 `do.sh AC-6`, `do.sh AC-7` và riêng ca PL35-AC-8. Commit.

### Task 3: Ghi xuất xứ cho nhãn cũ

Phục vụ E8, E9 · `independent: false` (chung tệp itest).

**Files:** Create `pipeline/label-xuat-xu-rut-so.mjs`, `pipeline/label-xuat-xu-ghi.mjs`, `rang/so-that.sh`

**Produces:**
- `rutSo({ thuMuc, bam }): Dong[]`; lệnh: `--so <thư mục> --ra <tệp>`. Tệp CSV đúng bảy cột: `lat,item_id,saved_by,draft_source,model,ledger_batch,reviewed_at`. In băm, số dòng, số
  theo `saved_by`.
- `ghiXuatXu(c, dong, { ghi }): { machine, human, doi, giu }`; lệnh: `--tep <tệp> --bam <sha256>` chạy thử, thêm `--ghi` mới ghi.

Luật đọc sổ, đã đếm trên sổ thật 27/12 ra đúng 564 và 134. Dòng có `item_id` không phải số là chú thích, bỏ. Tên lát bằng tên sổ.

| Sổ | Máy lưu | Người lưu | Không vào tệp rút gọn |
|---|---|---|---|
| hai-khu-ghep-b, theo `manh_sua` | mở đầu «lưu bởi trợ lý» (94) hay «trợ lý bấm Lưu» (11); giờ duyệt là mốc ISO trong ô | chữ khác (115) | rỗng (13) |
| hai-khu-ghep-c, s03-cuon-chieu, theo mọi dòng `ket_qua_Manh` của thẻ | có «duyệt lô» hay «trợ lý lưu», không phân biệt hoa thường (110 và 239) | có chữ khác (0 và 19) | rỗng |
| hai-khu-truc | mọi thẻ (110) | — | — |

Người lưu: `draft_source = labeling-assistant`. Model: tên `claude-…` trong chính các ô kết quả của thẻ khi chỉ có một tên; hai sổ kia không ghi model theo thẻ nên để rỗng.
`prompt_version` luôn rỗng. Lô: số sau «duyệt lô».

- [ ] Viết ca `NB2-AC-8` theo E8: bốn sổ giả đúng khuôn cột, có dòng chú thích và ô thừa cột như sổ thật. Chạy lần hai 0 dòng đổi. Bốn ca dừng, mỗi ca 0 dòng đổi: sai băm, mã thẻ lạ,
  thẻ có dòng `at_save`, thẻ có hai người gắn.
- [ ] Viết hai lệnh. Lệnh ghi chạy một giao dịch, so băm các cột cũ trước và sau ngay trong giao dịch, lệch thì ROLLBACK và thoát 1.
- [ ] `so-that.sh`: biến `NB2_TEP_RUT_GON`, `NB2_BAM_RUT_GON`; thiếu biến, thiếu tệp hay sai băm thì thoát 2. Chỉ in số đếm.
- [ ] Rút tệp thật ở Mac mini ra `~/.local/share/onehub/nb2/` (chỉ đọc bốn sổ, không chạm DB), ghi băm và số dòng 698 vào hồ sơ; chép sang M5 theo đường nội bộ. Chạy ở M5 `do.sh AC-8`,
  `so-that.sh`. Commit.

### Task 4: Người lưu ở màn gắn nhãn

Phục vụ E1 · `independent: true` so với Task 2 và Task 3.

**Files:** Modify `labels-queries.ts`, `labels-cuon-chieu.ts`, `app/src/app/api/v1/ops/labels/route.ts`, `luu-nhan.tsx`, `label-form-nhom.tsx`, `label-form.tsx`; Create
`app/tests/xuat-xu-nhan.test.tsx`

**Produces:**
- `tachKhoaNhap(khoa): { model: string | null; promptVersion: string | null }` — chỉ tách khoá `doc-gop:gateway:<model>:<phiên bản>`; model không giữ tiền tố `gateway:`
- `manHienNhap(lat, latCoNhom: boolean): boolean` — lát cuốn chiếu, hoặc lát có thẻ mang `stratum`; đúng điều kiện `labels-view.tsx:208-219` dùng `LabelFormNhom`
- `dongCuaLat(lat, rowsVao, reasonVao): { ok: true; rows; reason } | { ok: false; status: 400; error }` — phần đầu của `ghiNhan` hôm nay, tách ra để lô dùng chung
- `ghiNhan(c, userId, lat, itemId, rowsVao, reasonVao?, nhapThay?: NhapMay | null)` — `undefined` là lời gọi không kèm nháp
- body POST thêm `draft?: { key: string; cells: Record<string, string | null> } | null`; `NHAP_DA_DOI = "Nháp của tin này vừa đổi"`

Biểu mẫu gửi cả khoá lẫn giá trị nháp đang hiện, vì `label-nhap-ghep --lam-lai` đổi nội dung mà giữ khoá. Máy chủ tính lại nháp bằng `boONhapCoTen(nhapChoLat(lat, draft), so)`, chỉ khi
`manHienNhap` đúng, và so trọn; lệch thì 409 `NHAP_DA_DOI`. `guiNhan` đã coi mọi 409 khác «đã gắn của tôi» là «sang tin kế», và tin kế chính là thẻ ấy với nháp mới. Sổ tên chỉ nạp khi thẻ
có nháp. Mỗi lượt lưu hỏi `pg_attribute` theo `to_regclass('eval_labels')`, trong giao dịch, không nhớ lại: chưa có cột `saved_by` thì chèn như hôm nay và `console.warn` một dòng. Nháp đọc
bằng `to_jsonb(i) -> 'draft'`. Nhờ vậy sáu tệp test cũ tự dựng bảng từ 054, 072, 076 không phải sửa.

- [ ] Viết ca `NB2-AC-1` theo E1, thêm: nháp đổi giá trị mà giữ khoá → 409; lát khai ô có nháp mà không thẻ nào có `stratum` → lưu được, nấc 0; lát cuốn chiếu không `stratum` → nấc 1;
  sổ tên không đọc được mà thẻ không nháp → lưu được; DB đã lùi 188 → lưu được.
- [ ] Viết mã. Giữ nguyên các chuỗi mà phép đo cũ thay: `[itemId, userId, r.field, r.value, r.not_stated, r.basis]`, `.map((r) => ({ ...r, basis: null }))`, câu chặn `BASIS_KHONG_DOI`,
  `return { kind: "mat-ket-noi" }`. Không viết `sale_offers` hay `meta` trong `labels-queries.ts` và thư mục route `labels`, kể cả chú thích: phép quét của PL7 cấm.
- [ ] `cd app && npx tsc --noEmit && npm run lint`; ở M5 chạy `do.sh AC-1` và các tệp `labels*`, `do-hang-ngay-labels`, `che-ten-trong-chu-bai`, `khu-trung-anh`. Commit.

### Task 5: Nộp, chấp thuận, trả, rút lô

Phục vụ E2, E3, E4 · `independent: false`, dùng `dongCuaLat` của Task 4.

**Files:** Create `autonomy-levels.ts`, `labels-batches.ts`, `app/scripts/nop-lo-nhan.ts`, `app/src/app/api/v1/ops/labels/batches/[batchId]/route.ts`; Modify `app/src/lib/api-surface.ts:53`,
`labels-queries.ts`, `app/tests/viewer-the-duyet.test.tsx:547,632`

**Produces:**
- `LEVEL_2_CELLS: readonly { lat: string; field: LabelField }[] = []`
- `nopLo(c, vao: LoVao): KetQuaNop`, `LoVao = { batch_id, lat, model, prompt_version, autonomy_level, items: { item_id, values: RawLabels, reason? }[] }`; lát khai ô thì `values` chỉ mang ô của lát
- `chapThuanLo(c, userId, batchId)`, `traLo(c, userId, batchId)`, `rutLo(c, userId, batchId)`: `{ ok: true; labeled?; skipped?; removed? } | { ok: false; status: 404 | 409; error }`
- Lệnh `node --import tsx scripts/nop-lo-nhan.ts --tep <tệp.json>`: thoát 0 đã nộp hoặc đã có y hệt, 1 bị từ chối, 2 gọi sai.

Quyết định thi công:
- Mọi việc khoá dòng lô trước, thẻ sau, thẻ theo `item_id` tăng dần. `nopLo` chèn dòng lô `ON CONFLICT DO NOTHING` rồi mới khoá thẻ và xét lô chờ khác.
- Nộp lại cùng mã: cùng `content_sha256` thì 0 dòng thêm, in trạng thái hiện tại của lô (kể cả đã duyệt, trả, rút); khác thì từ chối. Băm tính trên nội dung đã chuẩn hoá, thẻ xếp theo mã.
- Thứ tự kiểm một thẻ: thuộc lát → điền đủ ô bằng `luotRutGon` khi lát khai ô → `chuanHoaLuot` → `dongCuaLat` → `kiemDanhMuc(rows, c)` → mọi ô còn lại có trong danh sách đã ký. Mọi câu
  đọc đi qua client của giao dịch.
- `chapThuanLo`: `labeler_id` và `reviewed_by` là người chấp thuận; `saved_by = machine`, `provenance_basis = at_save`, `reviewed_at = now()`; `draft_source` rỗng.
- `rutLo` xoá `eval_labels` theo `batch_id`, rồi xoá lý do của đúng các cặp (thẻ, người gắn) mà `DELETE … RETURNING` trả về.
- `ghiNhan`: người gọi đã có nhãn ở thẻ và nhãn ấy từ lô thì 409 `DA_CO_NHAN_TU_LO`, khác câu «đã gắn của tôi», nên màn báo rồi sang tin kế.
- Route: `kiemQuyen(req, "label.write")` trước, `VERCEL === "1"` trả 503 sau, như route đang có. Hành động lạ 400, lô không có 404, sai trạng thái 409.
- Ca nộp được chạy trên bản chép mã có danh sách thử, theo hàm `chep` của `che-ten-trong-chu-bai.test.tsx`.

- [ ] Viết ca `NB2-AC-2`. Một lô 6 thẻ ở lát theo nhóm, rồi lặp lại y phép đo với một lô 6 thẻ ở lát cuốn chiếu và một ở lát `do2-tin-can`, vì ba tệp chỉ đọc lát của mình. Bảng tệp → lát →
  hàm viết trước. Dữ liệu có một cặp thẻ trùng chữ cho `ghepLat`; so `chamLuot` sau khi bỏ trường giờ, model giả, không gọi mạng.

  | Lát | Hàm so trước và sau |
  |---|---|
  | theo nhóm | `tinKe` `tienDo` `nhomCuaLat` `dongThuan` · `doiChieu` `bangTruongHop` · `dongBangLat` · `docNhanNguoi` · `xuatTruongHop` · `docDongThuan` · `doLanDang` · `docNhanNgay` · `gom` · `nhapLat` `ghepLat` (`thu: true`) · `docTheTheoLat` (`chiCoNhan`) · `chamLuot` |
  | cuốn chiếu | `docThe` · `soSanh` |
  | do2-tin-can | `docTheSoat` |

- [ ] Phần quét mã của `NB2-AC-2`: bỏ chú thích, lấy tệp có `FROM` hay `JOIN` `eval_labels` ngoài câu `DELETE`, bỏ tệp test và fixture. So với danh sách viết trước: 23 tệp, cộng hai tệp mới có tên
  là `labels-batches.ts`, `label-xuat-xu-ghi.mjs`. Không tệp nào trong 23 nhắc bảng chờ.
- [ ] Mười một ca từ chối và hai ca nộp lại theo E2. Ca `NB2-AC-3`, `NB2-AC-4` theo E3, E4, thêm: lý do của người chấp thuận ở thẻ ngoài lô còn nguyên sau khi rút; bấm Lưu thẻ vừa được duyệt từ
  lô ra `da-co-nguoi`; nộp lại và chấp thuận cùng một lô song song không deadlock.
- [ ] Viết mã. Khai route ở `api-surface.ts` và ở bảng kiểm kê của `viewer-the-duyet.test.tsx`, số đếm 40 thành 41.
- [ ] `npx tsc --noEmit`, `npm run lint`, `node scripts/check-portal-compliance.mjs`; ở M5 `do.sh AC-2`, `AC-3`, `AC-4` và `quyen-bon-vai`, `viewer-the-duyet`, `api-surface*`. Commit.

### Task 6: Chặn cloud, tờ áp, tên code

Phục vụ E10, E11 · `independent: false`, làm cuối, sau khi HT85 vào `main` và nhánh đã lấy `main`.

**Files:** Create `pipeline/lib/bang-cam-cloud.mjs`, `ap-may-thu.md`, `rang/ho-so-ap.sh`; Modify `pipeline/sync-cloud.mjs` (khối `BANG_CAM_FILL`), `CONTEXT.md`, `evals.yaml`

- [ ] `bang-cam-cloud.mjs` xuất danh sách bốn bảng nhãn; `bangCamTrongFill` xét cả danh sách ấy. `BANG_CAM_FILL` giữ hai tên như cũ, và chữ `eval_label` không xuất hiện trong `sync-cloud.mjs`: hai phép
  đo đã ký đòi đúng như vậy. Viết nửa cloud của ca `NB2-AC-9`: cấy từng tên vào bản sao FILL thì đỏ, gọi đúng tên.
- [ ] `ap-may-thu.md` đủ năm mục: lệnh áp (188, ghi nhãn cũ chạy thử, rồi `--ghi`), số chạy thử lấy từ E9, sao lưu trước (`pg_dump` các bảng nhãn), cách lùi, lệnh kiểm sau (`saved_by` theo thẻ:
  564, 134, còn lại). Ghi rõ: áp ngay sau khi gộp, vì nhãn lưu trong khoảng giữa ra «không rõ».
- [ ] `ho-so-ap.sh` theo khuôn `_acceptance/luot-ngan-hien-xong-ngay/rang/ho-so-ap.mjs`: cụm dùng một lần, lùi 188 trước, nạp các bảng nhãn từ bản DB máy thu ở M5 (chỉ đọc nguồn), rồi chạy
  nguyên văn từng lệnh; một `docker` thay đổi tên container. Dùng tệp rút gọn thật như E9. Bỏ một mục thì thoát 1 và gọi tên mục.
- [ ] `CONTEXT.md`: Nấc tự chủ `autonomy_level`; Lớp chờ `eval_label_batches`, `eval_label_pending`.
- [ ] `evals.yaml`: `paths` thêm `pipeline/lib/xuat-xu-nhan.mjs` (E6, E7), `app/src/lib/api-surface.ts` (E3), `pipeline/lib/bang-cam-cloud.mjs` (E10), `app/src/lib/labels-queries.ts` (E2). E2 sửa «22
  tệp» thành «23 tệp», cùng bảng §3 của thiết kế và mục Coverage của hợp đồng, theo lời duyệt ở Cổng 1.5.
- [ ] Chạy ở M5 `do.sh AC-9`, `ho-so-ap.sh`, rồi suite app, pipeline, agent. Commit.

## Phép đo đã ký bị chạm

| Phép đo cũ | Chạm vì | Xử lý |
|---|---|---|
| PL35 AC-8, `tap-nhan-hai-khu.itest.mjs:275` | mỗi dòng đóng băng thêm hai khoá | **đổi một dòng**; Mạnh xem ở Cổng 1.5 và Cổng Bằng chứng |
| VT AC-8, `viewer-the-duyet.test.tsx:547,632` | thêm một route Ops | **thêm một dòng kiểm kê, 40 thành 41**, như mọi route mới trước đây |
| AC1 AC-6, `sync-cloud.test.mjs:535-537`; PL7 AC-1, `man-gan-nhan-mu/probes/migration.mjs:65` | chặn thêm bốn bảng | không đổi, nhờ danh sách ở mô-đun riêng |
| Sáu tệp `labels*` tự dựng bảng không có 188 | cùng hàm lưu | không đổi, `ghiNhan` chịu được bảng cũ |
| `labels-lat-hai-khu-truc`, `do-hang-ngay-labels`, `che-ten-trong-chu-bai`, `khu-trung-anh` | cùng hàm lưu, cùng biểu mẫu | chạy lại ở Task 4 |
| `do-hang-ngay.test.mjs`, `eval-classify-can-cu.test.mjs` | cùng hàm đo | số chung không đổi; chạy lại trong suite |
| PL35 E10, phép ranh giới diff | đòi diff không chạm `app/`, `db/migrations/` | chỉ đúng cho PR của chính PL35; không chạy lại ở hàng này |
