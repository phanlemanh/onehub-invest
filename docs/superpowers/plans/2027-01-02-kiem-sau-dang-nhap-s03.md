# VH6 báo có bài sau khi quét QR — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Người vận hành quét QR ở `/ops/sources` và thấy bài S03 mới đầu tiên lúc mấy giờ, hoặc lời nhắc cần kiểm gì.

**Architecture:** `zalo-admin.ts` ghi lại từng lượt đăng nhập (ảnh QR của lượt, giờ và mã thoát, chỗ nhật ký lúc bấm). Hàm mới `bai-dau-sau-dang-nhap.ts` đọc phần nhật ký ghi sau lúc bấm rồi ra trạng thái. `login/route.ts` ghép hai phần; màn chỉ vẽ trạng thái route trả.

**Tech Stack:** Next.js 16 route handler, React 19, ReUI, `node:test` + tsx, openclaw giả bằng `sh`.

**Spec:** `docs/superpowers/specs/2026-12-30-kiem-sau-dang-nhap-s03-design.md`; hợp đồng `_acceptance/kiem-sau-dang-nhap-s03/contract.md`.

## Global Constraints

- Chỉ dùng openclaw giả, HOME giả, nhật ký giả. Rào chạy trước ca đầu: HOME, openclaw, cấu hình, thư mục QR, nhật ký đều nằm dưới thư mục tạm; sai thì không ca nào chạy.
- Không sửa `collector/openclaw/**`, cấu hình gateway, `openclaw.json`. Không migration, không lịch mới, không gọi model.
- `zalo-admin.ts` chỉ nạp thư viện của Node (bốn bộ kiểm đã ký chép riêng tệp này đi chạy).
- Trong `zalo-admin.ts` giữ nguyên: hai dòng `  requireLoginAccount(cfg, accountId);` và `  proc.unref();` (thụt hai khoảng trắng) trong thân `startZaloLogin`; không thêm `function <tên>(` nào giữa đầu hàm ấy và chữ `"login"`; không thêm chữ `"login"` ở tệp nào khác có chữ openclaw (thước LK-AC-7).
- Giữ tên xuất `startZaloLogin`, `zaloLoginStatus`, `cancelZaloLogin`, `coTienTrinhDangNhap`, `AccountIdError` (route cũ ở fixture `quyen-bon-vai` còn nạp).
- Số: mã QR sống 100 giây; nhận bài từ 30 giây trước mốc; xét mất kết nối sau 60 giây; nhắc sau 10 phút (07:00–21:59) hoặc 30 phút (22:00–06:59), giờ VN; giữ trạng thái 60 phút; đọc tối đa 1.048.576 byte mỗi lần; màn hỏi 3 giây khi hộp mở, 10 giây khi đóng.
- Chữ trên màn theo bảng trạng thái của thiết kế và bản mẫu `evidence/design-pass/ban-mau.html`, nguyên văn.
- Phản hồi route không có tên nhóm, tên người đăng, tên hay hồ sơ tài khoản.
- Tệp test của hàng tạo phiên DB lười: ca không cần DB chạy được trên Mac mini bằng `--test-name-pattern`; ca qua route chỉ chạy trên M5 qua khe phụ.

## Review Focus

Năm ca dễ vướng người dùng mà thiết kế không nói, mỗi ca đã có kiểm ở task ghi kèm:

1. Bấm «Mã QR mới» hai lần liền, hoặc hai tab cùng xin mã: chỉ một tiến trình sống, mã trả về là của lượt cuối (Task 3).
2. Hai tab cùng hỏi một lúc: không đọc trùng, không nhảy cóc nhật ký (Task 2).
3. Lệnh đăng nhập cần tới 35 giây mới ra mã mà yêu cầu chỉ chờ 20 giây: màn vẫn nhận mã ở lần hỏi sau (Task 3, Task 5).
4. Mất mạng một nhịp khi đang hỏi: màn hỏi tiếp, không đứng hình, không ném lỗi (Task 5).
5. Tên nhóm chứa chữ giả tài khoản khác trong khi bài thuộc `default`: tài khoản khác không được nhận bài ấy (Task 1).

## Điều đọc mã thật thêm vào thiết kế

