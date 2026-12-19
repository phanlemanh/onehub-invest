# NG3 danh sách môi giới — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/ops/people` lọc được người theo khu, dự án, hoạt động, liên hệ, «chỉ môi giới», ẩn người 0 tin, có hàng số
«Sẵn sàng gọi» tách hai mức, xếp theo điểm tiềm năng (theo khu khi lọc khu), và sheet xem nhanh một người bằng `PersonBody`.

**Architecture:** Mọi câu đọc và mọi phép tính (đếm năm ô, lọc khu, dự án, tỉ lệ, xếp) nằm trong SQL của
`app/src/lib/ops/people-loc.ts`, đọc `party_activity_stats` của NG1 và tin sống theo chuỗi gộp như
`pipeline/sql/430_party_activity_stats.sql`. Hàng số và bảng là hai vùng server tự đọc, tự bắt lỗi (`layVung` của NG2),
mỗi vùng một `Suspense` có khung chờ. Lọc và người đang mở sheet đi qua URL; sheet là client component nhận `PersonBody`
(server) làm `children`. Bảng NG1 vắng → đường cũ `danhSachNguoi` nguyên văn kèm Alert.

**Tech Stack:** Next.js 16 App Router, React 19, ReUI (frame, data-grid, filters, badge), shadcn (sheet, select, tooltip),
pg, `node --test` + tsx, `react-dom/static` `prerender`, jsdom.

**Spec:** `docs/superpowers/specs/2026-12-05-danh-sach-moi-gioi-design.md`, hợp đồng `_acceptance/danh-sach-moi-gioi/contract.md`
(duyệt 18/12), evals `_acceptance/danh-sach-moi-gioi/evals.yaml`.

## Global Constraints

- Tiền đề: NG2 hồ sơ 360 người đã vào main (`PersonBody`, `layVung`, `VungLoi`, `people-text.ts` bản NG2). Task 0 gộp main
  vào nhánh; chưa có thì dừng ở Task 0, báo giám sát, không dựng sheet tạm.
- Chỉ đọc: `people-loc.ts` không chứa `INSERT|UPDATE|DELETE|TRUNCATE`. Cloud (`VERCEL=1`) hay thiếu `parties` → «Chỉ ở máy
  thu», 0 truy vấn (như nay).
- Tin của người: vai sống (`retracted_at IS NULL`) của mọi khoá trong chuỗi gộp về người cuối, nối
  `o.source = left(r.subject_key,3) AND o.originating_system_key = substr(r.subject_key,5)`, `DISTINCT offer_id`.
  Tin sống = `retired_at IS NULL`. Phường = `areas.region_type = 'submarket'`; thị trường = `region_type = 'market'`; tin mà
  `area_id` là thị trường hay NULL là tin không phường. Dự án = `offer_project.status = 'mot_du_an'`.
- Định nghĩa đọc NG1, không tính lại: môi giới = `n_offers_active + n_offers_unknown >= NGUONG_MOI_GIOI` (5, của
  `people.ts`); đang hoạt động = `n_offers_new_30d >= 1`; liên hệ `xac_minh`/`suy_ra`/`khong`; người 0 tin = tin sống + tin
  nghỉ = 0; người chưa có dòng NG1 không bị ẩn, không vào ô nào, đứng cuối.
- Công thức «Điểm theo khu» viết đúng một chỗ: hằng chuỗi SQL `XEP_DIEM_THEO_KHU` trong `people-loc.ts`; tỉ lệ = tin sống
  trong phạm vi lọc / tin sống của người, cả hai đếm trên cùng tập tin trong một câu; lọc khu cùng dự án dùng một tỉ lệ trên tin
  thoả cả hai.
- Component không cộng, chia, xếp lại: hiện đúng số và thứ tự nhận từ máy chủ.
- URL: `?source= ?q= ?area=<id phường|id thị trường|unknown> ?project=<id nút> ?activity=active ?contact=verified|inferred|none
  ?brokers=1 ?empty=show ?page= ?person=<partyKey>`; giá trị lạ (kể cả khu, dự án không có trong DB) bỏ lọc ấy; đổi lọc về
  trang 1; trang ngoài khoảng về 1.
