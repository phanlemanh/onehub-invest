---
schema_version: 1
feature: "Kho chạy trên sáu gói Delivery Loop 3.10.0 thay acceptance-gate-kit 2.37.0: .claude/settings.json khai chợ delivery-loop và tắt đích danh sáu gói chợ cũ, lớp chép CI trùng byte gói 3.10.0, mọi lệnh kiểm trong _acceptance/config.yaml và script trỏ bố cục mới, kèm bảng hồ sơ đã ký dùng đường kit cũ (ghim lại khi lưới trước-gộp gọi tên)"
slug: nang-kit-delivery-loop-3-9-0
owner: phanlemanh@gmail.com
risk_tier: T3      # .claude/settings.json nằm trong risk_tiers.t3_paths
surfaces: [cli, docs]
status: implemented
approved_by: Mạnh
approved_at: 2026-12-20
design_doc: docs/superpowers/specs/2026-12-20-nang-kit-delivery-loop-3-9-0-design.md
---

# Acceptance Contract: nang-kit-delivery-loop-3-9-0

## Context

Hàng HT65, đợt `nang-kit-2012`, ROADMAP §3 mục 80 bước 4. Cổng Đáng: lời Mạnh 17/12 «Duyệt chuyển ở ranh giới: gộp xong bốn
việc, đóng đợt, nâng kit, mở đợt MSD» và 19/12 «Chốt (b), giao giám sát làm theo bảng bước». Đợt `dot0-cam-mau` đã đóng
20/12, không đợt nào đang chạy.

Kho đổi từ `acceptance-gate-kit` 2.37.0 sang sáu gói `@delivery-loop` 3.10.0. Vòng chạy bằng kit 2.37.0 (đường ép tường
minh, tránh lỗi bộ giải HT41), chấm trên M5. Không đổi sản phẩm, dữ liệu, quyền hay hook.

Đo trước (20/12): lưới trước-gộp của 3.9.0 chạy trên kho thoát 0 `clean`; `chuyen-kho.mjs` báo K1, K2, K4, K5 chưa đạt.

## Criteria

