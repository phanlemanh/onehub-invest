# BT11 quyền dùng của nguồn một chỗ — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quyền dùng của 17 nguồn khai ở một sổ; cổng, API, lượt dựng ảnh và trang Thu thập đọc từ sổ; quản trị viên xem được sổ ở trang Nguồn dữ liệu.

**Architecture:** Khối `source_rights` của `pipeline/mappings.yaml` thay danh sách cấm hai nguồn. Bộ sinh sẵn có phát hằng `SOURCE_RIGHTS` sang bốn đích;
bên đọc đổi từ «không thuộc danh sách cấm» sang «thuộc danh sách được phép». Cạnh sổ có bảng đường đọc: ô công khai nào chưa lọc được lúc chạy thì tắt trong sổ là CI đỏ.

**Tech Stack:** Node `.mjs`, Next.js 16, Hono, `node:test` + tsx, PostGIS của riêng lượt trên M5.

**Spec:** `docs/superpowers/specs/2026-12-25-quyen-dung-cua-nguon-mot-cho-design.md` · hợp đồng `_acceptance/quyen-dung-cua-nguon-mot-cho/contract.md` (Mạnh duyệt 25/12, nhận cả bốn khuyến nghị)

## Global Constraints

- Không migration, không DDL, không ghi DB nào. Không đổi hành vi hôm nay (AC-6). Đường cloud và view danh bạ thuộc BT11b, không sửa.
- Hồ sơ, mã, log chỉ dùng mã `S0x`; không tên nguồn thật, SĐT, chữ bài.
- Năm loại dữ liệu: `listings`, `media`, `project_info`, `developer_price`, `aggregate_index`. Bốn giá trị: `portal`, `api`, `calibration`, `internal`; ô trống là chưa khai và bị chặn.
- API giữ mã lỗi `HIDDEN_SOURCES_NOT_CONFIGURED` (503), trả trước khi chạm DB.
- Nhãn: «Cổng và API» · «Chỉ cổng» · «Chỉ API» · «Chỉ hiệu chuẩn» · «Chỉ nội bộ» · «Chưa khai»; ô nguồn không có loại dữ liệu ấy hiện «—».
- Ca chạm DB chỉ chạy trên M5, trong DB của riêng lượt. Trên Mac mini chỉ ca thuần, `tsc`, `eslint`.
- Không sửa `scripts/canh-bao-day.test.mjs`, `doc-nguon.mjs`, `dieu-kien.mjs`. Không sửa mã đo của hồ sơ đã ký.
- Mỗi task một commit xanh; `SOURCE_HIDDEN` sống song song tới Task 7 rồi mới gỡ.

## Review Focus

- **Câu lọc đổi hình thì Postgres đoán số dòng khác**, kế hoạch chạy có thể đổi và trang danh sách chậm đi dù tập tin giống hệt → đo giờ trước và sau. (Task 8)
- **Tắt hết quyền tin ở một mặt** (danh sách được phép rỗng): SQL phải hợp lệ và trả 0 tin; thiếu `::text[]` thì câu lỗi kiểu. (Task 2, Task 3)
- **`--nguon S05` gõ tay ở lệnh dựng ảnh** đi vòng sổ → lệnh phải từ chối và nêu mã. (Task 4)
- **Hai PR cùng lấy một số mục của ROADMAP §3**: căn cứ `roadmap:84` trỏ nhầm mục → bộ kiểm đòi đúng một mục mang số ấy và mục đó nhắc `source_rights`. (Task 1)
- **Nguồn mới có trong danh mục mà chưa khai** phải hiện «Chưa khai» ở Ops, không biến mất khỏi bảng. (Task 6)

## Trước Task 1

- [ ] DA83 trả ra phân khu thay cụm đã vào `main`: `git merge origin/main`; chạy lại `git grep -nwE "SOURCE_HIDDEN|OFFER_HIDDEN_SOURCES|nguon_khong_hien_thi"`, chỗ mới thì thêm vào Task tương ứng
- [ ] Đọc lại số mục cuối của ROADMAP §3: PR 875 đã lấy 83, hàng này lấy 84; số khác thì đổi mọi `roadmap:84`
- [ ] Ghi sha `main` vừa lấy vào `rang/goc.txt`. Đây là «mã trước vòng» của E4, E6, E9, E13, thay cho `a37af9331` trong `evals.yaml`: giữ mốc cũ thì phép so trước và sau lẫn thay đổi của DA83. Sửa phần chú thích đầu `evals.yaml`, ghi một dòng sổ
- [ ] Xin lượt `duong-nen`, chạy đường nền