- Vai Người xem (`!xemNoiDungTin`): không lọc liên hệ (bỏ `?contact=`), không cột điểm, không nhãn mức liên hệ ở hàng, xếp theo tin
  sống giảm dần rồi `party_key`, bỏ `?q=` kèm dòng `BO_TIM`, hàng số đếm trên toàn danh bạ không theo lọc. Tên, số, tài khoản qua
  `hienBiDanh` / `AN_VOI_VIEWER`.
- UI: luật ReUI (`AGENTS.md`) và skill `onehub-ui`; component đã cài trước; token ngữ nghĩa; `gap-*`; không chỉnh cỡ Frame,
  Button; mỗi vùng có trống, khung chờ, lỗi kèm Thử lại; 390 px không cuộn ngang trang, bảng cuộn trong khung; sheet trọn chiều
  ngang dưới 640 px. `cd app && npm run lint` sạch, không `eslint-disable` trần.
- Không đổi hành vi đường «chưa có số tổng hợp»: `danhSachNguoi`, `PeopleTable`, `PeopleFilter` giữ nguyên chữ ký và đầu ra
  (bộ `danh_ba_ops` chạy nguyên văn, E13).
- Test chạm DB không chạy trên Mac mini khi không giữ khoá s4: per-task trên Mac mini chỉ `npx tsc --noEmit` và lint; bộ
  `ds_moi_gioi`, `danh_ba_ops`, `dsm_that` chạy trên M5 qua giám sát.
- Không đưa tên nguồn thật, tên, SĐT vào commit, báo cáo, ảnh chứng; script E9 chỉ in con số.

## Review Focus

1. Người S06 mang số ở khoá đã gộp vào mình và rao ở phường lọc qua khoá đã gộp: phải có trong lọc phường (ca E3 thêm người
   có tin ở phường lọc chỉ qua khoá `merged`).
2. Lọc `?area=<thị trường>` khi tin chỉ mang mã thị trường: không vào lọc thị trường, vào «chưa biết khu» (E3 người D).
3. `?area=` mang id không có trong `areas` hay `?project=abc`: bỏ lọc, không 500, không danh sách rỗng (E2 thêm hai ca).
4. Bấm `j` ở người cuối trang, `k` ở người đầu: sheet đứng yên, không lỗi (E6 thêm hai ca biên).
5. Lọc liên hệ bật khi đọc năm ô: năm ô không đổi (E1 đã có); vai Người xem gửi `?contact=none`: tập như không gửi (E7 thêm).

---

## Tệp

| Tệp | Việc |
|---|---|
| `app/src/lib/ops/people-loc.ts` | Tạo: kiểu lọc, kiểm khu/dự án có thật, câu năm ô, câu danh sách, câu mục lọc khu và dự án, `XEP_DIEM_THEO_KHU`, `coNg1` |
| `app/src/lib/ops/people-loc-url.ts` | Tạo: `parseLocMoiGioi`, `hrefLoc` thuần, không import pg (client dùng được) |
| `app/src/components/ops/people/people-stats.tsx` | Tạo: `PeopleStats` hiện năm số nhận được bằng `StatTiles` |
| `app/src/components/ops/people/people-filters.tsx` | Tạo: bộ lọc chip `reui/filters` + ô tìm, đẩy URL |
| `app/src/components/ops/people/people-moi-gioi-table.tsx` | Tạo: bảng chín cột cho đường NG1 (bảng cũ giữ cho đường cũ) |
| `app/src/components/ops/people/people-sheet.tsx` | Tạo: sheet client theo khuôn `DealSheet`, thân là `children` |
| `app/src/components/ops/people/people-content.tsx`, `people-view.tsx`, `people-skeleton.tsx` | Sửa: chọn đường NG1/cũ, hai vùng, Alert |
| `app/src/app/ops/people/page.tsx` | Sửa: đọc tham số mới, dựng sheet khi có `?person=` |
| `app/tests/danh-sach-moi-gioi.test.tsx` | Tạo: ca DSM-AC-1…8 |
| `app/tests/danh-sach-moi-gioi-that.ts` | Tạo: E9, E14 trên bản chép DB máy thu |
| `CONTEXT.md`, `.claude/skills/onehub-ui/catalog.md` | Thêm sáu nhãn; dòng `PeopleSheet`; chạy `gen-registry.mjs` |

