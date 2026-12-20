# HT65 nâng kit Delivery Loop 3.10.0 — thiết kế (20/12/2026)

Hồ sơ: `_acceptance/nang-kit-delivery-loop-3-9-0/` · hàng HT65 · hạng T3 (`.claude/settings.json` thuộc `t3_paths`).
Căn cứ: ROADMAP §3 mục 80 (bảng bước (b), bước 4), bản phân tích ở kho tri thức
`onehub-invest-tri-thuc:wiki/chu-de/nang-kit-delivery-loop.md#ded061ad3cb65bd3631e4b48de13b4465acae363`.

## 1. Việc này là gì

Kho đang chạy bộ kit nghiệm thu cũ `acceptance-gate-kit` 2.37.0. Kho kit cũ đã lưu trữ, đóng băng ở 2.39, nên lỗi gặp trên
2.37.0 không còn đường vá. Vòng này đổi kho sang sáu gói Delivery Loop 3.10.0 (`acceptance-gate`, `feature-loop`,
`diagram-design`, `dispatch`, `roadmap`, `knowledge`) để đợt MSD mở trên kit mới và hưởng các khoá hai máy (máy chấm phụ,
ghim lại theo diff, ghim lại chỉ đầu hàng gộp).

Vòng không đổi sản phẩm, dữ liệu, quyền hay hook nào của kho. Nó đổi năm chỗ mà kho đọc kit:

| # | Chỗ | Hôm nay | Sau vòng |
|---|---|---|---|
| 1 | `.claude/settings.json` | chợ `acceptance-gate-kit`, năm gói bật | chợ `delivery-loop`, sáu gói bật; sáu gói chợ cũ tắt đích danh; chợ cũ bỏ khỏi `extraKnownMarketplaces` |
| 2 | Lớp chép CI (`scripts/`, `lib/`, `skills/acceptance/references/`) | trùng byte 2.37.0 | trùng byte 3.10.0: 20 tệp chép lại, 4 tệp mới (`so-khoa.cjs`, `doc-ci-trang-thai.cjs`, `ho-goi.cjs`, `tro-ly-quyet-dinh.cjs`) |
| 3 | 32 lệnh trong `_acceptance/config.yaml` | gọi `…/marketplaces/acceptance-gate-kit/feature-loop/scripts/resolve-plugin.mjs` | gọi `…/marketplaces/delivery-loop/plugins/feature-loop/scripts/resolve-plugin.mjs`; phần còn lại của mỗi lệnh giữ nguyên |
| 4 | Script của kho trỏ kit cũ | 6 tệp (`check-lo-trinh.sh`, `design-floor-vung.test.mjs`, `don-hex-tho.test.mjs`, `ui-standards/acceptance.mjs`, `glossary/acceptance.mjs`, `design-floor/test-helpers.mjs`) | trỏ bố cục 3.10.0; nghĩa phép đo giữ nguyên |
| 5 | Tên lệnh cũ trong tài liệu sống | `AGENTS.md`, ROADMAP §0, ghi chú đầu `lo-trinh.json` nhắc `/acceptance-gate:cat-luot`, plugin `dieu-phoi` | tên mới `/acceptance-gate:scope-slice`, `dispatch`, `roadmap`, `knowledge`; tài liệu lịch sử giữ nguyên chữ |

Đo trước khi thiết kế (20/12, bản nháp chép 3.9.0 lên đầu nhánh): `pre-merge-check.sh --base origin/main` của 3.9.0 chạy
trọn 580 hồ sơ, thoát 0 `clean`, không VIOLATION. `chuyen-kho.mjs` của kit trên nhánh chưa đổi: K1, K2, K4, K5 chưa đạt, K3
đạt (CI không kéo kit), K6 chưa đo.

## 2. Phương án

**Chép, không sửa.** Mọi tệp kit chép lại nguyên byte từ `~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0/`
theo khối `INIT-CI-COPY-LIST` của `commands/acceptance-init.md` 3.10.0, bỏ các tệp mang nhãn `[only-if-declared: tin_hieu]`
vì kho không khai `tin_hieu`. Lỗi của kit gặp trong vòng thì gửi về kho `delivery-loop`, không vá trong kho này.