- Lệnh đăng nhập thật thoát khác 0 khi tài khoản còn phiên, trước khi ra mã; chỉ thoát 0 khi đã nối. Khớp AC-1, AC-6.
- Khi gateway im, lệnh xem trạng thái in «config-only status» và dòng tài khoản không có `running`, `stopped`, `connected`, `disconnected`. Hai dấu hiệu ấy đều ra «không biết».
- Openclaw giả của bộ kiểm đã ký ghi ảnh rồi thoát 0 ngay. Vì vậy phản hồi của lượt xin mã trả ảnh của chính lượt ấy kể cả khi tiến trình vừa xong; lần hỏi trạng thái chỉ trả ảnh khi tiến trình còn sống.
- So ảnh mới bằng dấu tệp trước khi chạy lệnh (mtime và cỡ), không bằng giờ máy.

---

### Task 1: Đọc một dòng nhật ký và chọn trạng thái (AC-2, AC-3, AC-4, AC-5 phần thứ tự)

`independent: false` · phục vụ E2, E3, E4, E5

**Files:**
- Create: `app/src/lib/bai-dau-sau-dang-nhap.ts`
- Test: `app/tests/kiem-sau-dang-nhap.test.tsx`

**Interfaces — Produces:**
```ts
export type MaTrangThai = "sinh-ma" | "cho-quet" | "ma-het-han" | "chua-co-ma" | "chua-dang-nhap"
  | "cho-bai" | "co-bai" | "qua-han" | "khong-vao-kho" | "mat-noi" | "khong-doc-duoc"
/** Giờ là ISO UTC. luc: giờ bài vào kho (co-bai) hoặc giờ bài tới mà không vào kho. nhacLuc: giờ sẽ nhắc. */
export type TrangThaiDangNhap = { ma: MaTrangThai; dangNhapLuc: string | null; luc: string | null; han: 10 | 30 | null; nhacLuc: string | null }
export function soiDong(dong: string, accountId: string): { luc: number; loai: "vao-kho" | "chua-vao-kho" } | null
export function hanPhut(mocMs: number): 10 | 30
export function trangThaiSauDangNhap(v: { moc: number; baiLuc: number | null; hongLuc: number | null; loiDoc: boolean; kenh: boolean | null; now: number }): TrangThaiDangNhap
```

- [ ] **Step 1: Ca đỏ.** `VH6-AC-2a`: tám dòng viết trước của E2, mỗi dòng một kết quả `soiDong` viết trước. Dòng nhận khi: `post 202`, JSON đọc được, `accepted >= 1`, và đoạn ` account=<bất kỳ> kev=off by=` có ĐÚNG MỘT lần trong cả dòng, mang đúng mã. Hai dòng giả tên (nhóm, người đăng) ra `null` với cả `default` lẫn `acc2`.
  `VH6-AC-4a`: `spool +1`, `post-error → spool`, `post-error (spool cũng lỗi)` kết bằng ` account=<id>` ra `chua-vao-kho`; khác tài khoản ra `null`.
  `VH6-AC-3a`: `hanPhut` ở 06:59, 07:00, 21:59, 22:00 giờ VN ra 30, 10, 10, 30; quanh hạn ±1 giây đủ 8 câu.
  `VH6-AC-5a`: bảng mọi cặp trạng thái cùng đúng, kết quả viết trước theo thứ tự hợp đồng; 59 giây chưa báo mất nối, 61 giây báo; `kenh: null` không bao giờ ra `mat-noi`.
- [ ] **Step 2:** `cd app && node --import tsx --test --test-name-pattern='VH6-AC-[2345]a' tests/kiem-sau-dang-nhap.test.tsx` → đỏ vì chưa có tệp.
- [ ] **Step 3:** Viết ba hàm. Giờ VN tính bằng `+7h` trên UTC.
- [ ] **Step 4:** Chạy lại → xanh. Thêm chiều đỏ bằng bản sao: bỏ lọc tài khoản, bỏ điều kiện `accepted`, 10 phút cả đêm, bỏ nhánh chưa vào kho; mỗi bản sao đỏ và nêu tên dòng hoặc giờ.
- [ ] **Step 5:** Commit `feat(ops): VH6 đọc dòng bài và chọn trạng thái sau đăng nhập`.