## Khung test chung (`app/tests/danh-sach-moi-gioi.test.tsx`)

Theo khuôn `danh-ba-nguoi-tren-ops.test.tsx` và `ho-so-360-nguoi.test.tsx`: lược đồ tạm `dsm_<pid>` qua `schemaUrl`, đặt
`DATABASE_URL` trước mọi import động; nạp thật 055, 079, 151; `ref_lookup` các nhóm nhãn cần; `sale_offer_records`
(`LIKE public.… INCLUDING ALL`), `areas` (hai thị trường, bốn phường), `offer_project`, `asset_nodes` tối thiểu. Dòng NG1 dựng bằng
`buocTongHopNguoi` của `pipeline/lib/tong-hop-nguoi.mjs` với `asOf` cố định; ca duy nhất ghi tay là hai người cùng điểm của
E5, khai trong ca. Page thật đi qua bản chép thay `getSessionUser` (khuôn `STUB`, `quaPage`); HTML dựng bằng `prerender`.
Chiều đỏ: bản chép đột biến (`banDot`, `banChep`) của `people-loc.ts` hay tệp component, thông điệp ghim `DSM-AC-n …`.
Ca jsdom (sheet, bảng, hàng số) bọc `AppRouterContext.Provider` với router giả ghi `push`, như `khach-api-ops.test.tsx`.

---

### Task 0: Lấy NG2 về nhánh

**Files:** không tệp mới.

- [ ] **Step 1:** Xác nhận NG2 đã gộp: `git -C <worktree> log origin/main --oneline -- app/src/components/ops/people/person-body.tsx` có dòng. Chưa có → dừng, nhắn giám sát một dòng.
- [ ] **Step 2:** `git fetch origin main && git merge origin/main` (luật kho: lấy main bằng merge). Xung đột `PRODUCT-MAP.md`, `LO-TRINH.html` → lấy bản main rồi sinh lại.
- [ ] **Step 3:** `cd app && npx tsc --noEmit` sạch. Không commit thêm gì ngoài commit gộp.

### Task 1: Bộ đọc `people-loc.ts` (AC-1…AC-5 phần SQL)

**Files:** Create `app/src/lib/ops/people-loc.ts`, `app/src/lib/ops/people-loc-url.ts`; Test khung + ca bộ đọc trong `app/tests/danh-sach-moi-gioi.test.tsx`.