### Task 1: sổ quyền, bộ kiểm, bộ sinh

**Files:** Create `pipeline/lib/quyen-nguon.mjs`, `pipeline/lib/vocab-error.mjs`, `pipeline/lib/quyen-nguon.test.mjs`, `_acceptance/quyen-dung-cua-nguon-mot-cho/rang/{chay.sh,ban-sao.mjs,cay.mjs}` ·
Modify `pipeline/mappings.yaml`, `pipeline/lib/vocab-core.mjs`, `pipeline/vocab.mjs`, `pipeline/scripts/vocab.test.mjs`, bốn tệp `vocab.generated`, `docs/ROADMAP.md`, `AGENTS.md`

**Phục vụ:** E1, E10 · `independent: false` (mọi task sau dùng)

**Interfaces — Produces:**
- `quyen-nguon.mjs`: `LOAI`, `GIA_TRI`, `docQuyen(doc): Quyen[]`, `kiemQuyen(quyen): void` (ném `VocabError` nêu mã nguồn), `kiemCanCu(root, quyen): string[]`,
  `capCongKhai(quyen): {code, loai, mat}[]`, `DUONG_DOC: {code, loai, mat, nhom: "loc"|"chua-loc"|"chua-co", duong}[]`, `kiemDuongDoc(quyen, bang = DUONG_DOC): string[]`
- Tệp sinh ở bốn đích, trên **một dòng**: `SOURCE_RIGHTS`, mảng `{code, listings, media, project_info, developer_price, aggregate_index}`. Ở app, agent, pipeline thêm
  `sourcesAllowed(kind, surface): string[]`. Riêng app thêm `SOURCE_RIGHTS_BASIS: Record<code, string[]>`
- `ban-sao.mjs`: `taoBanSao({ suaSo }): { goc, doi: string[] }` — chép kho sang thư mục tạm, sửa đúng tệp sổ, chạy `--write`, trả danh sách tệp đổi. `cay.mjs`: cấy tin, ảnh, dự án cho E2 tới E5

Khuôn một mục của sổ; căn cứ khai theo từng giá trị của từng ô, ba dạng `luat:<n>` · `roadmap:<n>` · `ho-so:<slug>`:

```yaml
source_rights:
  - code: S01
    listings: [portal, api]
    media: [portal]
    basis:
      listings: { portal: "luat:5", api: "ho-so:data-api-tin-hien-thi" }
      media: { portal: "roadmap:84" }
```

Căn cứ của 33 cặp công khai:

| Nguồn | Căn cứ |
|---|---|
| S01 | tin: `luat:5` ở cổng, `ho-so:data-api-tin-hien-thi` ở API · ảnh ở cổng: `roadmap:84` |
| S03 | tin, ảnh: `luat:6` · thông tin dự án: `ho-so:gan-tin-len-cloud` ở cổng, `ho-so:danh-ba-len-cloud` ở API |
| S04, S05, S16 | `roadmap:84` |
| S06 | tin, ảnh: `luat:6` · thông tin dự án: `ho-so:trang-du-an-invest` ở cổng, `ho-so:data-api-du-an-cho-inventory` ở API |
| S07, S08, S11 | `luat:5` |
| S09 | thông tin dự án: `luat:5` · giá: `ho-so:trang-du-an-invest` ở cổng, `ho-so:data-api-du-an-cho-inventory` ở API |

- [ ] Viết ROADMAP §3 mục 84 «Quyền dùng của nguồn ở một sổ» với lời Mạnh ở Cổng Phạm vi (bốn câu, nhận khuyến nghị, 25/12)
- [ ] Thêm vào cuối luật 5 của `AGENTS.md` đúng đoạn dưới (Mạnh duyệt chữ này ở Cổng 1.5, 25/12), sau khi giám sát mở vùng cho tệp; không sửa, không xoá chữ luật cũ:

```markdown
   **Quyền dùng của từng nguồn khai ở một sổ** (Mạnh chốt 2026-12-25, ROADMAP §3 mục 84): khối `source_rights` trong
   `pipeline/mappings.yaml`, theo từng loại dữ liệu, mỗi quyền công khai kèm căn cứ. Mã đọc quyền từ sổ, không ghi cứng mã
   nguồn. Đổi quyền là sửa sổ và cần lời riêng của Mạnh. Đường lên cloud và view danh bạ chưa đọc sổ, chờ hàng BT11b.
```

