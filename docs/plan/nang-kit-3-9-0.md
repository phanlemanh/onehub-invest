# HT65 nâng kit Delivery Loop 3.10.0 — các bước ngoài mã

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

Đã chạy (20/12): Mạnh chạy hai khối dưới. Lệnh cài kéo chợ lên bản mới nhất, nên gói mới vào 3.10.0 (phát hành 19/12):
M5 đủ sáu gói 3.10.0 (`kiem-ban-cai --ref v3.10.0`: ĐẠT 6 bản ghi), Mac mini có `roadmap`, `knowledge` 3.10.0 còn
`acceptance-gate`, `feature-loop`, `dispatch` ở 3.9.0. Mạnh chốt đích 3.10.0 (dòng sổ d-20261220T043644Z-19); lớp chép CI của kho
trùng từng byte giữa 3.9.0 và 3.10.0 (khác duy nhất hai tệp `scripts/hop-thu/*` chỉ dùng khi kho khai `tin_hieu`).
Còn một lệnh trên Mac mini: nâng ba gói ấy (khối «Mac mini — nâng ba gói»).

### Mac mini (gõ ở Terminal của Mac mini)

```bash
claude plugin install roadmap@delivery-loop && claude plugin install knowledge@delivery-loop
```

```bash
git -C ~/dev/onehub-invest diff --exit-code .claude/settings.json && echo "settings.json của checkout chính nguyên byte"
```

### Mac mini — nâng ba gói lên 3.10.0

```bash
claude plugin update acceptance-gate@delivery-loop && claude plugin update feature-loop@delivery-loop && claude plugin update dispatch@delivery-loop
```

Lệnh kiểm `settings.json` hay lệnh nâng in gì khác dòng «nguyên byte» thì trả tệp về: `git -C ~/dev/onehub-invest restore .claude/settings.json`.

### M5 (gõ ở Terminal của Mac mini, chạy qua cầu Thunderbolt bằng khoá quản trị)

```bash
ssh -i ~/.ssh/id_ed25519_m5 -o IdentitiesOnly=yes manhphan@10.77.77.2 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; set -e; claude plugin marketplace add phanlemanh/delivery-loop; for p in acceptance-gate feature-loop diagram-design dispatch roadmap knowledge; do claude plugin install "$p@delivery-loop"; claude plugin disable "$p@delivery-loop" --scope user; done; git -C ~/dev/onehub-invest diff --exit-code .claude/settings.json && echo "settings.json của checkout chính nguyên byte"'
```

### Lệnh kiểm (máy chạy sau khi Mạnh báo xong, chỉ đọc)

```bash
node ~/dev/delivery-loop/plugins/acceptance-gate/scripts/kiem-ban-cai.mjs --may --ref v3.10.0 --root ~/dev/delivery-loop
```

```bash
ssh -i ~/.ssh/id_ed25519_m5 -o IdentitiesOnly=yes manhphan@10.77.77.2 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; git -C ~/.claude/plugins/marketplaces/delivery-loop fetch --tags origin && node ~/.claude/plugins/marketplaces/delivery-loop/plugins/acceptance-gate/scripts/kiem-ban-cai.mjs --may --ref v3.10.0 --root ~/.claude/plugins/marketplaces/delivery-loop'
```

Đạt khi dòng cuối mỗi máy là `TỔNG KẾT: ĐẠT …` và có bản ghi cho đủ sáu gói `@delivery-loop`. Bản clone của chợ trên máy là
bản nông, không mang thẻ; vì vậy Mac mini kiểm bằng bản clone đầy đủ `~/dev/delivery-loop`, còn M5 lấy thẻ trước khi kiểm.
Lệnh `chuyen-kho.mjs --phien` (K6: phiên thật nạp đủ sáu gói mới, không gói cũ nào) chỉ đo được khi `.claude/settings.json`
của kho đã đổi, nên nằm ở «Sau gộp».

## Hồ sơ dùng đường kit cũ

Hồ sơ đã ký (`signed-off` hay `machine-cleared`) có eval chạy một khoá lệnh mà HT65 đổi đường tới gói, chạy một trong sáu
script HT65 đổi đường (AC-5), hoặc có `evals.yaml` ở merge-base trỏ thẳng đường kit cũ. Lúc ghi (20/12) có 49 hồ sơ.

**Bước 6 không ghim lại hàng loạt: hồ sơ trong bảng chỉ ghim lại khi lưới trước-gộp của một PR sau gọi tên nó.** Lưới
chỉ xét lại hồ sơ có tệp nằm trong diff của PR; hồ sơ không bị gọi tên thì giữ bằng chứng cũ. PR HT65 tự ghim lại đúng hai
hồ sơ nó sửa `evals.yaml` (`can-cung-tieu-chi-gom-tin-suy-ra`, `bat-dieu-phoi-cap-du-an`), một làn M5 sau chữ ký Cổng Bằng chứng.