**Interfaces — Produces** (hàm đọc nhận `q: Q = pool` cuối cùng như `people.ts`):
- `people-loc-url.ts`: `type LienHeLoc = "verified" | "inferred" | "none"`; `type LocMoiGioi = { source: string | null; q: string; page: number; area: string | null; project: string | null; activity: boolean; contact: LienHeLoc | null; brokers: boolean; empty: boolean; person: string | null }`; `parseLocMoiGioi(sp: Record<string, string | undefined>): LocMoiGioi` (chỉ kiểm khuôn: area `^[a-z0-9-]{2,80}$` hay `unknown`, project `^\d{1,18}$`, person khuôn `pty_…`); `hrefLoc(loc: LocMoiGioi, doi?: Partial<LocMoiGioi>): string` (đổi lọc khác `page` thì về trang 1; bỏ khoá mặc định).
- `people-loc.ts`: `coNg1(q?): Promise<boolean>` (`to_regclass('party_activity_stats')`); `chuanHoaLoc(loc, xem: boolean, q?): Promise<LocMoiGioi>` — area, project không có trong DB → null; `!xem` → `contact = null`, `q = ""`.
- `type HangSo = { moiGioi: number; dangHoatDong: number; xacMinh: number; suyRa: number; chuaCoSo: number }`; `hangSo(loc, q?): Promise<HangSo>` — đếm trên môi giới của tập lọc, bỏ `contact` và `empty` khỏi điều kiện. Người gọi truyền loc rỗng cho vai Người xem.
- `type MoiGioiHang = { partyKey; source; ten: string | null; taiKhoan: string | null; sdt: string | null; sdtKind: string; mucLienHe: "xac_minh" | "suy_ra" | "khong" | null; khuChinh: string | null; duAnChinh: string | null; tinSong: number | null; tinMoi30: number | null; lanCuoi: string | null; diem: number | null; diemEvidence: Record<string, unknown> | null; diemTheoKhu: number | null; coNg1: boolean }`; `danhSachMoiGioi(loc, xem: boolean, q?): Promise<{ rows: MoiGioiHang[]; total: number; page: number; pages: number; theoKhu: boolean }>` — 100 mỗi trang; thứ tự: `xem` và lọc khu/dự án (không phải `unknown`) → `XEP_DIEM_THEO_KHU` giảm; `xem` không lọc khu → `potential_score` giảm; `!xem` → tin sống giảm; luôn rồi `coNg1` trước, `party_key` tăng.
- `type MucKhu = { thiTruong: { id; ten; soNguoi; phuong: { id; ten; soNguoi }[] }[]; chuaBietKhu: number }`; `mucLocKhu(q?): Promise<MucKhu>`; `mucLocDuAn(q?): Promise<{ id: string; ten: string; soNguoi: number }[]>` — đếm người cuối có tin sống; chỉ mục có người.
- `XEP_DIEM_THEO_KHU: string` (biểu thức SQL, xuất ra cho test đếm); `SQL_LOC` (câu danh sách) và `SQL_HANG_SO` xuất ra cho E14.

- [ ] **Step 1:** Ca thuần cho `people-loc-url.ts`: `parseLocMoiGioi({ contact: "xyz", brokers: "abc", area: "A B" })` cho `contact null`, `brokers false`, `area null`; `hrefLoc` đổi `area` thì bỏ `page`; không lọc → `/ops/people`.
- [ ] **Step 2:** Khung lược đồ tạm + fixture E1 (mười một người theo `expected` của E1) + ca bộ đọc DSM-AC-1 phần SQL (năm ô ghim 7 · 5 · 2 · 4 · 1, lọc phường, lọc liên hệ không đổi năm ô, ba chiều đỏ SQL của E1).
- [ ] **Step 3:** Ca bộ đọc DSM-AC-2 (lọc liên hệ, chỉ môi giới, ẩn người 0 tin, tham số lạ, area/project không có trong DB), DSM-AC-3 (người A–D và người rao qua khoá đã gộp; mục lọc ghi số người bằng câu đếm trong ca; hai chiều đỏ), DSM-AC-4 (dự án, hoạt động, chiều đỏ), DSM-AC-5 phần SQL (thứ tự năm phạm vi, hai người cùng điểm, người chưa có dòng NG1 cuối, đếm `XEP_DIEM_THEO_KHU` trong tệp bằng 1, hai chiều đỏ SQL).
- [ ] **Step 4:** Viết hai tệp cho tới khi ca xanh trên M5 (giám sát xếp). Câu tin theo khuôn CTE `chuoi`, `tin_cua` của 430; lọc khu viết `EXISTS` trên tin sống của người cuối.
- [ ] **Step 5:** `cd app && npx tsc --noEmit` sạch. Commit `feat(ops): NG3 bộ đọc danh sách môi giới (danh-sach-moi-gioi)`.

### Task 2: Trang, hàng số, bộ lọc, bảng (AC-1, AC-2, AC-5, AC-6 phần bảng, AC-7)

**Files:** Create `people-stats.tsx`, `people-filters.tsx`, `people-moi-gioi-table.tsx`; Modify `people-content.tsx`, `people-view.tsx`, `people-skeleton.tsx`, `page.tsx`.