- [ ] Viết ca «BT11-AC-1»: bảng kỳ vọng 85 ô chép tay từ thiết kế §2, số assert bằng 85. Chín ca đỏ, mỗi ca khớp thông điệp có mã nguồn: thiếu căn cứ, căn cứ trỏ hồ sơ không có, mã thường, mã trùng,
  loại lạ, giá trị lạ, `internal` cùng `api`, `calibration` cùng `portal`, thiếu một nguồn trong S01–S17. Mỗi ca: `--write` thoát 1 và băm mọi đích không đổi
- [ ] Viết ca «BT11-AC-9»: 33 cặp = 9 + 20 + 4; tắt từng cặp; bỏ một dòng bảng; thêm một ô công khai chưa có dòng. Đọc bốn mã nguồn từ câu `CREATE OR REPLACE VIEW registry_buildings` **mới nhất** trong `db/migrations/`
  và từ `THU_TU_TEN`; mã nào thiếu quyền thông tin dự án thì đỏ; thêm S10 vào bản sao view → đỏ nêu S10
- [ ] Viết ca số mục trùng: hai dòng `84.` trong ROADMAP §3, hoặc mục 84 không nhắc `source_rights` → `kiemCanCu` trả lỗi nêu `roadmap:84`
- [ ] Chạy `cd pipeline && node --test lib/quyen-nguon.test.mjs scripts/vocab.test.mjs`: đỏ vì thiếu tệp
- [ ] Viết `quyen-nguon.mjs`; tách `VocabError` sang `vocab-error.mjs`, `vocab-core.mjs` xuất lại. `vocab.mjs`: `--write` và `--check` gọi `kiemCanCu`; chỉ `--check` gọi `kiemDuongDoc`. `khoTam` của test chép thêm `AGENTS.md`, `docs/ROADMAP.md` và năm hợp đồng được trỏ
- [ ] Chạy `node pipeline/vocab.mjs --write && node pipeline/vocab.mjs --check`: `5/5 đích khớp sổ`; hai tệp test xanh; commit

### Task 2: tin rao trên cổng Invest

**Files:** Modify `app/src/lib/offers-filters.ts` (bỏ `OFFER_HIDDEN_SOURCES`), `app/src/lib/offers-public.ts` (`VISIBLE`), `pipeline/scripts/do-s03-len-cong.mjs`, `scripts/thuoc-dang-den-invest.mjs`,
`scripts/thuoc-dang-den-invest-visible.mjs`, `scripts/thuoc-dang-den-invest.db.test.mjs`, `pipeline/sql/460_thuoc-do-tre.sql`, `app/tests/trang-du-an-invest.test.tsx:391` · Create `rang/cong.test.tsx`, `rang/chua-khai.mjs`

**Phục vụ:** E2, E4 (nửa cổng) · `independent: true` sau Task 1

**Interfaces:** Consumes `sourcesAllowed`. Produces `OFFER_PORTAL_SOURCES = sourcesAllowed("listings", "portal")` ở `offers-public.ts`: tệp chỉ chạy trên máy chủ, nên sổ quyền không vào gói mã trình duyệt của cổng.
Vế mới của `VISIBLE`: `o.source = ANY(ARRAY[…]::text[])`.

- [ ] Viết ma trận 3 nguồn × 5 mặt của E2 và ca S99 của E4; thêm ca danh sách được phép rỗng → 0 tin, không lỗi SQL; chạy trên M5: đỏ
- [ ] Đổi `VISIBLE`; bốn thước đọc `SOURCE_RIGHTS` của đúng cây được trỏ (`goc`), tham số `$11` thành danh sách được phép, câu 460 thành `= ANY($11::text[])`
- [ ] `tsc`, `eslint` app; trên M5: `rang/chay.sh cong`, `scripts/thuoc-dang-den-invest*.test.mjs`, `thuoc-vong-phut.db.test.mjs`, `trang-du-an-invest.test.tsx` xanh; commit

### Task 3: tin và ảnh ở API

**Files:** Modify `data-api/src/lib/nguon-an.ts`, `data-api/src/app.ts`, `data-api/src/routes/listings.ts`, `data-api/README.md`, `data-api/CLAUDE.md`, và tám test:
`nguon-an-dong`, `tin-hien-thi`, `markets-khong-s02`, `bang-duong-lop`, `dat-nhom-land`, `khoa-thu`, `ten-duong-route`, `pb31-con` · Create `rang/api.test.ts`