- AC-1: Given `.claude/settings.json` ở đầu nhánh, When đọc bằng `chuyen-kho.mjs` của kit 3.10.0 và so với bản ở merge-base, Then K1, K2 và K3 đạt (chợ `delivery-loop` khai ở `extraKnownMarketplaces`, sáu gói `@delivery-loop` là `true`, sáu gói `@acceptance-gate-kit` là `false` đích danh, chợ `acceptance-gate-kit` không còn trong `extraKnownMarketplaces`), và bỏ hai khối `extraKnownMarketplaces`, `enabledPlugins` thì phần còn lại (`$schema`, `permissions`, `hooks`) trùng nền từng giá trị.
- AC-2: Given khối `INIT-CI-COPY-LIST` của `acceptance-gate` 3.10.0, When so từng tệp không mang nhãn `[only-if-declared: tin_hieu]` với tệp cùng đường trong kho, Then mọi tệp có mặt và trùng byte bản 3.10.0; `skills/acceptance/references/opportunity-template.md` trùng byte 3.10.0; không còn `lib/out-of-contract.js`.
- AC-3: Given `_acceptance/config.yaml`, When so với bản ở merge-base, Then không dòng nào còn chuỗi `marketplaces/acceptance-gate-kit` (cả trong `evals.yaml` của mọi hồ sơ), mỗi `evals.yaml` của hồ sơ đã ký mà nhánh chạm (ngoài hai hồ sơ của AC-7) chỉ đổi đúng chuỗi đường và có một dòng sổ `revisit` trỏ hồ sơ này, và thay đúng chuỗi `marketplaces/acceptance-gate-kit/feature-loop/` bằng `marketplaces/delivery-loop/plugins/feature-loop/` trên bản nền cho ra bản nhánh, trừ các khoá `ht65_*` mới của hồ sơ này.
- AC-4: Given máy chấm đã cài chợ `delivery-loop` (bước 5), When chạy một lệnh design gate của config (khoá `executors.design.gate` trên một tệp giao diện sạch) và thước kho `check-lo-trinh.sh static` bước 6, Then design gate thoát 0 qua bộ giải ở bố cục mới, và bước «bản chép kit» (bước 6) so với gói 3.10.0 không báo tệp nào lệch.
- AC-5: Given sáu script của kho từng trỏ kit cũ (`scripts/check-lo-trinh.sh`, `scripts/design-floor-vung.test.mjs`, `scripts/don-hex-tho.test.mjs`, `scripts/ui-standards/acceptance.mjs`, `scripts/glossary/acceptance.mjs`, `scripts/design-floor/test-helpers.mjs`), When quét `scripts/` và chạy `chuyen-kho.mjs`, Then K4 đạt, không tệp nào dưới `scripts/` còn chuỗi `acceptance-gate-kit` ngoài tệp chép của kit, và hai tệp test (`design-floor-vung.test.mjs`, `don-hex-tho.test.mjs`) xanh.
- AC-6: Given K5 của `chuyen-kho.mjs`, When chạy trên đầu nhánh, Then mọi chỗ còn nhắc tên lệnh hay skill cũ nằm trong danh sách «lịch sử, giữ nguyên» của hồ sơ (`_acceptance/nang-kit-delivery-loop-3-9-0/lich-su-giu-nguyen.txt`, mỗi dòng `tệp:dòng`), mọi dòng danh sách thuộc tập lịch sử đã khai (`docs/research/**`, `docs/plan/nang-kit-2-34-0.md`, `docs/plan/dot/dot0-cam-mau/**`, ROADMAP §3), và `AGENTS.md`, ROADMAP §0, trường `ghi_chu` đầu `docs/plan/lo-trinh.json` dùng tên mới.
- AC-7: Given hai hồ sơ đã ký hứa nội dung chợ cũ (`bat-dieu-phoi-cap-du-an` E1–E4 chạy chung lệnh `bdp_settings`, `lo-trinh-2310` E1–E7 chạy chung lệnh `lo_trinh_static`) và lời Mạnh 20/12 «Nhận cả gói» (dòng sổ d-20261220T042906Z-15), When đọc `evals.yaml` và `decisions.jsonl` của chúng, Then cả bốn eval E1–E4 của `bat-dieu-phoi-cap-du-an` khai `status: not-run` cùng `superseded_by: nang-kit-delivery-loop-3-9-0#AC-1` và design doc của hồ sơ này nêu bốn thẻ `bat-dieu-phoi-cap-du-an/E1`…`/E4`; `evals.yaml` của `lo-trinh-2310` trùng byte merge-base và lệnh `lo_trinh_static` trên đầu nhánh không có dòng đỏ mới (dòng đỏ chỉ được là hai dòng răng phủ rc=0, phủ đủ mã, đỏ vì cảnh báo — đã đỏ ở merge-base 800f68e, dòng sổ d-20261220T045809Z-21); mỗi hồ sơ có một dòng sổ `revisit` trỏ hồ sơ này.
- AC-8: Given đầu nhánh, When chạy `bash scripts/pre-merge-check.sh . --base origin/main` (bản 3.10.0 đã chép) và `node scripts/product-map.mjs --root . --check`, Then lưới không in VIOLATION nào ngoài hồ sơ của chính vòng (lúc chấm hồ sơ này chưa ký, nên dòng của nó chỉ được là thiếu chữ ký hay verdict; hai hồ sơ PR sửa `evals.yaml` — `can-cung-tieu-chi-gom-tin-suy-ra`, `bat-dieu-phoi-cap-du-an` — báo bằng chứng cũ và cũng tính là của chính vòng, làn ghim lại sau chữ ký gỡ chúng, dòng sổ d-20261220T042906Z-16), và bản đồ báo khớp cả hai tệp. Sau chữ ký Cổng Bằng chứng, CI của PR chạy cùng lưới và phải ra `pre-merge-check: clean`.
- AC-9: Given `docs/plan/nang-kit-3-9-0.md`, When chạy lệnh đo ghi trong mục «Hồ sơ dùng đường kit cũ», Then tập hồ sơ lệnh in trùng tập hồ sơ trong bảng của mục ấy, mỗi hồ sơ trong bảng ghi lý do, và mục nói rõ bước 6 không ghim lại hàng loạt: hồ sơ trong bảng chỉ ghim lại khi lưới trước-gộp của một PR sau gọi tên nó (lời Mạnh 20/12, dòng sổ d-20261220T042906Z-17). Lệnh đo là tập hồ sơ đã ký có eval dùng một khoá lệnh đổi đường (AC-3) hay chạy một script đổi đường (AC-5).
- AC-10: Given `docs/plan/nang-kit-3-9-0.md`, When người ký đọc mục «Bước 5» và «Sau gộp», Then có lệnh cài sáu gói cho từng máy (Mac mini, M5) kèm lệnh kiểm `kiem-ban-cai.mjs --may --ref v3.10.0` và `chuyen-kho.mjs --phien`, cách trả `.claude/settings.json` của checkout chính về đúng byte sau lệnh cài, và bước gỡ dòng chặn `@delivery-loop` trong `settings.local.json` sau khi gộp (judgment).

