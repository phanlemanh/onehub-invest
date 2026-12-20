# HT65 nâng kit Delivery Loop 3.9.0 — các bước ngoài mã

Hồ sơ: `_acceptance/nang-kit-delivery-loop-3-9-0/` · ROADMAP §3 mục 80, bước 4–6 · design doc
`docs/superpowers/specs/2026-12-20-nang-kit-delivery-loop-3-9-0-design.md`.

Tệp này giữ những bước người chạy hay máy chạy ngoài mã của kho. Mục «Hồ sơ dùng đường kit cũ», «Sau gộp» và «Bước 8» thêm ở
lượt viết mã (S3) của HT65.

## Bước 5 — cài gói trên hai máy

Mạnh chạy, cùng lượt duyệt Cổng 1.5 (lời Mạnh 20/12 «Nhận cả gói», dòng sổ d-20261220T042906Z-18). Lệnh chỉ cài gói vào máy;
kho vẫn chạy 2.37.0 tới khi PR gộp, vì:

- Mac mini: `~/dev/onehub-invest/.claude/settings.local.json` đã có dòng chặn sáu gói `@delivery-loop` (giữ tới «Sau gộp»).
- M5: sáu gói cài ở phạm vi người dùng rồi tắt ngay ở phạm vi người dùng, nên repo nào trên M5 cũng chưa bật chúng. Sau gộp,
  `.claude/settings.json` của kho bật chúng cho riêng onehub-invest (phạm vi kho thắng phạm vi người dùng).

Đo trước (20/12): Mac mini đã có bốn gói 3.9.0 (`acceptance-gate`, `feature-loop`, `diagram-design`, `dispatch`), thiếu
`roadmap`, `knowledge`. M5 chưa có chợ `delivery-loop`.

### Mac mini (gõ ở Terminal của Mac mini)

```bash
claude plugin install roadmap@delivery-loop && claude plugin install knowledge@delivery-loop
```

```bash
git -C ~/dev/onehub-invest diff --exit-code .claude/settings.json && echo "settings.json của checkout chính nguyên byte"
```

Lệnh trên in gì khác dòng «nguyên byte» thì trả tệp về: `git -C ~/dev/onehub-invest restore .claude/settings.json`.

### M5 (gõ ở Terminal của Mac mini, chạy qua cầu Thunderbolt bằng khoá quản trị)

```bash
ssh -i ~/.ssh/id_ed25519_m5 -o IdentitiesOnly=yes manhphan@10.77.77.2 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; set -e; claude plugin marketplace add phanlemanh/delivery-loop; for p in acceptance-gate feature-loop diagram-design dispatch roadmap knowledge; do claude plugin install "$p@delivery-loop"; claude plugin disable "$p@delivery-loop" --scope user; done; git -C ~/dev/onehub-invest diff --exit-code .claude/settings.json && echo "settings.json của checkout chính nguyên byte"'
```

### Lệnh kiểm (máy chạy sau khi Mạnh báo xong, chỉ đọc)

```bash
node ~/dev/delivery-loop/plugins/acceptance-gate/scripts/kiem-ban-cai.mjs --may --ref v3.9.0 --root ~/dev/delivery-loop
```

```bash
ssh -i ~/.ssh/id_ed25519_m5 -o IdentitiesOnly=yes manhphan@10.77.77.2 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; git -C ~/.claude/plugins/marketplaces/delivery-loop fetch --tags origin && node ~/.claude/plugins/marketplaces/delivery-loop/plugins/acceptance-gate/scripts/kiem-ban-cai.mjs --may --ref v3.9.0 --root ~/.claude/plugins/marketplaces/delivery-loop'
```

Đạt khi dòng cuối mỗi máy là `TỔNG KẾT: ĐẠT …` và có bản ghi cho đủ sáu gói `@delivery-loop`. Bản clone của chợ trên máy là
bản nông, không mang thẻ; vì vậy Mac mini kiểm bằng bản clone đầy đủ `~/dev/delivery-loop`, còn M5 lấy thẻ trước khi kiểm.
Lệnh `chuyen-kho.mjs --phien` (K6: phiên thật nạp đủ sáu gói mới, không gói cũ nào) chỉ đo được khi `.claude/settings.json`
của kho đã đổi, nên nằm ở «Sau gộp».
