# Kế hoạch — HT27 cloud sync hỏng phải báo

Hợp đồng: `_acceptance/cloud-sync-hong-phai-bao/contract.md` · thiết kế: `docs/superpowers/specs/2026-12-20-cloud-sync-hong-phai-bao-design.md`.
Mọi task chạm `scripts/check-freshness.mjs` hay cùng tệp test → tuần tự, không task nào `independent`.

| # | Task | Tệp | Kiểm từng task | Phục vụ | independent |
|---|---|---|---|---|---|
| 1 | Thước đồng bộ cloud: `dungLuot`, `xetCloudSync`, `docCloudSync`, `duongLogMacDinh`, `dongCloudSync`, đọc cấu hình | `scripts/check-freshness.mjs` | `node --check` + test task 3 | E1–E4, E9a | false |
| 2 | Nối vào `runCheck`, cờ `--chi-cloud-sync`, webhook chung | `scripts/check-freshness.mjs` | test task 3 | E5, E6 | false |
| 3 | Test thuần `HT27-AC-1…6, 8, 9` (kèm chiều đỏ từng ca) | `scripts/cloud-sync-hong.test.mjs` | `node --test scripts/cloud-sync-hong.test.mjs` | E1–E6, E8, E9a | false |
| 4 | Dòng «Đồng bộ cloud» trong audit-all mục B2 | `scripts/audit-all.sh` | `node --test scripts/audit-all.test.mjs scripts/cloud-sync-hong.test.mjs` | E8 | false |
| 5 | Probe DB lượt và probe nhật ký thật | `_acceptance/cloud-sync-hong-phai-bao/rang/cli-db.mjs`, `rang/log-that.mjs` | `node --check`; `log-that.mjs` chạy được trên máy thu (chỉ đọc) | E7, E9b | false |
| 6 | Dòng mô tả thước trong runtime-map | `docs/ops/runtime-map.md` | đọc lại | — | false |

Mỗi phép đo mới có cặp hai chiều trên cùng fixture (vật lành xanh, bản đột biến đỏ với thông điệp ghim).