### Task 2: Đọc nhẹ phần nhật ký mới (AC-9, AC-2 phần mốc)

`independent: false` · phục vụ E2, E9

**Files:** Modify: `app/src/lib/bai-dau-sau-dang-nhap.ts` · Test: cùng tệp test

**Interfaces — Produces:**
```ts
/** null: lúc bấm chưa có tệp (đọc từ đầu khi tệp xuất hiện). "loi": lúc bấm không xem được tệp (bắt đầu ở 1 MB cuối khi xem được). */
export type ChoNhatKy = { ino: number; co: number } | null | "loi"
export type SoDoc = { ino: number | null; docToi: number; du: Buffer; baiLuc: number | null; hongLuc: number | null; loiDoc: boolean; dangDoc: Promise<void> | null; byteLanCuoi: number }
export function moSoDoc(cho: ChoNhatKy): SoDoc
export async function docTiep(duong: string, so: SoDoc, moc: number, accountId: string): Promise<void>
```

- [ ] **Step 1: Ca đỏ.** `VH6-AC-9a` tệp thưa 100 MB: `byteLanCuoi <= 1_048_576`. `9b` thêm 2,5 MB, dòng đúng vắt ranh giới 1 MB (có chữ tiếng Việt ở chỗ cắt): ra giờ bài sau ba lần đọc. `9c` cắt về 0 rồi ghi lại; thay tệp mới lớn hơn (inode khác): đều ra giờ bài. `9d` bỏ quyền đọc: `loiDoc` đúng; trả quyền thì đọc tiếp và `loiDoc` sai. `9e` hai `docTiep` gọi cùng lúc: đọc một lần, không sót. `VH6-AC-2b` phát lại `rang/doan-2812.txt` với mốc ở `rang/moc-2812.json` ra 19:39; dòng trước mốc 31 giây bỏ, 29 giây nhận.
- [ ] **Step 2:** Chạy `--test-name-pattern='VH6-AC-(9[a-e]|2b)'` → đỏ.
- [ ] **Step 3:** Viết `docTiep`: `stat` → inode khác hoặc cỡ nhỏ hơn `docToi` thì về 0 và bỏ `du`; đọc một khúc; tách theo byte `0x0a`; giữ phần dở ở `du`; `baiLuc`, `hongLuc` lấy giờ nhỏ nhất từ `moc - 30_000`; đã có `baiLuc` thì thôi đọc. Lời gọi thứ hai khi `dangDoc` khác null thì chờ chính lời ấy.
- [ ] **Step 4:** Xanh; chiều đỏ: bản sao đọc cả tệp vượt trần, bản sao bỏ lọc mốc nhận dòng 31 giây.
- [ ] **Step 5:** Commit `feat(ops): VH6 đọc tối đa 1 MB nhật ký mới mỗi lần hỏi`.

### Task 3: Lượt đăng nhập, mã QR còn sống, trạng thái kênh (AC-5, AC-6)

`independent: false` · phục vụ E1, E5, E6, E11

**Files:** Modify: `app/src/lib/zalo-admin.ts:354-452` · Test: cùng tệp test

**Interfaces — Produces:**
```ts
export type LuotDangNhap = {
  startedAt: number
  nhatKy: { ino: number; co: number } | null | "loi"
  anhLuc: number | null            // mtime của ảnh thuộc đúng lượt này
  ketThuc: { luc: number; ma: number | null } | null   // ma null: bị tín hiệu dừng hoặc không chạy được
}
export function trangThaiKenh(stdout: string, accountId: string): boolean | null
export async function kenhNoi(accountId: string): Promise<boolean | null>   // nhớ đầu ra 10 giây như hôm nay
export async function startZaloLogin(accountId: string): Promise<{ qrBase64: string | null; startedAt: string }>
export async function zaloLoginStatus(accountId: string): Promise<{ qrBase64: string | null; processAlive: boolean; luot: LuotDangNhap | null; thanhCong: LuotDangNhap | null }>
export function zaloAdminPaths(): { openclaw: string; config: string; qrDir: string; hookLog: string }
```