**Phục vụ:** E3, E4 (nửa API), E5 (nửa API) · `independent: true` sau Task 1

**Interfaces:** `kiemQuyenNguon(so: unknown): { listings: string[]; media: string[] } | null` thay `kiemNguonAn`, trả quyền ở mặt API; `null` khi không phải mảng, rỗng, mã sai khuôn, mã trùng, thiếu một trong năm loại, giá trị lạ.
`taoApp(so)`, `taoListingsRoute(so)` giữ hình, không có giá trị mặc định.

- [ ] Viết ma trận 4 nguồn × 4 mặt của E3, ô không áp dụng khai lý do, tối đa 5 ô; bảng trạng thái sổ hỏng; ca `media` S06 tắt → `media: null`; ca không nguồn nào được phép → 200, 0 tin. Chạy trên M5: đỏ
- [ ] Một hàm dựng điều kiện dùng cho cả hai nhánh: `o.source` ở bán và thuê, hằng `'S01'` ở thuê ngắn hạn. `capAnh` bỏ cặp có nguồn không được quyền ảnh
- [ ] `markets-khong-s02`: vùng miễn đổi sang đúng dòng `SOURCE_RIGHTS`; ba đối chứng của ca ấy vẫn đỏ đúng tệp
- [ ] `npm run typecheck`; trên M5 cả bộ test data-api xanh; commit

### Task 4: lượt dựng ảnh và lệnh đếm dải diện tích

**Files:** Modify `pipeline/anh-cong-khai.mjs:57,191`, `pipeline/lib/dien-tich-suy-ra.mjs:326`, `pipeline/scripts/dien-tich-suy-ra-db.test.mjs`, `pipeline/lib/anh-cong-khai.test.mjs` · Create `rang/anh.mjs`

**Phục vụ:** E5 · `independent: true` sau Task 1

**Interfaces:** Lượt dựng lấy `sourcesAllowed("media", "api")`: thùng ảnh công khai hôm nay chỉ có API đọc, và ảnh S01 ở cổng không đi qua thùng này. `o.nguon` hay `--nguon` có mã ngoài danh sách → ném `anh-cong-khai: nguồn S05 không có quyền ảnh`.

- [ ] Viết ca E5 hai chiều S03 và S06, ca `--nguon S05` bị từ chối; chạy trên M5: đỏ
- [ ] Đổi hai chỗ; câu đếm dùng `o.source = ANY(ARRAY[…]::text[])` từ `sourcesAllowed("listings", "portal")`; test câu đếm so với `VISIBLE` mới
- [ ] Trên M5: `rang/chay.sh anh`, `dien-tich-suy-ra-db`, `anh-cong-khai*.test` xanh; commit

### Task 5: trang Thu thập

**Files:** Create `app/src/lib/source-rights.ts` · Modify `app/src/components/ops/collections/{collections-tiles,collections-view,feeds-grid}.tsx` · Test `app/tests/quyen-nguon.test.tsx`

**Phục vụ:** E13 · `independent: true` sau Task 1 (Task 6 dùng tệp nó tạo)

**Interfaces — Produces:** `isCalibrationOnly(code: string): boolean` (tin rao của nguồn đúng bằng `["calibration"]`), `calibrationOnlyCodes(): string[]`.

- [ ] Viết ca E13: chữ hiện trước và sau giống hệt ở hai cảnh; 777 vắng, 555 có; bản sao đổi S06 sang hiệu chuẩn → 555 biến mất; chạy: đỏ
- [ ] Thay bốn chỗ ghi S02; câu «không tính S02» dựng từ `calibrationOnlyCodes()`
- [ ] Ca mới và `collections-khong-so-s02.test.tsx` xanh; `node scripts/check-portal-compliance.mjs` xanh; commit

### Task 6: bảng «Quyền dùng của nguồn»

**Files:** Create `app/src/components/ops/sources/rights-table.tsx` · Modify `app/src/lib/source-rights.ts`, `app/src/components/ops/sources/sources-content.tsx`, `app/src/components/insight/insight-grid.tsx`, `CONTEXT.md` · Test `app/tests/quyen-nguon.test.tsx`, `rang/man.sh`

**Phục vụ:** E7, E8, E12 · `independent: false` (cần Task 5)

