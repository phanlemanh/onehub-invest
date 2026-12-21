# Kế hoạch — HT68 nhịp sống DB không ghi cây kho

Hồ sơ `_acceptance/nhip-song-db-khong-ghi-cay-kho/` · thiết kế `docs/superpowers/specs/2026-12-20-nhip-song-db-khong-ghi-cay-kho-design.md`.

## Task 1 — bản đối chứng ra thư mục tạm ngoài kho

- **Files:** `scripts/nhip-song-db.test.mjs`
- **Làm:** `DOI_CHUNG` thành biến gán trong `before`: `realpathSync(lam("nhip-doi-chung-"))`, dựng `<tmp>/scripts/`, symlink
  `<tmp>/scripts/lib` → `scripts/lib` và `<tmp>/app` → `app` của kho, ghi `git show 2de2ce5e:scripts/check-freshness.mjs` vào
  `<tmp>/scripts/.nhip-doi-chung.mjs`. Bỏ `rmSync(DOI_CHUNG)` ở `after` (thư mục tạm dọn cùng `tam`).
- **Verify per-task:** `node --check scripts/nhip-song-db.test.mjs`; các ca DB chạy ở S4 trên DB lượt M5 (luật kho: không chạy test
  chạm DB :5433 trên Mac mini). Lượt phá-thử là vế hai của E1 (bản 94f294878) và bản phá của E2 (gỡ dòng symlink lib).
- **Phục vụ:** E1, E2, E3
- **independent:** true (task duy nhất)