- [ ] **Step 1: Ca đỏ.** `VH6-AC-5b`: tám đầu ra của E5 (bốn mẫu đọc từ `scripts/l6d-down-keo-dai-ly-do/acceptance.mjs`) qua `trangThaiKenh`; kết quả viết trước.
  `VH6-AC-6a` ảnh cũ nằm sẵn, openclaw giả ghi ảnh mới sau 2 giây: không lần nào trả ảnh cũ. `6b` đồng hồ giả qua 100 giây: ảnh rỗng, tiến trình còn sống. `6c` xin lần hai khi lượt đầu sống: lượt đầu đã dừng trước khi dòng lệnh thứ hai được ghi, sự kiện thoát muộn không đổi lượt hai. `6d` hai `startZaloLogin` cùng lúc: một tiến trình sống. `6e` thoát 1 trước ảnh, SIGKILL, thiếu tệp openclaw: `ketThuc` có và lời gọi trả trong 3 giây. `6f` lượt hỏng sau lượt thành công: `thanhCong` giữ nguyên. `6g` ảnh ra sau 21 giây: `zaloLoginStatus` trả ảnh.
- [ ] **Step 2:** Chạy `--test-name-pattern='VH6-AC-(5b|6)'` → đỏ.
- [ ] **Step 3:** Sửa phần đăng nhập. Dừng lượt cũ: SIGTERM cả nhóm tiến trình (`-pid`), chờ tối đa 5 giây, còn sống thì SIGKILL. Chỉ phần «dừng cũ, chạy mới» xếp hàng theo tài khoản; phần chờ ảnh không giữ hàng, thấy lượt mình đã thoát hoặc bị thay thì trả ngay. `exit` và `error` ghi vào đúng đối tượng của lượt; mã 0 thì đặt `thanhCong`.
  `trangThaiKenh`: lấy dòng `Zalo Personal <id>` có hoặc không có ` (tên)`, phần sau `: ` cuối của nhãn, tách dấu phẩy. Có `connected` đứng riêng ra `true`; đầu ra chứa `config-only status`, không có dòng, hoặc dòng không có chữ nào trong `running|stopped|connected|disconnected` ra `null`; còn lại `false`.
- [ ] **Step 4:** Xanh; `npx tsc --noEmit`. Chiều đỏ: biểu thức cũ đỏ ở mẫu `disconnected`; bỏ so dấu ảnh trả ảnh cũ; không dừng lượt cũ trả ảnh chết.
- [ ] **Step 5:** Commit `feat(ops): VH6 theo dõi từng lượt đăng nhập, mã QR chỉ sống 100 giây`.

### Task 4: Route trả trạng thái (AC-1, AC-5, AC-7, AC-8, AC-9 qua route)

`independent: false` · phục vụ E1–E9, E11

**Files:** Modify: `app/src/app/api/v1/ops/zalo/login/route.ts` · Test: cùng tệp test

**Interfaces:**
- Consumes: mọi hàm của Task 1–3.
- Produces: `GET` trả `{ qrBase64, processAlive, trangThai: TrangThaiDangNhap | null, truoc: TrangThaiDangNhap | null }`; `POST` trả `{ qrBase64, startedAt, trangThai }`. `truoc` chỉ có khi lượt mới ra `chua-co-ma` mà lượt thành công trước đó còn trong 60 phút. Bỏ trường `connected`.

- [ ] **Step 1: Ca đỏ**, tên theo mã AC, nội dung theo `expected` của E1, E5, E7, E8, E9: chờ quét khi kênh giả báo `connected`; thoát 0 ra chờ bài kèm giờ; GET không kèm POST ở phút 59 và 61; lệnh openclaw chỉ là một `channels login` mỗi lần xin mã cộng `channels status`; băm nhật ký và cấu hình không đổi; tên cấy không có trong phản hồi; 401, 403 như cũ; hỏi ba lần lúc chờ quét rồi mới thoát 0 vẫn ra giờ bài.
- [ ] **Step 2:** Viết route. Số đọc giữ trong `WeakMap<LuotDangNhap, SoDoc>`. Chưa có mốc thì không đọc nhật ký, không gọi lệnh trạng thái. Chỉ gọi `kenhNoi` khi chưa có bài và đã quá 60 giây.
- [ ] **Step 3:** Trên Mac mini chỉ `npx tsc --noEmit` và `npx eslint` các tệp đổi. Chạy trên M5 qua khe phụ: lệnh của E1 và lệnh của E11, mỗi lệnh một lượt. Kỳ vọng 0 đỏ, 0 bỏ qua mới.
- [ ] **Step 4:** Chiều đỏ: mốc từ lúc bấm đỏ ở «chờ quét»; bản sao dời chỗ đọc khi chưa có mốc sót bài; bản sao trả nguyên dòng nhật ký đỏ và nêu tên cấy.
- [ ] **Step 5:** Commit `feat(ops): VH6 route đăng nhập trả trạng thái bài đầu`.

