# Kế hoạch: hang-gia-tren-trang-tin (HG1)

Hồ sơ: `_acceptance/hang-gia-tren-trang-tin/`. Các task tuần tự (cùng tệp), `independent: false`.

1. **Kiểu và trần** — `app/src/lib/offers-filters.ts`: `OfferRank`, `OFFER_RANK_MAX_PCT = OFFER_DEAL_MAX_PCT`. Phục vụ E1, E4.
2. **Loader Trang tin** — `app/src/lib/offers-public.ts`: `RANK_JOIN` (một dòng hạng mỗi tin, ưu tiên cấp dự án), `rankOf`
   (làm tròn một chữ số rồi mới so; quá trần, phần trăm rỗng, nút dự án không tên → null); `PublicOfferDetail.rank` chỉ ở
   `getPublicOffer`. Danh sách và API không đổi. E1–E4, E6, E8.
3. **Màn** — `offer-deal.tsx` `rankReason` (ba chiều, chữ trung tính); `offer-body.tsx` dòng dưới giá khi tin không giá tốt. E1–E5, E7.
4. **Thước** — `app/tests/hang-gia-tren-trang-tin.test.tsx` (ma trận viết tay; AC-2 round-trip qua câu 422 thật bằng
   `gia-tot-du-an-fixture`; đột biến ra `app/tests/_hg1-mut/`), probe E8 `probes/do-may-thu.mts` + `probes/dem-hang.sql`,
   probe E11 `probes/do-cloud.mjs`. Verify per-task:
   `cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test tests/hang-gia-tren-trang-tin.test.tsx`.
