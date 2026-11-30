# HT53 — ci-test-local chạy container node bằng user thường: kế hoạch

**Spec:** `docs/superpowers/specs/2026-11-30-ci-test-local-chay-user-thuong-design.md` · hợp đồng `_acceptance/ci-test-local-chay-user-thuong/contract.md`

### Task 1: nguoiChay + lenhDocker + chayJob (independent: false)
- Files: `scripts/ci-test-local.mjs`, `scripts/ci-test-local.test.mjs`, `_acceptance/config.yaml` (khoá `executors.test.ht53_ctu`, `executors.script.ht53_ci_app`).
- Verify: `node --test scripts/ci-test-local.test.mjs` → 3 pass (CTU-AC-3 chạy container thật, đối chứng root GHI_DUOC); `node scripts/ci-test-local.mjs --job app` → `ci-test-local sach: PASS`, `✔ QV-AC-5 zalo` trong sach-app.log. Phục vụ E1–E4.
