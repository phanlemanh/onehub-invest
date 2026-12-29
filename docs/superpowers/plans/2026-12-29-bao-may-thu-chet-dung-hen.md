# HT114 báo máy thu chết đúng hẹn: kế hoạch thi công

> Người làm: phiên U1V4, tuần tự theo `superpowers:executing-plans`. Một lượt soát độc lập trọn nhánh ở cuối.

**Mục tiêu:** cảnh báo máy thu chết mở trong 110 phút sau lần đẩy số liệu cuối, nhờ Vercel gọi workflow `dead-man.yml` mỗi 15 phút.
**Cách làm:** một route nhỏ không đọc DB, một cron ở `app/vercel.json`, phần canh bộ hẹn giờ thêm vào cuối `scripts/dead-man.mjs`. Lịch cũ giữ nguyên.
**Công cụ:** Next.js 16 route handler, `node:test`, `gh` giả, máy chủ HTTP ở 127.0.0.1.
**Thiết kế:** `docs/superpowers/specs/2026-12-29-bao-may-thu-chet-dung-hen-design.md` · **Hợp đồng:** `_acceptance/bao-may-thu-chet-dung-hen/contract.md` (duyệt 29/12). Hạng T3.

## Ràng buộc chung

- Không ca nào chạm DB, cloud, GitHub hay Vercel thật. Mọi ca mới là test thuần, chạy được trên Mac mini. Bộ app và các bộ chung chấm ở M5.
- Không chạy tay workflow, không đóng issue, không đọc hay tạo khoá nào. Khoá trong test là khoá giả sinh lúc chạy.
- Hai tệp `scripts/dead-man.test.mjs` và `scripts/dead-man-workflow.test.mjs` không đổi một byte.
- Test AC-4 của VH4 cấm viết số 90 hay 60 trong `scripts/dead-man.mjs` và `scripts/lib/dead-man.mjs` ngoài dòng `NGUONG_DM`. Vì vậy ngưỡng 60 phút và 20 phút của bộ hẹn giờ nằm ở tệp mới `scripts/lib/dead-man-hen-gio.mjs`.
- Job chạy trên máy GitHub không `npm ci`: script chỉ import `node:*` và đường tương đối.
- Mỗi phép đo có chiều đỏ trong cùng lượt, thông điệp mở đầu bằng `HT114-AC-n`.

## Trọng tâm soát

- Môi trường thiếu khoá mà lời gọi mang «Bearer undefined» hay «Bearer »: phải 503, không gọi ra ngoài → Việc 1.
- GitHub chuyển hướng lời gọi: khoá không được đi theo sang host khác → Việc 1, `redirect: "error"`.
- Một lượt gọi tay không đóng nhầm; nhịp đầu sau khi sống lại không mở nhầm → Việc 3.
- Phần canh hỏng thì ba cảnh báo cũ đã được xét xong → Việc 3.
- GitHub trả nhiều trang, hay lượt chưa chạy xong → Việc 5.

## Việc 1. Route của bộ hẹn giờ

Phục vụ E1, E2, E3 (AC-1, AC-2, AC-3) · `independent: true`

**Tệp:** tạo `app/src/lib/cron-guard.ts`, `app/src/app/api/v1/ops/dead-man-timer/route.ts`, `app/tests/dead-man-timer.test.tsx`, `_acceptance/bao-may-thu-chet-dung-hen/rang/ca.sh`.

**Đưa ra:** `kiemCron(req: Request): { ok: true } | { ok: false; res: Response }`; `GET(req: Request): Promise<Response>`.

