---
slug: s03-loc-gia-thue-sai
at: 2026-11-28T10:32:20.606Z
sha: edb8a9cb9d97afd7c13b9c65cb96d673a1e61dee
nen: do
cong_cu: xanh
suite: xanh
luoi: do
engine: do
---

## Dòng đỏ

- nen luoi: 1 vi pham co san
- VIOLATION [s03-thu-lai-tin-roi-oan]: hồ sơ có bằng chứng nhưng status chưa arm cổng — status=draft; evidence-report.md verdict=REJECT đã có. Cổng chỉ chấm hồ sơ ở implemented/verified/signed-off, hồ sơ này đang tàng hình. Đặt status: implemented để cổng chấm, hoặc gỡ evidence-report.md / tách hồ sơ khỏi PR nếu bằng chứng thuộc phạm vi đã bỏ.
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

- nen suite: TEP CUA VONG _acceptance/s03-loc-gia-thue-sai/card-plain.json (khong tinh)
- nen suite: TEP CUA VONG _acceptance/s03-loc-gia-thue-sai/contract.md (khong tinh)
- nen suite: TEP CUA VONG _acceptance/s03-loc-gia-thue-sai/decisions.jsonl (khong tinh)
- nen suite: TEP CUA VONG _acceptance/s03-loc-gia-thue-sai/evals.yaml (khong tinh)
- nen suite: TEP CUA VONG _acceptance/s03-loc-gia-thue-sai/gap-probe.md (khong tinh)
- nen suite: TEP CUA VONG docs/superpowers/specs/2026-11-28-s03-loc-gia-thue-sai-design.md (khong tinh)
