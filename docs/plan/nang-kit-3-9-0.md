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

## Sau gộp

Chạy sau khi PR HT65 gộp vào `main` và checkout chính đã kéo `main` (`.claude/settings.json` của kho bật sáu gói `@delivery-loop`,
tắt đích danh sáu gói `@acceptance-gate-kit`).

1. **Mac mini — gỡ dòng chặn.** Bỏ sáu dòng `"<gói>@delivery-loop": false` khỏi `~/dev/onehub-invest/.claude/settings.local.json`
   (dòng chặn đặt ở bước 0 ngày 17/12), và khỏi `.claude/settings.local.json` của mọi worktree còn mang chúng. Lệnh tìm (chỉ đọc):

   ```bash
   grep -l '@delivery-loop": false' ~/dev/onehub-invest/.claude/settings.local.json ~/dev/onehub-invest/.claude/worktrees/*/.claude/settings.local.json 2>/dev/null
   ```

   Mỗi tệp lệnh in ra: mở tệp, xoá đúng sáu dòng ấy (giữ các dòng khác). Tệp này bị gitignore, không vào commit nào.
2. **M5 — không gỡ gì.** Sáu gói cài ở phạm vi người dùng và tắt ở phạm vi người dùng; phạm vi kho của onehub-invest bật lại
   chúng khi worktree chấm kéo `main` mới. Các kho khác trên M5 vẫn tắt.
3. **Kiểm trên mỗi máy** — phiên Claude Code mới mở ở checkout chính (Mac mini) hay worktree chấm (M5):

   ```bash
   node ~/dev/delivery-loop/plugins/acceptance-gate/scripts/kiem-ban-cai.mjs --may --ref v3.10.0 --root ~/dev/delivery-loop
   ```

   ```bash
   node ~/.claude/plugins/marketplaces/delivery-loop/migration/chuyen-kho/chuyen-kho.mjs --kho ~/dev/onehub-invest --phien
   ```

   ```bash
   ssh -i ~/.ssh/id_ed25519_m5 -o IdentitiesOnly=yes manhphan@10.77.77.2 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; node ~/.claude/plugins/marketplaces/delivery-loop/plugins/acceptance-gate/scripts/kiem-ban-cai.mjs --may --ref v3.10.0 --root ~/.claude/plugins/marketplaces/delivery-loop && node ~/.claude/plugins/marketplaces/delivery-loop/migration/chuyen-kho/chuyen-kho.mjs --kho ~/dev/onehub-invest --phien'
   ```

   Đạt khi `kiem-ban-cai` in `TỔNG KẾT: ĐẠT` với sáu gói 3.10.0 và `chuyen-kho` in `K6: ĐẠT` (phiên nạp đủ sáu gói mới, không
   gói cũ nào) cùng `KẾT: ĐẠT`.
4. **Bỏ ép `--ag-root`.** Vòng sau không còn ép `--ag-root …/acceptance-gate-kit/acceptance-gate/2.37.0` (cách tránh lỗi HT41
   của kit cũ): `resolve-plugin.mjs` bố cục mới chọn đúng gói 3.10.0.
5. **Hồ sơ trong bảng «Hồ sơ dùng đường kit cũ»** chỉ ghim lại khi lưới trước-gộp của một PR sau gọi tên chúng (bước 6).

## Bước 8 — bật dần khoá mới

Phán của giám sát 20/12, xếp theo thước north star của kit: số lần gọi người trên mỗi kết quả gộp trước, rồi thời gian
ký → gộp, rồi giờ máy. Mỗi khoá một PR, có số đo trước và sau; khoá sau chỉ bật khi khoá trước đã có số sau.

| Thứ tự | Khoá | Bật khi | Thước đo |
|---|---|---|---|
| 1 | `ghim_lai_chi_dau_hang_gop` | lúc mở đợt MSD, sau khi lỗi «dãy vừa gộp» của kit có cách gỡ | số lượt ghim lại mỗi PR gộp |
| 2 | `pre_push_premerge` | sau khoá 1 | số PR đỏ lưới trên CI mà máy đã thấy được trước khi đẩy |
| 3 | `tep_chu_ho_so` | sau khoá 2 | số lượt ghim lại do PR chỉ sửa tệp chữ của hồ sơ |
| 4 | `repin_scope: diff` | sau khoá 3 | phút mỗi làn ghim lại |
| 5 | `suites_after_evals`, `eval_blank_env`, `chay_rieng`, `suite_long_running` | đo phút từng suite trước, rồi bật từng khoá | phút ký → gộp, số làn đỏ vì môi trường |
| cuối | đổi tên hai khoá đổi tên ở 3.x | ghi cả hai tên cùng giá trị, một nhịp sau bỏ tên cũ | lưới không còn báo tên cũ |

**Khoá 1 bật 20/12** (lời Mạnh «Bật các khoá bước 8 theo bảng», chuyển qua phiên HT65; giám sát phán): ghi trong gói đợt
`docs/plan/dot/msd-nam-vong/dieu-phoi.config.json` và thư mục đợt đang nháp. Lỗ «dãy vừa gộp» chưa được kit vá ở 3.10.0
(`lich.mjs`: bên cấp `xetGhimDauHang` cho qua hồ sơ đã gộp, bên xin `xetXinGhimLai` không xét); cách gỡ tay khai ở
`LUAT-rieng.md` của đợt: xin merge trước rồi xin ghim lại. **Số trước** (đợt dot0-cam-mau, 23/10–20/12, commit `repin(`
trong nhánh của mỗi PR gộp vào main): 232 lượt trên 417 PR = 0,56 lượt mỗi PR; 143 PR có ít nhất một lượt. Lệnh đo:
`git log --first-parent --merges --since=2026-10-23 --until=2026-12-20T23:59 --format=%H origin/main`, rồi với mỗi
merge đếm `git log --format=%s <m>^1..<m>^2 | grep -c '^repin('`. Số sau: đo cùng lệnh trên các PR gộp trong đợt MSD.

