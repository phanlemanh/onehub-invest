# BT22 thước vòng phút — lời giao cho Mac mini

Ghi 2026-12-16. Nhánh `feat/thuoc-vong-phut` đã lên origin ở đầu **06dcfe8fd9c2236e3eea972083032e8995dca2ea** (Mạnh cho đẩy nhánh,
nguyên văn «Đẩy nhánh», gõ ở phiên điều phối 2026-12-16; lời không phủ mở PR). Sổ quyết định: `d-20261216T032348Z-14`.

Vì sao Mac mini: lượt chấm máy chạy 9 bộ kiểm của kho, các bộ này tự dựng DB bằng `db/db-thu.sh --chay` — máy đã viết mã cấm đường
ấy (DB chung cũ 7 tuần); E8 và bảng phủ ca cần DB máy thu, luật 6 không cho chép DB máy thu ra khỏi đường Mac mini → M5.

## Việc 1 — lượt chấm S4 dưới khoá `s4`

Xin khoá `s4` theo lệ của giám sát, chạy, nhả khi verdict đã ghi. Nhánh `main` cục bộ có thể cũ: luôn khai mốc so tường minh
`--diff-base 143168fb4e` (merge-base của vòng). Không có cờ đó thì `s4-args` lấy mốc cũ và lôi cả PR khác vào vùng vật.

E1–E7 chạy trên cụm dùng một lần (`--chay-trong`), không đụng DB máy thu. E8 cần DB máy thu.

## Việc 2 — hai ô chờ có tên

| Ô | Lệnh | Đạt khi |
|---|---|---|
| E8 thước máy thu | `node scripts/thuoc-vong-phut/that.mjs` | thoát 0, dòng cuối «E8 ĐẠT». Chiều đỏ: `--so-ngay 0` → «thiếu ngày trọn»; `--doi-chung-nhan` → «không nhãn nào khớp». Thoát 2 «chờ máy thu» = không phải DB máy thu đang chạy |
| Đếm bảng phủ ca | `bang-phu-ca.sql` (lệnh ở đầu tệp) | in đủ (chiều, giá trị, số tin) cho 7 ngày trọn; dán số vào design §5 thay ô «chờ đo trên máy thu» |

Cả hai chỉ đọc, chỉ in số đếm và mã S03. Không dán đầu ra nào có mã tin, mã bài, tên hay SĐT lên kênh.

## Khối lệnh (dán ở Mac mini, gốc là worktree mới)

```bash
git -C ~/dev/onehub-invest fetch origin feat/thuoc-vong-phut
git -C ~/dev/onehub-invest worktree add .claude/worktrees/bt22-cham origin/feat/thuoc-vong-phut
cd ~/dev/onehub-invest/.claude/worktrees/bt22-cham
test "$(git rev-parse HEAD)" = 06dcfe8fd9c2236e3eea972083032e8995dca2ea && echo "dau nhanh dung"
(cd app && npm ci) && (cd pipeline && npm ci) && (cd agent && npm ci)

# Ô chờ 1 — E8 trên DB máy thu (chỉ đọc)
node scripts/thuoc-vong-phut/that.mjs; echo "E8 thoat=$?"
node scripts/thuoc-vong-phut/that.mjs --so-ngay 0; echo "E8 chieu do thoat=$? (can 1, «thieu ngay tron»)"
node scripts/thuoc-vong-phut/that.mjs --doi-chung-nhan; echo "E8 chieu do thoat=$? (can 1, «khong nhan nao khop»)"

# Ô chờ 2 — đếm bảng phủ ca (chỉ đọc)
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -At -F ' | ' < _acceptance/thuoc-vong-phut/bang-phu-ca.sql

# Lượt chấm S4 (sau khi xin khoá s4)
W="$(node ~/dev/acceptance-gate-kit-v2.38.0/feature-loop/scripts/resolve-plugin.mjs --plugin feature-loop --require workflows/acceptance-verify.js)/workflows"
node "$W/../scripts/s4-args.mjs" --slug thuoc-vong-phut --root "$PWD" --diff-base 143168fb4e --out _acceptance/thuoc-vong-phut/s4-args.json
# rồi /feature-loop:feature-loop thuoc-vong-phut (hồ sơ đang «đã viết mã» → vào S4), Workflow acceptance-verify.js bằng scriptPath
```