**Interfaces:** `rightsRows(codes: string[], roles: SourceRoles): RightsRow[]` — hợp của mã trong sổ và mã danh mục; `rightLabel(values: string[]): string`; `basisLabel(ref: string): string` («Luật 5», «ROADMAP mục 84», «Hồ sơ …»).
`InsightGrid` chưa ghim được cột: thêm prop tuỳ chọn `pinnedLeft?: string[]`, vắng thì bảng khác không đổi.

- [ ] Nạp skill `reui`, `onehub-ui` trước khi viết giao diện
- [ ] Viết ca E7 ở hai cảnh: 17 hàng, 85 ô; S99 hiện «Chưa khai» đủ năm ô; tên giả không lọt vào bảng quyền; người không phải quản trị viên không thấy trang; chạy: đỏ
- [ ] Viết bảng và đặt ngay dưới tiêu đề trang, cả nhánh máy chủ lẫn nhánh máy thu. Vai trò lấy từ danh mục, trên máy chủ từ `getSourceRoles()`; lỗi đọc thì «—»
- [ ] Thêm thuật ngữ và sáu nhãn vào `CONTEXT.md` cùng commit; `tsc`, `eslint`; `rang/man.sh` chụp sáu ảnh E8; `config:executors.design.floor` thoát 0; commit

### Task 7: gỡ danh sách cũ, bộ quét chỗ ghi cứng

**Files:** Create `scripts/quet-quyen-nguon.mjs`, `scripts/quet-quyen-nguon.mien.json`, `scripts/quet-quyen-nguon.test.mjs` · Modify `pipeline/mappings.yaml` (xoá `nguon_khong_hien_thi`), `pipeline/lib/vocab-core.mjs`, bốn tệp sinh

**Phục vụ:** E9 · `independent: false` (cần Task 2 tới 5)

**Interfaces:** `quet(root): Cho[]`, `Cho = { path, line, dong, dang }`. Miễn: `{ path, dong, so_lan, loai: "bt11b"|"khac", ly_do }`, khớp theo chữ của dòng nên đổi số dòng không làm đỏ.

Phạm vi quét: `app/src`, `data-api/src`, `agent/src`, `pipeline/*.mjs`, `pipeline/lib`, `pipeline/sql`, `db/migrations`; bỏ test, tệp sinh và câu lùi. Hai mức:

| Nơi | Bắt gì |
|---|---|
| Lối ra: app, API, `sync-cloud`, `push-ops*`, dựng ảnh, `s16-soat` | mọi phép so hay danh sách có mã nguồn |
| Phần còn lại | phép loại trừ (`!==`, `<>`, `NOT IN`, `ALL`) và danh sách từ hai mã; bỏ qua phép chọn đúng một nguồn |

Đo ngày 25/12: 148 dòng ở 70 tệp phải phân loại. Trong 58 lần gộp của 14 ngày qua, 10 lần thêm dòng loại này và sẽ phải khai thêm; bắt mọi dòng ở mọi nơi thì là 17 lần.

- [ ] Báo đỏ nói đúng chỗ khai và cách khai, có ca khớp chữ. Mỗi chỗ in: `<tệp>:<dòng>` và dòng mã; «là quyền hiển thị thì đọc từ sổ bằng `sourcesAllowed(loại, mặt)`, sổ ở `pipeline/mappings.yaml` khối `source_rights`»;
  «vì lý do khác thì thêm mục này vào `scripts/quet-quyen-nguon.mien.json`» kèm sẵn mục JSON dán được, chỉ để trống `ly_do`; cuối cùng là lệnh chạy lại `node --test scripts/quet-quyen-nguon.test.mjs`
- [ ] CI chặn gộp ở mọi nơi bộ quét thấy chỗ ghi cứng (Mạnh chọn ở Cổng 1.5, 25/12); AC-8 và E9 giữ nguyên
- [ ] Viết ca: bốn dạng cấy ở app và ở một tệp nạp đều đỏ, nêu `tệp:dòng`; miễn thiếu lý do → đỏ; miễn không còn khớp → đỏ; quét cây `goc.txt` nêu đủ Q1–Q8
- [ ] Viết bộ quét; phân loại từng dòng bằng tay; danh sách `bt11b` đúng bằng view 164, 173, 181, `sync-cloud`, `s16-soat`. Dòng nào hoá ra là quyền mà thiết kế §4 không kê thì dừng, báo giám sát
- [ ] Gỡ `SOURCE_HIDDEN` khỏi bộ sinh và sổ; `git grep -w SOURCE_HIDDEN` ngoài `_acceptance/` và `docs/` ra 0 dòng
- [ ] `node --test scripts/quet-quyen-nguon.test.mjs` xanh; tệp nằm trong mẫu `scripts/*.test.mjs` của CI; commit

