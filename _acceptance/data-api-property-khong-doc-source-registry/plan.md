# PB17 — kế hoạch thi công (data-api-property-khong-doc-source-registry)

Hợp đồng: `_acceptance/data-api-property-khong-doc-source-registry/contract.md` (đã duyệt 29/11). Design: §2, §3.

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| T1 — `cacNguonMa()` đọc `SELECT DISTINCT source FROM registry_aliases WHERE kind = 'ma_nguon' AND source ~ '^S[0-9]{2}$'`; không giữ kết quả rỗng; làm tươi `LAM_TUOI_MS`; `xoaBoNhoProperty()` xoá cả mốc giờ | `data-api/src/routes/properties.ts` | `cd data-api && npm run typecheck` | E1, E2, E3 | false |
| T2 — test: cấy bí danh `ma_nguon` S19 cho toà T2; ca PB17-AC-1 (3 trạng thái × 7 lời gọi, gom lệch), PB17-AC-2 (registry_aliases rỗng rồi chép lại, không xoá đệm), PB17-AC-3 (bộ ghi SQL + đối chứng dương) | `data-api/test/properties.test.ts` | `bash db/db-thu.sh oneinvest_suite_dapi_pkr --chay sh -c 'cd data-api && node --import tsx --test --test-concurrency=1 test/properties.test.ts'`; lượt phá-thử: bản tạm với `cacNguonMa()` cũ → PB17-AC-1, AC-3 đỏ | E1, E2, E3 | false |
| T3 — probe `pha.mjs` (5 ô: goc · doc-lai · nguon-rong · viet-tay · giu-rong), `pham-vi.mjs` (ranh giới, khoá config, typecheck, 2 ô đỏ cấy) | `_acceptance/data-api-property-khong-doc-source-registry/probes/*` | `node …/probes/pha.mjs` → «pha: đủ 5 ô»; `node …/probes/pham-vi.mjs` | E4, E6 | false |
| T4 — soát M5 (`scripts/ci-test-local.mjs`), mọi test data-api (`dapi_pkr_all`), probe PB8 (`dapi_smp_route`) | — | ba lệnh thoát 0 (app QV-AC-5 là ca đã biết) | E5, E5b | false |

Thứ tự: T1 → T2 → T3 → T4. Không task nào chạy song song (cùng một tệp route/test).