- [ ] Viết test trước, tên ca `HT114-AC-1 …`, `-2 …`, `-3 …`. Test bọc `globalThis.fetch`: chỉ đổi host `api.github.com` sang máy chủ 127.0.0.1 rồi gọi fetch thật, nên các ca treo và đứt kết nối là thật. Host khác → ca đỏ. Trong mã route không có biến nào đổi được host.
- [ ] Chạy `cd app && node --import tsx --test tests/dead-man-timer.test.tsx`. Mong: đỏ, không có module.
- [ ] `kiemCron`: `CRON_SECRET` trống hay ngắn hơn 16 ký tự → 503; so băm sha256 bằng `timingSafeEqual`; lệch → 401. Không import `lib/db`, `ops-access` hay `token-may`.
- [ ] Route: thiếu `DEAD_MAN_DISPATCH_TOKEN` → 503. Một `fetch` POST tới đường cố định, thân `{"ref":"main"}`, trần 10 giây, `redirect: "error"`, `cache: "no-store"`. 2xx → `200 {ok:true}`; còn lại → `502 {ok:false, ma}` với `ma` là mã HTTP, `het-gio` hay `mang`; ghi một dòng `dead-man-timer: <ma>`. Không chép thân trả lời của GitHub. `dynamic = "force-dynamic"`, `maxDuration = 15`.
- [ ] `rang/ca.sh <goi|chan|hong|so|hen|canh|cu|do>` theo khuôn HT111: tự đếm số ca, 0 ca là đỏ.
- [ ] Chiều đỏ chạy trên bản chép trong thư mục tạm. Chạy `ca.sh goi`, `chan`, `hong` song song. Mong: thoát 0. Commit.

## Việc 2. Khai route vào sổ, thêm cron

Phục vụ E4 (AC-4) · `independent: false` (sau Việc 1)

**Tệp:** sửa `app/vercel.json`, `app/src/lib/api-surface.ts`, `scripts/check-api-surface.mjs`, `scripts/check-api-surface.test.mjs`, `scripts/check-mcp-tools.mjs`, `app/tests/viewer-the-duyet.test.tsx`; tạo `scripts/dead-man-hen-gio.test.mjs`.

- [ ] Viết ca `HT114-AC-4`: một cron, lịch `*/15 * * * *`, đường khớp route có thật và dòng sổ chế độ `cron`, `regions` vẫn `hnd1`; danh sách `MODES` của `check-mcp-tools.mjs` bằng `ApiMode`.
- [ ] Thêm ba đột biến vào bảng của `check-api-surface.mjs`: bỏ `kiemCron`; thêm phiên người; đọc `OPS_API_TOKEN`. Chạy `mutation`. Mong: đỏ vì chưa có luật.
- [ ] Thêm chế độ `cron`: `MSG.cron`, `MSG.cronSession`, `MSG.cronBearer`; thêm vào `ApiMode`, chú thích đầu tệp và `MODES`; thêm dòng route vào sổ.
- [ ] Thêm cron vào `app/vercel.json`. Bảng kiểm kê route của bộ app: thêm một dòng `khong-doc`, số đếm 40 → 41 kèm lý do.
- [ ] Chạy ba lệnh của E4 cùng `node --test scripts/check-api-surface.test.mjs`. Mong: thoát 0. Commit.

## Việc 3. Canh chính bộ hẹn giờ

Phục vụ E6, E7 (AC-6, AC-7) · `independent: true`

**Tệp:** tạo `scripts/lib/dead-man-hen-gio.mjs`; sửa `scripts/dead-man.mjs`, `.github/workflows/dead-man.yml`; thêm ca vào `scripts/dead-man-hen-gio.test.mjs`.

**Đưa ra:** `NGUONG_HEN_GIO = { ngungPhut: 60, lienPhut: 20 }`, `KHOA_HEN_GIO = "dm-hen-gio"`, `docLuotGoi(json): Date[]` (ném khi sai khuôn), `xetHenGio({ luot, bayGio }): "ngung" | "song" | "chua-ro"`.

- [ ] Viết bảng ca của E6 trước, tên `HT114-AC-6 …`. `gh` giả là bản của VH4 thêm lệnh `api`.
- [ ] `xetHenGio`: lượt gần nhất cũ hơn 60 phút, hay không có lượt nào → `ngung`; hai lượt gần nhất cách không quá 20 phút → `song`; còn lại → `chua-ro`.
- [ ] Trong `chayLuot`: tách phần xét ba khoá cũ thành một bước, chạy xong mới tới phần canh, kể cả khi route hỏng. Tham số mới `henGio = false`. Bật → một lời `gh api` đọc mười lượt `workflow_dispatch` gần nhất của `dead-man.yml`; `ngung` → mở, `song` → đóng, `chua-ro` → giữ. Đọc hỏng → một dòng lý do, `ma: 1`, việc đã làm trước đó giữ nguyên. Tắt → chỉ đóng issue còn mở.
- [ ] Phần chạy dòng lệnh: `henGio: process.env.DEAD_MAN_HEN_GIO === "1"`. Workflow: đúng một dòng `DEAD_MAN_HEN_GIO: ${{ vars.DEAD_MAN_HEN_GIO }}`.
- [ ] Ca `HT114-AC-7`: chạy mã ở `80a754b1d` (đọc bằng `git show` vào thư mục tạm) và mã mới trên cùng chuỗi 12 giờ, so từng lời gọi `gh`.
- [ ] Chạy `ca.sh canh`, `ca.sh cu`, và hai tệp test của VH4 song song. Mong: thoát 0. Commit.