Lệnh đo (chạy ở gốc kho, chỉ đọc; in mỗi dòng một hồ sơ):

```text
LENH-DO-DUONG-CU
B=$(git merge-base HEAD origin/main)
RE=$(grep -E '^ +[a-z0-9_]+:.*(delivery-loop/plugins/feature-loop|check-lo-trinh\.sh|design-floor-vung\.test|don-hex-tho\.test|ui-standards/acceptance|glossary/acceptance|scripts/design-floor/)' _acceptance/config.yaml | sed -E 's/^ +([a-z0-9_]+):.*/\1/' | sort -u | paste -sd'|' -)
for c in $(grep -lE '^status: (signed-off|machine-cleared)' _acceptance/*/contract.md); do d=$(dirname "$c"); { grep -qE "cmd: +config:[a-z_.]+\.($RE) *$" "$d/evals.yaml" 2>/dev/null || git show "$B:$d/evals.yaml" 2>/dev/null | grep -q 'marketplaces/acceptance-gate-kit'; } && basename "$d"; done | sort
```

| Hồ sơ | Lý do |
|---|---|
| `anh-tren-the-gan-nhan` | lệnh config đổi đường |
| `can-cung-tieu-chi-gom-tin-suy-ra` | evals.yaml trỏ thẳng đường cũ |
| `can-cung-tieu-chi-toan-tap` | lệnh config đổi đường |
| `can-gia-tot-loc-xep-hang` | lệnh config đổi đường |
| `can-gia-tot-tren-invest` | lệnh config đổi đường |
| `che-tim-bi-danh-viewer` | lệnh config đổi đường |
| `compare-saved-trang-thai` | lệnh config đổi đường |
| `danh-ba-nguoi-tren-ops` | lệnh config đổi đường |
| `danh-sach-moi-gioi` | lệnh config đổi đường |
| `don-clone-tam-design-floor` | script đổi đường |
| `don-hex-tho` | lệnh config đổi đường, script đổi đường |
| `dung-m2-song-song` | script đổi đường |
| `gan-can-dinh-danh-duy-nhat` | lệnh config đổi đường |
| `gan-nhan-theo-nhom-s03` | lệnh config đổi đường |
| `ghep-anh-tren-the-gan-nhan` | lệnh config đổi đường |
| `gia-tot-theo-vi-tri-invest` | lệnh config đổi đường |
| `glossary-context` | script đổi đường |
| `hang-gia-tren-trang-tin` | lệnh config đổi đường |
| `ho-so-360-nguoi` | lệnh config đổi đường |
| `khoang-gia-m2-suy-ra` | lệnh config đổi đường |
| `lat-khai-o-can-gan` | lệnh config đổi đường |
| `lb-ac-1-map-files-mot-nguon` | script đổi đường |
| `listing-airdna-photos` | lệnh config đổi đường |
| `listing-detail-product-detail-5` | lệnh config đổi đường |
| `lo-trinh-2310` | script đổi đường |
| `m2-ac10-so-cap-co-dinh` | script đổi đường |
| `man-gan-nhan-mu` | lệnh config đổi đường |
| `media-canonical-reso` | lệnh config đổi đường |
| `nhan-du-an-thay-khu-do-thi-ops` | lệnh config đổi đường |
| `nhan-gia-va-luu-loi-mang` | lệnh config đổi đường |
| `noi-design-floor` | lệnh config đổi đường, script đổi đường |
| `ops-duyet-hop-hang-muc` | lệnh config đổi đường |
| `ops-duyet-nhip-va-chu` | lệnh config đổi đường |
| `ops-review-khung-hang-cho` | lệnh config đổi đường |
| `people-hien-so-goc` | lệnh config đổi đường |
| `portal-deals-airdna` | lệnh config đổi đường |
| `review-card-photos` | lệnh config đổi đường |
| `so-cuoc-goi-ai` | lệnh config đổi đường |
| `ten-du-an-tren-tin` | lệnh config đổi đường |
| `thang-bac-moi-b0-b5` | lệnh config đổi đường |
| `the-duyet-du-can-cu` | lệnh config đổi đường |
| `the-duyet-hien-nguoi-dang` | lệnh config đổi đường |
| `the-so-doc-gia-tri-song` | lệnh config đổi đường |
| `trang-chi-tiet-tin` | lệnh config đổi đường |
| `trang-chu-methodology` | lệnh config đổi đường |
| `trang-danh-ba-chi-doc` | lệnh config đổi đường |
| `trang-du-an-invest` | lệnh config đổi đường |
| `ui-standards-reui` | script đổi đường |
| `yield-dong-tien-von-vay` | lệnh config đổi đường |
