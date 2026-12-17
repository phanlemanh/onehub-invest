# PB39 đẩy công khai chỉ từ main — thiết kế

Hồ sơ: `_acceptance/data-api-day-cong-khai-tu-main/` · hàng PB39 `docs/plan/lo-trinh.json` · hạng T3 (`tools/**`).

## Vấn đề

`tools/sync-public.sh` (bản PB36) lấy ba thứ từ máy đang đứng, không từ `main`:

| Đường | Bản PB36 | Lọt gì khi chạy từ nhánh chưa gộp |
|---|---|---|
| Cây data-api | `git rev-parse HEAD:data-api` | mã data-api chưa ký lên `vnre-data-api` |
| `API_VERSION` trong lời commit | `sed` trên `data-api/src/contract/openapi.ts` của cây làm việc | phiên bản chưa gộp, kể cả sửa chưa commit |
| Mảnh app | `rsync app/` và `tools/public-overlay/app/` từ cây làm việc | mã app chưa gộp, tệp chưa commit, tệp bị gitignore trừ bốn mẫu loại |

Lời commit app còn ghi `rev-parse --short HEAD`, nên nó cũng nói sai nguồn.

## Cách sửa

1. Ngay sau khi đọc cờ, script `git fetch --quiet origin main` rồi giữ `MAIN=$(git rev-parse FETCH_HEAD^{commit})`. Fetch lỗi thì
   `set -e` dừng script; không có đường rơi về HEAD. Áp cho cả `--chay-kho` (fetch kho riêng tư là việc chỉ đọc; không fetch kho
   công khai như cũ).
2. In `nguồn: origin/main @ <sha40>`. HEAD khác `MAIN` thì in thêm một dòng cảnh báo nêu tên nhánh (hoặc «HEAD tách») và sha HEAD,
   nói rõ cây được đẩy là của main (Hỏi-1: cảnh báo, không từ chối).
3. `CAY=$(git rev-parse "$MAIN:data-api")`; `API_VERSION` đọc bằng `git show "$MAIN:data-api/src/contract/openapi.ts"`.
4. Mảnh app: `git archive "$MAIN" app | tar -x -C "$TMP"`; overlay lấy bằng `git archive "$MAIN" tools/public-overlay/app` vào thư
   mục tạm riêng rồi `rsync -a` phủ lên như cũ khi `git cat-file -e "$MAIN:tools/public-overlay/app"`. Giữ luật loại `*.env*` của
   bản cũ bằng `find … -name '*.env*' -delete` (node_modules, .next, .vercel không có trong git nên tự vắng). Lời commit app ghi
   sha ngắn của `MAIN`.
5. Địa chỉ hai kho công khai giữ nguyên mặc định; không thêm biến mới (Hỏi-2).

Bước clone kho app (`git clone … .gittmp && mv .gittmp/.git .`) và lệnh đẩy giữ nguyên.

## Test

`scripts/sync-public-nguon-main.test.mjs` (node:test, chạy trong job `scripts` của CI, không DB, không mạng):

- Dựng trong thư mục tạm: `origin.git` (bare) có main A; một bản clone phụ đẩy main B lên `origin.git` để `origin/main` của kho làm
  việc cũ hơn; kho làm việc đứng `feat/chua-gop` có commit sửa `data-api/README.md`, `API_VERSION`, `app/x.txt` (chuỗi `CHUA_GOP`),
  thêm tệp chưa commit trong `data-api/` và `app/`. Script dưới test chép vào `tools/` của kho làm việc (đường lấy từ biến
  `SYNC_PUBLIC_SH`, mặc định `tools/sync-public.sh` của kho thật, suy từ vị trí tệp test).
- Môi trường lượt: `HOME` tạm, `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_ALLOW_PROTOCOL=file`, danh tính commit
  qua `GIT_AUTHOR_*`/`GIT_COMMITTER_*`; AC-2 thêm `GIT_CONFIG_COUNT=2` với `url.file://<bare>.insteadOf=<địa chỉ kho thật>` cho hai
  kho. Giao thức https bị chặn nên lỡ insteadOf không khớp thì lượt đỏ chứ không ra mạng.
- Fixture còn: nhánh và cây làm việc sửa một tệp trong `tools/public-overlay/app/` (chuỗi `CHUA_GOP`); main commit
  `app/.env.example` và một tệp `*.env*` trong overlay làm đối chứng dương cho luật lọc.
- Rào lượt test: xoá mọi biến `GIT_*` thừa kế trước khi đặt biến của lượt; `PATH` đặt thư mục shim `gh`, `curl`, `ssh` lên đầu, mỗi
  shim ghi một dòng nhật ký rồi thoát 1, mọi ca đòi nhật ký rỗng; trước và sau tệp test chụp `git for-each-ref` và
  `git config --list --local` của kho chứa tệp test, đòi giống hệt.
- Kỳ vọng dựng từ `git ls-tree`/`git show` trên `origin.git`, không chép tay nội dung.
- AC-3: hàm `dotBien(ten, chu)` thay đúng một đoạn của bản sửa về đường lọt cũ; `assert` đoạn được thay có mặt đúng một lần (không
  thì «PB39 đột biến không áp: <tên>»), chạy ca tương ứng trên bản đột biến và đòi thông điệp ghim riêng. Bảy đột biến: cây từ HEAD ·
  API_VERSION từ cây làm việc · app từ cây làm việc · overlay từ cây làm việc · bỏ lọc `*.env*` · fetch lỗi rơi về HEAD · MAIN từ
  `origin/main` cục bộ. Thông điệp sinh từ hàm kiểm dùng chung (`kiemDayKho`), để ca xanh và ca đột biến cùng một thước. Probe
  `_acceptance/<slug>/probes/ban-cu-do.sh` chạy cả tệp test với bản PB36 (`eb330d4cc`) và đòi đúng thông điệp «PB39 cây data-api khác
  main» — bản PB36 ở `--chay-kho` không fetch kho công khai, nên ca chạy khô chạy tới bước so cây thay vì chết vì môi trường.

## Lựa chọn đã cân

- **Cảnh báo hay từ chối khi HEAD ≠ main** (Hỏi-1): khuyến nghị cảnh báo — cây đẩy đã luôn là main, từ chối chỉ thêm bước tay.
- **Biến URL kho app hay insteadOf** (Hỏi-2): khuyến nghị insteadOf — script không đổi hành vi, và test chứng luôn đích mặc định.
- **git archive hay worktree tạm** cho mảnh app: git archive; worktree tạm cũng đúng nhưng nặng hơn, không thêm gì.

## Ngoài phạm vi

`--lan-dau`, mọi lần đẩy thật, đổi tên kho, đổi danh sách overlay hay luật lọc. Probe của PB36 (`lich-su.mjs`, `duong-day.mjs`)
vẫn chạy được: `--chay-kho` nay fetch `origin main`, nên lần chạy khô phản ánh main thay vì HEAD — đúng nghĩa của chạy khô.
