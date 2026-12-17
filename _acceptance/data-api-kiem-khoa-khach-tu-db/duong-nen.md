---
slug: data-api-kiem-khoa-khach-tu-db
at: 2026-12-02T11:41:35.119Z
sha: d579ebdcf0b222876b3116f6e08bc18a82322d9d
nen: do
cong_cu: xanh
suite: do
luoi: xanh
engine: xanh
---

## Dòng đỏ

- nen suite: DO SAN executors.suite.app_ui ma 1

## Dòng vàng

- nen luoi: 1 vi pham cua chinh vong (khong tinh)
- VIOLATION [data-api-kiem-khoa-khach-tu-db]: hồ sơ có bằng chứng nhưng status chưa arm cổng — status=approved; PR đổi code chịu cổng (data-api/src/middleware/auth.ts…) mà hồ sơ trong PR chưa arm. Cổng chỉ chấm hồ sơ ở implemented/verified/signed-off, hồ sơ này đang tàng hình. Đặt status: implemented để cổng chấm, hoặc gỡ evidence-report.md / tách hồ sơ khỏi PR nếu bằng chứng thuộc phạm vi đã bỏ.

## Ghi chú M5.MSA (02/12)

- Đo trên M5 ở d579ebdcf, base ef56eeddf (PB13). Đỏ sẵn duy nhất: `app_ui` ca SD-AC-6 «chip Căn giá tốt có số tin người bán» quá hạn
  180 s khi tải M5 cao; ca đã biết chập chờn theo tải, không thuộc data-api.
- Dòng vàng «status=approved» đã hết: hợp đồng sang `implemented` ở 5269a2ea4 sau Cổng 1.5.
- Phép đo chiều đỏ `pb14_pha` cùng lượt: đủ 11 ô (goc xanh; 10 ô phá đỏ đúng ca), cây nguồn không đổi.