## Coverage

Trục là năm chỗ kho đọc kit (bảng mục 1 của design doc) × «đo bằng gì»:

| Chỗ | Đo nội dung | Đo chạy được | Đo không lan |
|---|---|---|---|
| settings.json | AC-1 (K1, K2) | AC-10 (K6 sau bước 5, ngoài lượt chấm) | AC-1 (phần còn lại trùng nền) |
| tệp chép CI | AC-2 | AC-8 (lưới chạy trọn kho) | AC-2 (opportunity-template, `.js` cũ) |
| lệnh config | AC-3 | AC-4 | AC-3 (phép thử thay chuỗi) |
| script kho | AC-5 (K4) | AC-5 (hai tệp test), AC-4 (check-lo-trinh bước 6) | — |
| tên lệnh trong tài liệu | AC-6 (K5) | — | AC-6 (danh sách lịch sử) |
| hồ sơ đã ký | AC-7 | AC-8 | AC-9 (bảng hồ sơ dùng đường cũ) |

K3 (CI không kéo kit) đo ở AC-1 cùng K1, K2.
`[GIẢ ĐỊNH]` K6 chỉ đo được sau bước 5 trên từng máy; nó nằm ở AC-10 dưới dạng lệnh kiểm, kết quả Mạnh gửi trước gộp.

## Đường đo

Mỗi thước của ngưỡng trong `opportunity.md` một dòng: số đọc từ đâu · AC nào bảo đảm.

- K1–K5 của `chuyen-kho.mjs` 3.10.0 đạt trên đầu nhánh · dòng K của lệnh `chuyen-kho.mjs --kho .` · AC-1 (K1–K3), AC-5 (K4), AC-6 (K5).
- Tệp chép CI trùng byte 3.10.0 · phép so từng tệp với khối `INIT-CI-COPY-LIST` · AC-2.
- `pre-merge-check.sh --base origin/main` sạch · dòng cuối của lưới bản 3.10.0 · AC-8.
- `product-map.mjs --check` khớp · mã thoát và dòng in của lệnh · AC-8.
- Bảng hồ sơ dùng đường kit cũ có trong hồ sơ · `docs/plan/nang-kit-3-9-0.md` mục «Hồ sơ dùng đường kit cũ» · AC-9.

## Out of scope

- Đổi khoá config sang tên tiếng Anh của 3.4.0.
- Bật khoá mới của 3.x (`may_phu`, `repin_scope: diff`, `ghim_lai_chi_dau_hang_gop`, `suites_from_ci`) — bước 8.
- Ghim lại hàng loạt các hồ sơ trong bảng của AC-9 — bỏ hẳn (lời Mạnh 20/12): mỗi hồ sơ ghim lại khi lưới của PR sau gọi tên nó. Riêng hai hồ sơ mà PR này sửa `evals.yaml` (`can-cung-tieu-chi-gom-tin-suy-ra`, `bat-dieu-phoi-cap-du-an`) ghim lại trong PR, một làn trên M5 sau chữ ký Cổng Bằng chứng.
- Mở đợt MSD, gói đợt và LUAT của nó — bước 7.
- Chạy lệnh cài gói trên máy — bước 5, Mạnh chạy.
- Sửa tài liệu lịch sử (ROADMAP §3 các mục đã chốt, `docs/research/**`, kế hoạch 2.34.0, gói đợt `dot0-cam-mau`).

## Ngân sách

Một lượt chấm S4 trên M5, tối đa 3 round. Suite của kho chạy theo `suite-neu-doi` (vùng đổi gồm `scripts/**`, `lib/**`).

## Hỏi ở Cổng Phạm vi

