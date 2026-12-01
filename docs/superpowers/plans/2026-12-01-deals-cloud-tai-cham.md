# CG19 deals-cloud-tai-cham — kế hoạch thi công

Hợp đồng: `_acceptance/deals-cloud-tai-cham/contract.md` (duyệt 2026-12-01). Các task phụ thuộc nhau, làm tuần tự.

| # | Việc | Tệp | Kiểm từng task | Phục vụ | independent |
|---|---|---|---|---|---|
| 1 | Một hằng khoá căn dùng chung (lượt gom `property_offers` + cột `coalesce(pk.pid, …)`), thay câu con ở năm chỗ | `app/src/lib/deals.ts` | `cd app && npx tsc --noEmit`; `probes/khop-khoa-can.ts` trước khi đổi probe | E1–E4 | false |
| 2 | Test DB cụm dùng một lần: kế hoạch không SubPlan (AC-1), khoá căn + danh sách + crumb trên fixture (AC-2), hai chiều đỏ | `app/tests/deals-cloud-tai-cham.test.tsx` | lệnh E1, E2 | E1, E2 | false |
| 3 | Probe máy thu lấy câu cũ từ merge-base, thêm thời gian dealsSql/trangCuaCan, cờ phá thử | `_acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts` | lệnh E3 + `--pha-thu min-max` đỏ | E3 | false |
| 4 | Probe cloud: cặp câu song song, đếm căn một snapshot, `--chi-doc`, `--pha-thu` | `_acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts` | lệnh E4, E5 | E4, E5 | false |
| 5 | Chạy lại các test Căn giá tốt sẵn có | — | `cd app && npx tsc --noEmit && npm run lint` | hồi quy | false |
