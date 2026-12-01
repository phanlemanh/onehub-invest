---
slug: tin-rao-doi-chieu-mot-anh-chup
at: 2026-11-30T01:58:55.127Z
sha: 17fe482e4df0d4d18a7aeb867f6a080463b1f71a
nen: do
cong_cu: xanh
suite: do
luoi: xanh
engine: do
---

## Dòng đỏ

- nen suite: DO SAN executors.suite.agent ma 1
- nen suite: DO SAN executors.suite.app_ui ma 1
- nen suite: DO SAN executors.suite.pipeline_a ma 1
- nen engine: LECH scripts/pre-merge-check.sh (vendored ≠ dang-chay)
- nen engine: LECH scripts/recheck-evidence.cjs (vendored ≠ dang-chay)
- nen engine: LECH lib/evidence-core.cjs (vendored ≠ dang-chay)
- nen engine: LECH lib/workspace-record.cjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/product-map.mjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/khong-can-nguoi.mjs (vendored ≠ dang-chay)
- nen engine: LECH lib/out-of-contract.cjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/lo-trinh.mjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/gio-may.mjs (vendored ≠ dang-chay)
- nen engine: LECH lib/chan-lo-trinh.cjs (vendored ≠ dang-chay)
- nen engine: LECH lib/ho-goi.cjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/tri-thuc-nguon.cjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/tri-thuc.mjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/tri-thuc-tra.cjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/can-cu-s1.cjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/luat-san-pham.cjs (vendored ≠ dang-chay)
- nen engine: LECH scripts/tro-ly-quyet-dinh.cjs (vendored ≠ dang-chay)

## Dòng vàng

- nen luoi: 1 vi pham cua chinh vong (khong tinh)
- VIOLATION [tin-rao-doi-chieu-mot-anh-chup]: status=implemented but approved_by is empty — làn V đòi xanh-sạch hoặc chữ ký (không có evidence-report.md). Máy được đi trước khi bằng chứng tự đứng vững; hồ sơ này thì không, nên nó cần người: điền approved_by, hoặc ký Cổng 2.
