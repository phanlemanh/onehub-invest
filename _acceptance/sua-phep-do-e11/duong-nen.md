---
slug: sua-phep-do-e11
at: 2026-12-29T13:31:58.151Z
sha: 062f024180a4ca6037609d9cdf2c004ddad49f6f
nen: do
cong_cu: xanh
suite: do
luoi: do
engine: xanh
doc_lai: khong
---

## Dòng đỏ

- nen suite: DO SAN executors.suite.app_ui ma 1
- nen suite: DO SAN executors.suite.pipeline_b ma 1
- nen luoi: 1 vi pham co san
- VIOLATION [chuan-dau-ra-moi-dem]: evidence is stale — code changed after verify (verified_commit e9aa6bf60f314ca0d10eff758a9a814208d2086b); re-run verify before merge. Changed:

## Dòng vàng

- nen luoi: 1 vi pham cua chinh vong (khong tinh)
- VIOLATION [sua-phep-do-e11]: hồ sơ có bằng chứng nhưng status chưa arm cổng — status=approved; PR đổi code chịu cổng (scripts/chuan-dau-ra-moi-dem.test.mjs…) mà hồ sơ trong PR chưa arm. Cổng chỉ chấm hồ sơ ở implemented/verified/signed-off, hồ sơ này đang tàng hình. Đặt status: implemented để cổng chấm, hoặc gỡ evidence-report.md / tách hồ sơ khỏi PR nếu bằng chứng thuộc phạm vi đã bỏ.