### Task 8: so trước và sau trên dữ liệu thật

**Files:** Create `rang/that.mjs`

**Phục vụ:** E6 · `independent: false` (cần Task 2 tới 4)

- [ ] Viết `that.mjs` theo E6: một ảnh chụp giao dịch, hai cây mã, sáu tập, đếm nguồn góp vào phần danh bạ ra ngoài; hai chiều đỏ
- [ ] Thêm phép đo giờ: trang đầu Bán, Cho thuê và `/v1/listings`, mỗi câu 5 lần ở hai mã, in trung vị. Sau chậm hơn trước quá 20% thì dừng và tìm nguyên nhân trước khi vào bước chấm
- [ ] Chạy trên bản chép DB ở M5: lệch 0; commit

### Task 9: tài liệu, soát tên

**Files:** Modify `docs/ROADMAP.md` (§2.3 dòng S08; các dòng về S08, S10, S16 thêm con trỏ), `pipeline/mappings.yaml` (ghi chú `policy` S08, S10, S16), `pipeline/CLAUDE.md` · Create `rang/soat-ten.mjs`

**Phục vụ:** E11 · `independent: true`

- [ ] §2.3 thuộc làn thu: câu đổi của dòng S08 gửi qua phiên liên lạc báo ZK (gửi 25/12); có trả lời rồi mới sửa trong PR này. Câu mới: «tin: chỉ nội bộ; thông tin dự án và giá chủ đầu tư: công khai (luật 5, mục 38, mục 84)» thay «chỉ nội bộ (luật 5)»
- [ ] Viết ca đỏ: bỏ một con trỏ ở bản sao → đỏ nêu dòng; sửa tài liệu; năm bộ soát tên nguồn thoát 0; commit

### Task 10: chốt trước bước chấm

- [ ] Chạy `pre-merge-check.sh --base origin/main`. Hai hồ sơ đã ký có phép đo đọc chữ `SOURCE_HIDDEN` (`data-api-tin-hien-thi`, `data-api-nguon-an-dong-khi-so-rong`): không sửa; kê vào giới hạn đã biết, báo giám sát nếu lưới đòi ghim lại
- [ ] Đẩy nhánh, mở PR `feat(vocab): BT11 quyền dùng của nguồn một chỗ (quyen-dung-cua-nguon-mot-cho)`; sang bước chấm trên M5

## Triển khai và lùi

Gộp là app và API trên Vercel dựng lại; lượt dựng ảnh và các thước ở máy thu nhận mã mới khi `main` được kéo về. Không có bước áp DB. Lùi: hoàn lại PR.

## Phụ lục: tệp cụ thể trong `pipeline/` và `scripts/`

Vùng khai của hàng là `pipeline/scripts/**` và `scripts/**`; vòng này chỉ chạm các tệp dưới. Cần thêm tệp thì báo giám sát trước.

| Thư mục | Sửa | Mới |
|---|---|---|
| `pipeline/scripts/` | `vocab.test.mjs`, `do-s03-len-cong.mjs`, `dien-tich-suy-ra-db.test.mjs` | không |
| `scripts/` | `thuoc-dang-den-invest.mjs`, `thuoc-dang-den-invest-visible.mjs`, `thuoc-dang-den-invest.db.test.mjs` | `quet-quyen-nguon.mjs`, `quet-quyen-nguon.mien.json`, `quet-quyen-nguon.test.mjs` |
| `pipeline/` | `mappings.yaml`, `vocab.mjs`, `anh-cong-khai.mjs`, `CLAUDE.md`, `sql/460_thuoc-do-tre.sql` | không |
| `pipeline/lib/` | `vocab-core.mjs`, `vocab.generated.mjs`, `dien-tich-suy-ra.mjs`, `anh-cong-khai.test.mjs` | `quyen-nguon.mjs`, `quyen-nguon.test.mjs`, `vocab-error.mjs` |

`thuoc-vong-phut.db.test.mjs` chỉ chạy lại, không sửa. API không đổi khuôn trả ra; `data-api/src/contract/vocab.generated.ts` đổi hằng `SOURCE_HIDDEN` thành `SOURCE_RIGHTS`.
