# Hồ sơ đã ký bị HT48 làm cũ — phần thẻ Cổng Bằng chứng

Đo 29/11 trên nhánh `fix/slo-s02-tam-ngay-canh-bao-dem-dau` so với điểm cắt `edffbe0de`: eval `test`/`script` có `paths` khớp
một tệp mã vòng này đổi. Gộp HT48 làm `verified_commit` của các hồ sơ này cũ đi; cần **một lượt ghim lại gộp** sau khi HT48 vào
main (`repin-lane.mjs` nhiều `--slug`, một run_id). Tệp mã đổi: `scripts/lib/freshness.mjs`, `app/src/lib/freshness.ts`,
`scripts/check-freshness.mjs`, `scripts/check-freshness.test.mjs`, `scripts/freshness-parity.test.mjs`,
`scripts/lib/so-nguon-122.mjs`, `scripts/s05-slo.test.mjs`, `scripts/so-nguon-kho.test.mjs`, `db/migrations/140_*.sql`.

| Hồ sơ | Eval chạm | Lệnh | Cần ghim lại |
|---|---|---|---|
| freshness-do-gio-thu-that-s03 | E1–E6, E8 | `executors.test.scripts` | có |
| freshness-theo-nguon-that | E1–E8 | `executors.test.scripts` | có |
| gio-ops-gio-vn | E3, E7, E8 | `executors.test.app_ui` | có |
| ops-facts-so-tong-hop | E2 | `executors.test.pipeline` | có |
| ops-prod-sap-source-registry | E2, E3, E4 | `app_ui`, `scripts` | có |
| s05-slo-theo-lich | E1–E6 | `s05_slo`, `freshness_parity`, `check_freshness` | có |
| slo-mot-nguon | E1–E6, E9 | `scripts`, `app_ui` | có |
| so-nguon-kho-khai-bao | E1–E6, E8 | `nk_db`, `nk_app`, `nk_tang_a`, `nk_pham_vi` | có (E8 là soát phạm vi của nhánh cũ — xem ghi chú) |
| vong-doi-nguon | E9, E14 | `check_freshness`, `app_ui` | có |
| khai-slo-s10-s11 | không eval nào có `paths` khớp | — | không (tên tệp chỉ nằm ở chữ tiêu chí) |
| thuoc-lech-ma-nguon-va-lich-s05 | không eval nào có `paths` khớp | — | không |

Ghi chú:
- Tên ca được ghim: `khai-slo-s10-s11` ghim tên ca «GT-AC-4 ma trận biên đủ 16 ca» — vòng này GIỮ đủ 16 ca (biên S02 đổi thành
  ngưỡng nhịp 36 giờ của hai ngưỡng), không đổi tên ca nào của hồ sơ cũ.
- Lệch có sẵn, không do HT48: `freshness-theo-nguon-that` E5 đòi ca «AC-5 bảng SLO đúng năm giá trị giờ» và `s05-slo-theo-lich`
  E1 đòi `cli.SLO_HOURS` — hai thứ đã đổi từ NK1 (22/11). Lượt ghim lại sẽ đỏ ở đó bất kể HT48; GS quyết khai `not-run` hay
  `superseded_by`.
- `so-nguon-kho-khai-bao` E8 (`nk_pham_vi`) soát phạm vi theo merge-base của nhánh — sau gộp không còn nghĩa; theo lệ cũ của đợt.
- Sổ DB máy thu: sau khi áp 140 (hồ sơ áp), bản chép DB thử có sẵn `slo_hours`; ca NK-AC-1 đã chịu được trạng thái đó.