### Task 5: Màn và runbook (AC-3, AC-5, AC-6, AC-7)

`independent: false` · phục vụ E3, E5, E7, E10

**Files:**
- Create: `app/src/components/ops/sources/zalo-login-state.tsx` (nhãn, lời trong hộp, hàm chọn; chỉ `import type` từ lib)
- Modify: `zalo-accounts.tsx`, `zalo-account-row.tsx`, `zalo-qr-dialog.tsx` cùng thư mục
- Modify: `docs/ops/de-xuat-van-hanh-on-dinh-1411.md` §6 bước 2, 3; `CONTEXT.md` thêm thuật ngữ «Bài mới đầu tiên»

**Interfaces — Produces:**
```ts
export type KetQuaHoi = { qrBase64: string | null; processAlive: boolean; trangThai: TrangThaiDangNhap | null; truoc: TrangThaiDangNhap | null }
export function canHoi(accountIds: string[], kq: Record<string, KetQuaHoi | undefined>): string[]  // còn đổi được thì hỏi tiếp; có bài, hết 60 phút thì thôi
export function trangThaiHang(kq: KetQuaHoi | undefined): TrangThaiDangNhap | null                // hàng dùng `truoc` khi lượt mới chưa có mã
export function NhanDangNhap(p: { trangThai: TrangThaiDangNhap }): React.ReactElement             // Badge, role="status"
export function LoiDangNhap(p: { trangThai: TrangThaiDangNhap; truoc: TrangThaiDangNhap | null }): React.ReactElement | null  // Alert, role="note"
```

Kế hoạch màn (ReUI): bề mặt vận hành · trang cài đặt kết nối đang có · khung Frame · mật độ thường · vùng đổi: nhãn ở hàng tài khoản, thân hộp QR · trạng thái theo bảng thiết kế, `Skeleton` lúc xin mã · không thêm chuyển động. Nhãn: chờ quét, xin mã `outline`; chờ bài `info-light`; có bài `success-light`; mã hết hạn, chưa có mã, chưa đăng nhập được, quá hạn `warning-light`; chưa vào kho, mất kết nối, không đọc được `destructive-light`.

- [ ] **Step 1: Ca đỏ** bằng `renderToStaticMarkup`. `VH6-AC-3b`: quá hạn có đủ ba việc. `VH6-AC-5c`: mỗi mã trạng thái một ca, nhãn và lời đúng chữ bản mẫu; mất kết nối và chưa vào kho không có nút «Mã QR mới»; quét chữ «Đã kết nối» trong thư mục và «đã nối» trong §6: 0 chỗ. `VH6-AC-7a`: `canHoi` với acc2 chờ bài mà `default` đang chọn trả cả hai; khối máy chủ (`isCloud`) ra HTML như ở `origin/main`.
- [ ] **Step 2:** Viết màn. Bấm «Đăng nhập QR» thì mở hộp ngay ở «Đang xin mã QR», không chờ 20 giây. Hỏi bằng `setTimeout` nối tiếp, lỗi mạng thì giữ trạng thái và hỏi lại nhịp sau. Kết quả về muộn của lượt đã huỷ thì bỏ. Nút theo bản mẫu: lúc xin mã chỉ «Huỷ đăng nhập»; quá hạn có «Xem nhóm» (đóng hộp, chọn tài khoản ấy); «Thu thập» là liên kết `/ops/collections`.
- [ ] **Step 3:** Sửa runbook §6: bước 2 «chờ trang báo «Bài mới đầu tiên lúc …»»; bước 3 nói các nhãn khác và việc phải làm, giữ đường tới bước 5.
- [ ] **Step 4:** `--test-name-pattern='VH6-AC-(3b|5c|7a)'` xanh, `npx tsc --noEmit`, `npx eslint` các tệp đổi; tự soát ReUI C1–C4. Chiều đỏ: chỉ hỏi tài khoản đang chọn.
- [ ] **Step 5:** Commit `feat(ops): VH6 trang Nguồn báo bài mới đầu tiên sau khi quét QR`.

