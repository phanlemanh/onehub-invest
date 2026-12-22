---
slug: job-step-gio-dong-ho
at: 2026-12-17T14:09:40.307Z
sha: 2b7b9fdfa4e21015b63c42f0c0cd951a2d55c204
nen: do
cong_cu: xanh
suite: xanh
luoi: do
engine: xanh
---

## Dòng đỏ

- nen luoi: 1 vi pham co san
- VIOLATION [s03-tran-thoi-gian-luot-nap]: evidence is stale — code changed after verify (verified_commit 3f597c5d84baf55c0936399308507faf3765cdea); re-run verify before merge. Changed:

## Dòng vàng

- nen luoi: 1 vi pham cua chinh vong (khong tinh)
- VIOLATION [job-step-gio-dong-ho]: hồ sơ có bằng chứng nhưng status chưa arm cổng — status=approved; PR đổi code chịu cổng (scripts/job-step-gio-doc.test.mjs…) mà hồ sơ trong PR chưa arm. Cổng chỉ chấm hồ sơ ở implemented/verified/signed-off, hồ sơ này đang tàng hình. Đặt status: implemented để cổng chấm, hoặc gỡ evidence-report.md / tách hồ sơ khỏi PR nếu bằng chứng thuộc phạm vi đã bỏ.