- **Hỏi-1.** Đổi đường lệnh kiểm mà hồ sơ đã ký trỏ tới (32 lệnh trong `_acceptance/config.yaml`, gồm 11 khoá `*_design_gate`
  và 17 khoá `*_gate` dùng bởi các hồ sơ giao diện; lệnh viết thẳng trong `can-cung-tieu-chi-gom-tin-suy-ra/evals.yaml`; đường kit
  trong sáu script của kho) có tính là «đổi phép đo đã ký» không? Khuyến nghị: **không** — chỉ đổi đường, nghĩa và `expected`
  giữ nguyên, phép thử thay chuỗi của AC-3 chứng điều đó; mỗi hồ sơ nhận một dòng sổ `revisit` trỏ HT65 khi ghim lại ở bước 6.
  Tiền lệ: 17/12 Mạnh duyệt «đổi CHỖ VIẾT lệnh, không đổi phép đo» cho E7 của `suite-scripts-vao-luot-cham`. Lối khác: tính là
  đổi → mỗi hồ sơ liên quan cần thẻ Cổng Bằng chứng riêng do Mạnh ký trước khi ghim lại (khoảng một chục thẻ).
- **Hỏi-2.** Hai hồ sơ đã ký hứa chính nội dung chợ cũ: `bat-dieu-phoi-cap-du-an` E1–E3 («settings.json = nền 0103d246 + đúng
  khoá `dieu-phoi@acceptance-gate-kit`», «gói có trong manifest chợ `acceptance-gate-kit`») và `lo-trinh-2310` E1 bước 1
  («bật `road-map@acceptance-gate-kit`»). Sau vòng này lời hứa ấy sai có chủ đích. Khuyến nghị: các eval ấy khai
  `status: not-run` + `superseded_by: nang-kit-delivery-loop-3-9-0#AC-1` (cơ chế «thay bởi hồ sơ đã ký» của kit); riêng
  `check-lo-trinh.sh` bước 1 đổi tên khoá gói sang `roadmap@delivery-loop` để E1 của `lo-trinh-2310` vẫn đo «gói lộ trình bật ở
  cấp kho». Đây là sửa `evals.yaml` của hồ sơ đã ký. Lối khác: giữ nguyên hai hồ sơ, chúng đỏ ở bước 6 và đứng ngoài chiến dịch
  ghim lại tới khi có vòng riêng.
- **Hỏi-3.** Thứ tự bước 5: khuyến nghị Mạnh cài sáu gói trên Mac mini và M5 **sau khi mã viết xong, trước lượt chấm S4**,
  để AC-4 chạy thật trên M5 (máy chấm cần chợ `delivery-loop`). Worktree chấm vẫn chặn gói `@delivery-loop` bằng
  `settings.local.json` để lượt chấm chạy bằng 2.37.0. Lối khác: chấm trước khi cài, AC-4 khai giới hạn «không đo được ở máy
  chấm» và chỉ đo sau gộp.

## Sửa sau Cổng Phạm vi

- 20/12, Mạnh «Nhận cả gói» (soát theo north star của kit): AC-7 thay cả bốn eval của `bat-dieu-phoi-cap-du-an` và không sửa
  `lo-trinh-2310`; AC-9 bỏ chiến dịch ghim lại hàng loạt; bước 5 dời lên cùng lượt Cổng 1.5. Bốn dòng sổ
  d-20261220T042906Z-15 … -18. Hỏi-2 và Hỏi-3 dưới đây giữ nguyên chữ để đọc lại lịch sử.
- 20/12, Mạnh «Chốt 3.10.0»: đích đổi từ 3.9.0 sang 3.10.0 (kit phát hành 19/12, lệnh cài lấy bản mới nhất); lớp chép CI
  của kho trùng byte giữa hai bản. Dòng sổ d-20261220T043644Z-19. Tên hồ sơ giữ `nang-kit-delivery-loop-3-9-0`.
- 20/12, S3 (chưa duyệt, trình ở Cổng Bằng chứng): vế «`lo_trinh_static` thoát 0» của AC-7 đổi thành «không dòng đỏ mới» vì lệnh
  đã thoát 1 ở merge-base 800f68e (hai dòng răng phủ đỏ vì cảnh báo của bộ cắt lượt đời mới). Dòng sổ d-20261220T045809Z-21.

## Known limits

## Notes

- Vòng chạy bằng kit 2.37.0 với đường ép `--ag-root ~/.claude/plugins/cache/acceptance-gate-kit/acceptance-gate/2.37.0` vì
  `resolve-plugin.mjs` chọn nhầm bản 3.9.0 (cùng lớp lỗi HT41).