**Interfaces:**
- Consumes: Task 1; `layVung`, `VungLoi` của NG2.
- `PeopleContent({ user, loc })`: cloud như cũ; `!coNg1()` → đường cũ nguyên văn + `PeopleView` nhận `chuaCoNg1: true` (Alert «Chưa có số tổng hợp — lọc khu, dự án, hoạt động, liên hệ và điểm chờ lượt tổng hợp theo người (NG1)»); có NG1 → `PeopleView mode="moi-gioi"` với hai vùng server `VungHangSo`, `VungDanhSach`, mỗi vùng `layVung` + `Suspense` khung chờ riêng (`data-people-vung="hang-so" | "danh-sach"`).
- `PeopleStats({ so: HangSo })`: năm ô theo thứ tự hợp đồng, nhãn «Môi giới», «Đang hoạt động», «Sẵn sàng gọi · số xác minh», «Sẵn sàng gọi · số suy ra», «Chưa có số».
- `PeopleFilters({ loc, mucKhu, mucDuAn, sources, coTim, coLienHe })`: `reui/filters` theo khuôn chip của /ops/deals; mỗi đổi gọi `router.push(hrefLoc(loc, doi))`; mục khu nhóm thị trường → phường, mục cuối «Chưa biết khu (N người)»; «S05» giữ trong lọc nguồn.
- `PeopleMoiGioiTable({ rows: HangMoiGioi[]; coDiem: boolean; theoKhu: boolean; hrefNguoi: (partyKey) => string })`: `reui/data-grid` theo khuôn `people-table.tsx`; chín cột của AC-6; tên là liên kết `?person=`; nhãn mức liên hệ bằng `Badge`; điểm hiện `fmt` ba chữ số kèm `Tooltip` lời giải thích (`loiGiaiDiem` của NG2); ô thiếu «chưa biết»; giữ nguyên thứ tự `rows`. Khi `theoKhu`, cạnh tiêu đề Frame có `Badge` «Xếp theo điểm theo khu».
- `HangMoiGioi` = `MoiGioiHang` sau `hienBiDanh` / `telHref` ở máy chủ (`people-rows.ts` thêm `hangMoiGioi(r, entries, xem)`).

- [ ] **Step 1:** Ca DSM-AC-1 phần component (jsdom: `PeopleStats` với năm số không khớp nhau hiện đúng năm số; chiều đỏ component tự cộng).
- [ ] **Step 2:** Ca DSM-AC-2 qua page thật (đúng E2 + Review Focus 3).
- [ ] **Step 3:** Ca DSM-AC-5 phần trang (nhãn «Xếp theo điểm theo khu» có/không; lời giải thích hai thành phần; bảng giữ thứ tự ngược điểm; chiều đỏ component sắp lại).
- [ ] **Step 4:** Ca DSM-AC-6 phần bảng (101 người → 100 + 1; chín cột; «chưa biết»; nhãn đúng người) và DSM-AC-7 (đúng E7 + Review Focus 5).
- [ ] **Step 5:** Viết các tệp; per-task trên Mac mini: `tsc`, `npm run lint`; ca xanh trên M5. Commit `feat(ops): NG3 hàng số, bộ lọc, bảng môi giới (danh-sach-moi-gioi)`.

### Task 3: Sheet xem nhanh và trạng thái vùng (AC-6 phần sheet, AC-8)

**Files:** Create `people-sheet.tsx`; Modify `page.tsx`, `people-view.tsx`.

**Interfaces:**
- `PeopleSheet({ partyKey: string | null; ten: string | null; truoc: string | null; sau: string | null; dong: string; children: ReactNode })` client: `Sheet` khuôn `DealSheet` (`side="right"`, `data-[side=right]:w-full sm:max-w-xl`), đầu ghim tên, thân `ScrollArea` chứa `children` bọc `RegionError what="hồ sơ người"`, chân «Mở hồ sơ» `href=/ops/people/<partyKey>`; `j` → `router.push(sau)`, `k` → `router.push(truoc)` khi khác null (bỏ khi đang gõ trong input); đóng → `router.push(dong)`.
- `page.tsx`: có `?person=` hợp khuôn và đường NG1 → dựng `<PeopleSheet …><PersonBody partyKey source xem entries loc={{ tt: "tat-ca", trang: 1 }} /></PeopleSheet>`; `truoc`/`sau` là `hrefLoc` với `person` của hàng kề trong trang hiện tại.

