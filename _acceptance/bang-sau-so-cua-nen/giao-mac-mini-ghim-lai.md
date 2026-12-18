# Giao Mac mini — ghim lại hồ sơ «suite-scripts-vao-luot-cham» cho BT1 bảng sáu số của nền

Mạnh chọn ở phiên BT1 (2026-12-16): «Điều phối ghim lại»; duyệt đẩy nhánh ở phiên điều phối: «Đẩy nhánh BT1».

## Vì sao phải ghim, vì sao ở Mac mini

BT1 thêm bước «sáu số của nền (chỉ đo)» vào job `scripts` của `.github/workflows/ci-test.yml` và một dòng «miễn» vào
`_acceptance/suite-scripts-vao-luot-cham/ma-tran.json`. Bằng chứng của hồ sơ kia vì thế cũ: `pre-merge-check` báo
`evidence is stale — verified_commit 0d30befbb685`.

Lượt ghim trên máy dev (MacBook Pro, `repin-20261216T045503Z-87732`, đỉnh 8e235a12) đỏ, không ghim gì:
6/7 phép đo của hồ sơ cần cây worktree và container `one-invest-db` của máy thu nên tự bỏ qua; bộ giao diện app đỏ vì
chạy thiếu danh sách bỏ qua của CI. Vết lượt đỏ ở commit 70f98ff4a9. Hồ sơ chỉ ghim được trên máy thu.

## Việc (dưới khoá `s4`)

1. Lấy nhánh vào worktree riêng, không chạm checkout chính:
   ```bash
   cd ~/dev/onehub-invest
   git fetch origin feat/bang-sau-so-cua-nen main
   git worktree add .claude/worktrees/bt1-ghim feat/bang-sau-so-cua-nen
   cd .claude/worktrees/bt1-ghim
   git rev-parse HEAD        # phải bắt đầu 70f98ff4a9 (hoặc mới hơn nếu điều phối đẩy thêm)
   ```
   Chép `.env` theo `.worktreeinclude`; `npm ci` ở `app`, `agent`, `pipeline`, `data-api`.
2. Gộp `origin/main` vào nhánh (merge, không rebase). Điều phối đã thử: không xung đột.
3. Xin khoá `s4` theo lệ của giám sát (ước 60 phút).
4. Ghim lại (`AG` = gốc acceptance-gate-kit v2.38.0 trên máy này; phiên bản khác thì dừng và báo):
   ```bash
   CLAUDE_PLUGIN_ROOT="$AG/feature-loop" node "$AG/feature-loop/scripts/repin-lane.mjs" --root . --ag-root "$AG" \
     --slug suite-scripts-vao-luot-cham \
     --reason "BT1 bảng sáu số của nền thêm bước chỉ đo vào job scripts và một dòng miễn vào ma trận" --write
   ```
   Thoát 0 mới đi tiếp. Thoát 1: KHÔNG sửa mã hay hồ sơ cho khớp; commit vết `repin-do` trong `run-log.jsonl`, nhả
   `s4`, báo lại phép đo nào đỏ và vì sao.
5. Kiểm: `bash scripts/pre-merge-check.sh --base origin/main` → 0 vi phạm. Nếu hồ sơ của chính BT1
   (`bang-sau-so-cua-nen`) bị báo cũ do gộp main, dừng và báo — đừng tự chấm lại.
6. Nhả `s4`. Commit dòng ghim + bằng chứng của hồ sơ kia lên nhánh, đẩy không force.

## Không làm

Không gộp vào `main`, không mở PR, không sửa mã. Không đưa tên nguồn thật, mã tin, tên hay số điện thoại vào commit,
kênh hay báo cáo — chỉ mã `S0x` và con số.

## Báo lại

Sha đầu nhánh sau khi đẩy · mã thoát lượt ghim và bảy phép đo xanh/đỏ · kết quả `pre-merge-check` · số phút máy.