## Việc 4. Chứng mức hẹn trên số liệu thật

Phục vụ E5 (AC-5) · `independent: false` (sau Việc 2, 3)

**Tệp:** tạo `scripts/fixtures/dead-man-lan-day-2912.json`, `dead-man-s03-2912.json`, `dead-man-luot-chay-2912.json`, `_acceptance/bao-may-thu-chet-dung-hen/rang/lay-mau.mjs`.

- [ ] `lay-mau.mjs` đọc hai nhật ký của máy thu và danh sách lượt chạy công khai, chỉ ghi giờ, trạng thái nối hay đứt, kết cục. Kiểm: mọi chuỗi trong ba tệp là giờ ISO hay một chữ trong danh sách đóng.
- [ ] Viết ca `HT114-AC-5` theo E5: 1.440 phút, trượt một nhịp, hồi, phát lại 18 ngày, biên 89,9 và 90,1 phút, đối chứng 297 phút. Nhịp đọc từ `app/vercel.json`.
- [ ] Phần 1.440 phút dùng hàm `xet`; phần phát lại đi qua `chayLuot` chỉ ở các lượt mà trạng thái đổi, các lượt khác qua `xet`, để cả ca xong trong một phút. Đếm số lượt đã đi qua từng đường.
- [ ] Chạy `ca.sh hen`. Mong: thoát 0, in p50 và dài nhất. Commit.

## Việc 5. Lệnh đo nhịp thật

Phục vụ E8 (AC-8) · `independent: false` (dùng mẫu của Việc 4)

**Tệp:** tạo `scripts/do-nhip-dead-man.mjs`.

- [ ] Viết ca `HT114-AC-8` theo bảng của E8, gồm bốn chuỗi kết cục và ca hơn 100 lượt.
- [ ] Lệnh đọc bằng `gh api --paginate`, gộp trang, lọc theo ngày, tính trên lượt `completed` và `success`; các lượt khác đếm riêng theo tên. Lỗi hay không có lượt → thoát 2.
- [ ] Chạy `ca.sh do`, rồi chạy lệnh thật một lần cho 11–29/12, chỉ đọc. Mong: 62 lượt theo lịch, giữa 6,1 giờ. Commit.

## Việc 6. Sổ tay, hồ sơ áp, soát trọn nhánh

Phục vụ E9 (AC-9) · `independent: false`

**Tệp:** sửa `docs/ops/runtime-map.md` (mục dead-man, cả câu «kho `onehub-coord`» đã cũ), tạo `_acceptance/bao-may-thu-chet-dung-hen/ap.md`.

- [ ] Hồ sơ áp: hai khoá, quyền, hạn một năm, ngày nhắc; lệnh Mạnh gõ không in khoá; thứ tự đặt khoá → gộp → đọc hai giờ đầu → bật canh → kiểm lượt kế; số phải thấy; ba bước lùi.
- [ ] Chạy phép phát lại của VH4 trên máy thu, chỉ đọc nhật ký; ghi kết quả vào `evidence/`.
- [ ] `/verify` cho app (kiểu, lint) và scripts; bốn bộ quét CI. Bản dựng app và bộ app chấm ở M5.
- [ ] Một tác tử context sạch soát trọn nhánh; sửa mục nặng, commit. Báo giám sát khi cần khe chấm.

## Thứ tự

1 → 2 → 3 → 4 → 5 → 6. Giám sát báo sha có NB2 thì dừng ở ranh giới việc gần nhất, làm HT106 trước.