**Đổi đường, không đổi nghĩa.** Lệnh kiểm trong `_acceptance/config.yaml` và script của kho chỉ đổi đoạn đường tới kit. Phép
thử: thay đúng một chuỗi đường cũ bằng chuỗi đường mới trên bản nền thì ra đúng bản nhánh. Hồ sơ đã ký dùng các lệnh ấy
sẽ đo ra cũ và được ghim lại ở bước 6 (một làn), không đổi `expected` nào.

**Hai hồ sơ hứa chính nội dung chợ cũ.** `bat-dieu-phoi-cap-du-an` (E1–E3: «settings.json = nền 0103d246 + đúng khoá
`dieu-phoi@acceptance-gate-kit`», «gói có trong manifest chợ `acceptance-gate-kit`») và `lo-trinh-2310` (E1 bước 1:
«bật `road-map@acceptance-gate-kit`») hứa một trạng thái mà vòng này cố ý chấm dứt. Khuyến nghị: các eval ấy khai
`status: not-run` cùng `superseded_by: nang-kit-delivery-loop-3-9-0#AC-1` theo cơ chế «thay bởi hồ sơ đã ký» của kit; với
`lo-trinh-2310`, bước 1 của `check-lo-trinh.sh` đổi tên khoá gói sang `roadmap@delivery-loop` (cùng lời hứa «gói lộ trình
bật ở cấp kho»). Đây là sửa `evals.yaml` của hồ sơ đã ký nên là câu hỏi cho Mạnh ở Cổng Phạm vi (Hỏi-2).

**Thứ tự với bước 5.** Lệnh của AC-3 và AC-4 gọi bộ giải ở bố cục mới, nên máy chấm phải có chợ `delivery-loop`. Khuyến
nghị: Mạnh chạy bước 5 (cài sáu gói ở phạm vi kho trên Mac mini và M5) sau Cổng 1.5 và sau khi mã viết xong, TRƯỚC lượt
chấm S4 trên M5; worktree chấm trên M5 vẫn có `settings.local.json` chặn gói `@delivery-loop` để vòng chạy bằng 2.37.0.
Lệnh cài soạn sẵn trong `docs/plan/nang-kit-3-9-0.md` (Hỏi-3).

**Danh sách bước 6.** `docs/plan/nang-kit-3-9-0.md` ghi bảng hồ sơ đã ký đo ra cũ vì vòng này, đo bằng lệnh tái lập được
trên đầu nhánh (lưới 3.10.0 theo `stale_scope: paths`, cộng hồ sơ có eval dùng khoá lệnh đổi đường). Bước 6 ghim lại các hồ
sơ ấy một làn trên M5 sau khi gộp; vòng này không ghim lại hồ sơ nào khác ngoài chính nó.

**Sửa sau Cổng Phạm vi (20/12, Mạnh «Nhận cả gói»).** Soát theo north star của kit (đích là gộp được, giờ máy và lượt
gọi người sau chữ ký tính vào vòng) đổi ba chỗ ở trên:

- Hai hồ sơ hứa chợ cũ: `bat-dieu-phoi-cap-du-an` có bốn eval chạy chung một lệnh (`bdp_settings`), nên thay cả bốn, không
  chỉ E1–E3. `lo-trinh-2310` có bảy eval chạy chung lệnh `lo_trinh_static`, lệnh ấy vẫn thoát 0 sau khi bước 1 của
  `check-lo-trinh.sh` đổi khoá gói, nên `evals.yaml` của nó giữ nguyên, chỉ thêm một dòng sổ (dòng `ok` của E1 nay in
  `roadmap@delivery-loop`, nghĩa «gói lộ trình bật ở cấp kho» giữ nguyên).
