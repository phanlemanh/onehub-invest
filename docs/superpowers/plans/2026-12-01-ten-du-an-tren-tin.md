# Kế hoạch: ten-du-an-tren-tin (VT0)

Hồ sơ: `_acceptance/ten-du-an-tren-tin/`. Các task tuần tự (cùng tệp), `independent: false`.

1. **Hằng nhãn và tên ngắn** — `app/src/lib/offers-filters.ts`: `OFFER_BLOCK_LABEL`, `marketShortName`, trường `marketName?` của
   `PublicOffer` (chỉ trang Invest). Phục vụ E1, E2, E5. Verify: `npx tsc --noEmit`.
2. **Thị trường trong loader** — `app/src/lib/offers-public.ts`: cột `ward_market_name` leo cây khu tới tổ tiên `market`; chỉ đọc khi
   `ranks` (trang Invest) và ở «Tin cùng tiêu chí»; API danh sách không đổi. Phục vụ E2, E3, E6, E8.
3. **Màn** — `offer-card.tsx` dòng vị trí «…, {thị trường ngắn}»; `offer-body.tsx` nhãn toà từ hằng, thêm dòng «Thị trường». E1–E4, E7.
4. **Từ vựng** — `CONTEXT.md` mục «Toà · theo tin đăng». E5.
5. **Thước** — `app/tests/ten-du-an-tren-tin.test.tsx` (ma trận viết tay, đột biến ra `app/tests/_vt0-mut/`), probe E8
   `probes/do-may-thu.mts` + `probes/dem-toa.sql`, probe E12 `probes/do-cloud.mjs`; khoá `executors.*.vt0_*` đã khai ở S1.
   Verify per-task: `cd app && bash ../db/db-thu.sh oneinvest_suite_vt0 --chay node --import tsx --test tests/ten-du-an-tren-tin.test.tsx`
   (mỗi phép đo có ca đột biến đỏ).