### Task 6: Bản chạy để nhìn (AC-7, E10)

`independent: false` · phục vụ E10

**Files:** Create: `_acceptance/kiem-sau-dang-nhap-s03/rang/ban-chay.mjs`

- [ ] **Step 1:** Viết lệnh: chạy trong `bash db/db-thu.sh oneinvest_suite_vh6ui --chay-trong node …`, HOME giả chỉ cấp cho tiến trình app, openclaw giả điều khiển bằng tệp cờ (`ra-ma`, `thoat-0`, `them-bai`, `gio+11`), dời đồng hồ bằng `--import` một tệp trong thư mục tạm. Tài khoản ops tạo trong DB dùng một lần; không gọi `dev-ops-account.mjs`. Thoát 2 trước khi mở app nếu một đường nằm ngoài thư mục tạm.
- [ ] **Step 2:** `node --check`; chạy `--thu-rao` với một đường ngoài thư mục tạm → thoát 2, in tên đường.
- [ ] **Step 3:** Thay liên kết `app/node_modules` của worktree này bằng bản chép APFS (`cp -Rc`), vì Turbopack không theo liên kết ra ngoài.
- [ ] **Step 4:** Hỏi giám sát máy và giờ chạy, rồi đi hết năm bước E10 một lượt, so với bản mẫu, sửa chỗ lệch.
- [ ] **Step 5:** Commit `test(ops): VH6 bản chạy với openclaw giả để chụp màn`.

### Task 7: Soát cuối và chấm

- [ ] **Step 1:** Một tác tử tươi soát cả nhánh theo «Review Focus»; sửa một lượt, mỗi chỗ sửa có ca đỏ trước.
- [ ] **Step 2:** `design-floor-s3.mjs`; bốn bộ quét kèm `CI=true` chạy song song; soát tên nguồn, email, chuỗi kết nối từng commit.
- [ ] **Step 3:** `status: implemented`, báo giám sát một tin kèm sha40, chờ gọi khe rồi chấm bằng kit 3.12.0.

## Chồng tệp với VHZ6 khoá tin riêng mọi tài khoản S03

Soi nhánh `fix/khoa-tin-rieng-tai-khoan-s03` tại `edc2fda16`. Chung đúng một tệp mã: `app/src/lib/zalo-admin.ts`.

- VHZ6 sửa bước kiểm cấu hình và ba chỗ ghi (thêm, gỡ tài khoản, bật tắt nhóm). VH6 sửa phần đăng nhập QR (từ dòng 354) và thêm một trường ở `zaloAdminPaths`. Không hàm nào cả hai cùng sửa.
- VHZ6 không chạm `login/route.ts`, `components/ops/sources/**`, runbook §6.
- Cả hai dùng chung bốn bộ kiểm đã ký của `zalo-admin.ts`, không bên nào sửa chúng. Hàng gộp sau phải chấm trên `main` đã có hàng gộp trước, vì phép đo của nó khai đúng tệp này.
- Giám sát phán 02/01: VHZ6 gộp trước, VH6 gộp sau. VH6 viết mã ngay khi Mạnh duyệt kế hoạch, chỉ vào lượt chấm khi nhánh đã có VHZ6. Nếu VH6 đã sẵn sàng chấm mà VHZ6 chưa được ký sau hai ngày thì nhắn giám sát xếp lại.

## Giao và lùi

Gộp là chạy sau khi máy thu kéo `main` và dựng lại app. Không áp DB, không đổi cấu hình. Lùi bằng hoàn lại commit gộp. Hai điều chỉ thấy khi quét QR thật ghi vào Known limits, kiểm bù ở lần quét kế tiếp.