- [ ] **Step 1:** Ca DSM-AC-6 phần sheet qua jsdom (đúng E6 + Review Focus 4: người thứ 2 → `data-ho-so-than` đúng khoá, «Mở hồ sơ» đúng `href`, `j` đẩy URL người 3, `k` người 1, biên đứng yên; chiều đỏ sheet lấy khoá hàng đầu).
- [ ] **Step 2:** Ca DSM-AC-8 (đúng E8: hàng số ném lỗi, hai ranh Suspense, sheet với con giả ném lỗi có «Thử lại» và bảng còn đủ hàng, lọc không khớp, danh bạ rỗng, chiều đỏ gộp hai vùng).
- [ ] **Step 3:** Viết tệp; `tsc`, lint sạch; ca xanh trên M5 cùng bộ `danh_ba_ops` (E13). Commit `feat(ops): NG3 sheet xem nhanh người (danh-sach-moi-gioi)`.

### Task 4: Đo trên DB máy thu thật, từ vựng, danh mục (AC-9, E9, E14)

**Files:** Create `app/tests/danh-sach-moi-gioi-that.ts`; Modify `CONTEXT.md`, `.claude/skills/onehub-ui/catalog.md`.

**Interfaces:** Script đọc `DATABASE_URL`; tên DB không khớp `oneinvest_*` → thoát 2 «DB chung»; thiếu bảng NG1 → thoát 2; `max(as_of)` NG1 trước ngày VN của `max(last_seen)` tin → thoát 2 «NG1 cũ hơn tin». Câu đếm độc lập viết tay trong tệp từ định nghĩa thiết kế, chỉ trên `parties`, `party_roles`, `registry_aliases`, `sale_offer_records` (và `areas` để biết phường), không import `people-loc.ts`, `people.ts` hay mã NG1. Vế (a)–(f) theo `expected` của E9; `--chi-dem` in năm số không lọc (cho E10). E14: sáu câu của `people-loc.ts` mỗi câu ba lần, in trung vị và cờ 500 ms; `--tran-ms <n>` (mặc định 1000). Cờ đột biến `--doi-chung`, `--doi-chung-khu`, `--doi-chung-xep` chạy bản chép đột biến của bên đọc.

- [ ] **Step 1:** Viết script; trên M5 chạy ba cờ đột biến và `--tran-ms 1`, mỗi lần thoát 1 với đúng thông điệp.
- [ ] **Step 2:** Chạy thật trên M5 (bản chép DB máy thu, NG1 chạy sau lượt nạp cuối): thoát 0, in số.
- [ ] **Step 3:** Thêm sáu thuật ngữ vào `CONTEXT.md` («Sẵn sàng gọi», «Số xác minh», «Số suy ra», «Chưa có số», «Đang hoạt động», «Điểm theo khu»: nhãn · code · slug · định nghĩa · Avoid); dòng `PeopleSheet` vào catalog; `node .claude/skills/onehub-ui/gen-registry.mjs`.
- [ ] **Step 4:** Commit `feat(ops): NG3 đo danh sách trên DB máy thu, từ vựng (danh-sach-moi-gioi)`.

Mọi task `independent: false`: Task 1 → 2 → 3 → 4 nối nhau (Task 2 dùng bộ đọc, Task 3 dùng trang, Task 4 dùng cả trang và sheet).

## Tự soát kế hoạch

- AC-1 T1+T2, AC-2 T1+T2, AC-3 T1, AC-4 T1, AC-5 T1+T2, AC-6 T2+T3, AC-7 T2, AC-8 T3, AC-9 T4 (E10–E12 chạy ở S4); E13 ở T3.
- Tên xuyên task khớp: `LocMoiGioi`, `parseLocMoiGioi`, `hrefLoc`, `HangSo`, `MoiGioiHang`, `HangMoiGioi`, `XEP_DIEM_THEO_KHU`, `PeopleSheet`.
- Lệch thiết kế có chủ đích (ghi sổ S2): bảng đường NG1 là tệp mới `people-moi-gioi-table.tsx` thay vì sửa `people-table.tsx`;
  hàm URL thuần ở `people-loc-url.ts`; sheet theo URL `?person=` với `PersonBody` làm `children`.