- Bước 6 không ghim lại hàng loạt. 111 hồ sơ (107 đã ký) dùng khoá lệnh đổi đường; lưới 3.10.0 có `--base` chỉ xét lại hồ sơ
  mà PR chạm. Bảng ở `docs/plan/nang-kit-3-9-0.md` là hồ sơ tra cứu; mỗi hồ sơ trong bảng ghim lại khi lưới trước-gộp của
  một PR sau gọi tên nó. Riêng hai hồ sơ mà PR này sửa `evals.yaml` (`can-cung-tieu-chi-gom-tin-suy-ra`,
  `bat-dieu-phoi-cap-du-an`) ghim lại trong PR, một làn trên M5 sau chữ ký Cổng Bằng chứng (con trỏ thay thế chỉ được nhận
  khi hồ sơ thay đã có chữ ký người).
- Bước 5 chạy cùng lượt Cổng 1.5, trước khi viết mã.

Bảng eval cũ → tiêu chí mới (bộ đọc của kit đòi hồ sơ thay tự nêu từng thẻ):

| Eval cũ | Lời hứa cũ | Thay bởi |
|---|---|---|
| bat-dieu-phoi-cap-du-an/E1 | settings.json = nền 0103d246 + khoá `dieu-phoi@acceptance-gate-kit` | nang-kit-delivery-loop-3-9-0#AC-1 |
| bat-dieu-phoi-cap-du-an/E2 | gói `dieu-phoi` có trong manifest chợ `acceptance-gate-kit` | nang-kit-delivery-loop-3-9-0#AC-1 |
| bat-dieu-phoi-cap-du-an/E3 | tệp đổi ngoài hồ sơ ⊆ settings.json, config.yaml | nang-kit-delivery-loop-3-9-0#AC-1 |
| bat-dieu-phoi-cap-du-an/E4 | bảy bản phá của cùng probe đỏ | nang-kit-delivery-loop-3-9-0#AC-1 |

**Tài liệu lịch sử giữ chữ.** ROADMAP §3 các mục đã chốt, `docs/research/**`, `docs/plan/nang-kit-2-34-0.md`, gói đợt
`dot0-cam-mau` kể lại việc đã xảy ra bằng tên lệnh lúc ấy; đổi chữ là viết lại lịch sử. Các chỗ này vào danh sách «lịch sử,
giữ nguyên» của hồ sơ, eval K5 so phần còn lại với danh sách ấy.

## 3. Không làm trong vòng này

- Đổi khoá config sang tên tiếng Anh của 3.4.0 (`ngoai_n_tu_dinh_tuyen` → `route_out_of_contract`, `do_san_tren_nen` →
  `red_on_base`): tên cũ vẫn được đọc, kèm cờ vàng; vòng này chấm bằng 2.37.0, mà 2.37.0 chỉ đọc tên cũ.
- Bật các khoá mới (`may_phu`, `repin_scope: diff`, `ghim_lai_chi_dau_hang_gop`, `suites_from_ci`): bước 8, mỗi khoá có số
  đo trước và sau.
- Ghim lại hồ sơ đo ra cũ (bước 6), mở đợt MSD (bước 7), gói đợt MSD và LUAT của nó.
- Cài gói trên máy (bước 5): Mạnh chạy; vòng chỉ soạn lệnh và lệnh kiểm.
- Bộ nhớ của phiên, `.claude/settings.local.json` (gitignored): gỡ dòng chặn là việc sau gộp, ghi trong checklist.

## 4. Rủi ro

- Lưới 3.10.0 chặt hơn (PR chạm `t3_paths` phải kèm hồ sơ chấm thật; luật xét lại C8). Đo trước cho thấy kho sạch; CI của
  PR này là phép đo thật.
- Mở phiên ở kho sau gộp mà máy chưa cài gói thì phiên mất cả hai bộ kit. Vì vậy bước 5 phải xong trên cả hai máy trước khi
  gộp (lời Mạnh 19/12, mục 80).
- Lỗi đã biết còn mở ở 3.10.0 (bản phân tích mục 3.2): mang kết quả sang với `expected_exit` khác 0, máy chấm phụ mất `.env`,
  `suites_from_ci` có thể ngược. Không khoá nào trong số ấy được bật ở vòng này.

## Đặc tả UX

Bỏ: vòng không chạm giao diện (sổ quyết định ghi dòng «bỏ đặc-tả-UX»).