**Máy phụ M5 bật 20/12** (lời Mạnh ở thẻ khởi tạo đợt `msd-nam-vong`: «bật may_phu (chấm s4 trên M5): có, cả ghim lại, đường
nền và s4»): gói đợt khai `may_phu` {M5, `loai`: ghim-lai, duong-nen, s4}, lệnh chuẩn bị `scripts/dung-worktree-cham.sh`.
Soát trước khi bật: hàm `soatMayPhu` của kit trả `thieu: []` (sau khi thêm `~/.local/bin` vào PATH của phiên ssh trên M5);
lệnh chuẩn bị chạy thử trên một worktree tạm của M5 thoát 0. **Số trước:** đợt `dot0-cam-mau` từ 24/11 tới 19/12 cấp 460
lượt khoá `s4`, tất cả trên Mac mini; 0 lượt qua khe phụ (đếm sự kiện `cap` trong `su-kien.jsonl`). **Số sau** đo bằng tỉ lệ
dòng run-log mang `may_chay` của M5 và số lượt `cap` vào khe `phu`. Giới hạn còn lại: eval song song chạm DB mà không khai
`chay_rieng` vẫn chạy trên Mac mini không qua khoá (luật đợt buộc khai; đề nghị cho kit ở `phanlemanh/delivery-loop#158`).
**Commit kết quả trên M5 không qua hook git-secrets — Mạnh chấp nhận** (gõ 20/12 khoảng 15:25Z, nguyên văn «Chấp nhận», trả lời
câu «Commit kết quả trên M5 không qua hook git-secrets: chấp nhận, hay tắt máy phụ?»). Kit không dùng `--no-verify` và không sửa
hook; commit kết quả trên M5 tạo bằng `git commit-tree`, nên hook không chạy. Commit ấy chỉ mang `_acceptance/` và tạo phẩm chấm,
Mac mini kéo về rồi mới đẩy lên GitHub (secret scanning + push protection). Ngoại lệ này chỉ phủ đường máy phụ của kit; mọi
commit khác trên M5 vẫn qua hook như AGENTS.md ghi.

**HT70 bật khoá kit cho đợt, 21/12** (thay luật «mỗi khoá một PR» ở đầu mục này). Mạnh gõ 2026-12-21T10:21:35Z ở phiên kit, nguyên
văn: «Duyệt nhóm A, B, C làm trong đợt MSD, bật tro_ly_quyet_dinh.mac_ky + 8 ngưỡng . Không bật feature_loop.suites_from_ci,
feature_loop.eval_blank_env, known_limits.thresholds, .due_days». Gom một lần sửa `_acceptance/config.yaml`, vì mỗi lần tệp ấy đổi
thì lượt chấm kế của mọi nhánh mất quyền mang kết quả sang.

| Khoá | Giá trị | Lùi |
|---|---|---|
| `feature_loop.suites_after_evals` · `duong_nen_doc_lai` · `pre_push_premerge` | `true` | xoá dòng |
| `feature_loop.repin_scope` | `diff` | `--tron-bo` cho một lượt, hay xoá dòng |
| `feature_loop.merge_on_signoff` | `true` (chỉ vòng ngoài đợt) | xoá dòng |
| `lo_trinh.chan` | `true` | thêm hàng vào `lo-trinh.json`, hay đổi `false` |
| `known_limits.ledger` | `_acceptance/so-gioi-han.tsv`, mở bằng dòng đầu cột, chưa nạp giới hạn của hồ sơ cũ | xoá khối |
| `production.nhanh` | `main` (căn cứ `docs/ops/runtime-map.md`) | xoá khối |
| `tro_ly_quyet_dinh.mac_ky` và tám ngưỡng | mặc định của kit; `nguoi_quyet` là Mạnh; `khong_bao_gio` là 35 vùng mã | `mac_ky: false` |
| `route_out_of_contract`, `red_on_base` | tên mới của `ngoai_n_tu_dinh_tuyen`, `do_san_tren_nen`, giữ `true` | — |

Hai điều còn thiếu của mặc-ký, chấp nhận lúc bật: kit 3.10.0 chưa coi `**/*.sql` là chồng `db/**` (nên `khong_bao_gio` viết bằng
tiền tố thư mục), và dòng sổ máy mặc-ký vẫn mang `stage: gate1` như dòng của người (phân biệt bằng khoá `may`). Kho chưa có
`governance/autonomy.yaml`, nên phần chặn vùng chỉ dựa vào `khong_bao_gio`.

Chưa bật trong đợt này (mỗi khoá cần lời riêng hay số đo riêng): mọi khoá chạm quyền gộp,
`suites_from_ci`, `carry_inputs`. Mặc-ký (`tro_ly_quyet_dinh.mac_ky`), theo phán 20/12 trước lời duyệt 21/12, có đường mở: sửa hai lỗi kit còn ở
3.x (chồng vùng `db/**` với `**/*.sql`; dòng sổ máy mặc-ký mang `stage: gate1`), kho khai `governance/autonomy.yaml`, rồi Mạnh
ký nấc cho từng ô theo luật 7 (thang nấc 0–4).
