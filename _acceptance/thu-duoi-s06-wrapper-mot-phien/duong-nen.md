---
slug: thu-duoi-s06-wrapper-mot-phien
at: 2026-11-28T17:36:18.142Z
sha: 597ed88bc24e10d0d171760a6b4144ba05184df5
nen: do
cong_cu: xanh
suite: do
luoi: do
engine: do
---

## Dòng đỏ

- nen suite: DO SAN executors.suite.pipeline_a ma 1
- nen suite: DO SAN executors.suite.pipeline_b ma 1
- nen luoi: 1 vi pham co san
- VIOLATION [thu-duoi-nhuong-luot-khong-dung-may-that]: hồ sơ có bằng chứng nhưng status chưa arm cổng — status=draft; PR đổi code chịu cổng (pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs…) mà hồ sơ trong PR chưa arm. Cổng chỉ chấm hồ sơ ở implemented/verified/signed-off, hồ sơ này đang tàng hình. Đặt status: implemented để cổng chấm, hoặc gỡ evidence-report.md / tách hồ sơ khỏi PR nếu bằng chứng thuộc phạm vi đã bỏ.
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
- VIOLATION [thu-duoi-s06-wrapper-mot-phien]: hồ sơ có bằng chứng nhưng status chưa arm cổng — status=draft; PR đổi code chịu cổng (pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs…) mà hồ sơ trong PR chưa arm. Cổng chỉ chấm hồ sơ ở implemented/verified/signed-off, hồ sơ này đang tàng hình. Đặt status: implemented để cổng chấm, hoặc gỡ evidence-report.md / tách hồ sơ khỏi PR nếu bằng chứng thuộc phạm vi đã bỏ.
