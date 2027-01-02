# GT22 tin S03 ngừng rao: kế hoạch thi công

> Làm tuần tự trong phiên (superpowers:executing-plans). Mỗi việc: test đỏ trước, mã sau, commit. Mạnh duyệt Cổng 1.5 tối 02/01/2027;
> mã tách từ commit đã chốt của GT21 gom tin thuê cùng căn.

**Mục tiêu:** tin S03 im quá 21 ngày, đã trừ giờ kênh đứt, rời hạng giá, Căn giá tốt, danh sách tin Invest và API; đăng lại thì tự về.

**Cách làm:** migration 192 chỉ thay hàm của 085. Bước chấm hạng ghi lý do `ngung-rao` vào bảng hạng đã có trên cloud. Cổng Invest và API ẩn
tin theo lý do ấy. Không đổi lược đồ, không xoá dòng nào.

**Thiết kế:** `docs/superpowers/specs/2026-12-30-tin-s03-ngung-rao-design.md` · **Hợp đồng:** `_acceptance/tin-s03-ngung-rao/contract.md` ·
**Phép đo:** `_acceptance/tin-s03-ngung-rao/evals.yaml`

## Ràng buộc chung

- Chỉ S03. Không sửa migration 085, `sync-cloud.mjs`, lược đồ cloud, hay luật đếm môi giới.
- Không áp 085 hay 192 vào DB nào ngoài DB dùng một lần ở M5. Áp lên máy thu chờ chữ ký Cổng Bằng chứng.
- Mọi test chạm DB chạy ở M5, qua khe chấm. Trên Mac mini chỉ chạy test thuần với `DATABASE_URL` trỏ cổng chết.
- Không chữ bài, tên, số điện thoại trong test, phép đo, hồ sơ. Bản so ghim `b77b045bf`: các tệp SQL và mã sẽ sửa không đổi từ đó tới
  main `6a11d10e0`. GT21 đổi `xep-hang-gia.mjs`, là tệp vòng này không sửa.

## Chỗ dễ sai cần người soát để ý

1. DB chưa có bảng hạng mà câu đọc vẫn nhắc tới bảng: mọi trang Invest lỗi. Phải dò bảng trước, như vế dải diện tích đang làm.
2. Điều kiện ẩn thiếu vế «thấy cuối quá 21 ngày»: tin vừa đăng lại còn ẩn tới lượt chấm kế.
3. Tin vừa ngừng rao vừa thiếu phường hay loại: lý do phải là `ngung-rao`, nên nhánh mới đứng đầu chuỗi loại ra.
4. Câu 425 nhận tin thuê theo danh sách lý do bị loại; quên thêm `ngung-rao` thì tin ngừng rao vẫn có khoảng giá.
5. 085 vào mà 192 lỗi: tin S06 bị ngừng rao hàng loạt. Hai tệp phải nằm trong một giao dịch.

## Việc 0: nền (trước mọi dòng mã)

Sửa tối 02/01/2027 theo lời giám sát, sau khi Mạnh duyệt Cổng 1.5:

- Tách từ `e8638e9bf`, commit mã đã chốt của GT21; không chờ GT21 vào main.
- Nền lấy từ CI của commit ấy, ghi nguồn ở `duong-nen.md`. Không chạy đủ bộ ở M5 trước dòng mã đầu.
- Số tin đo lại trên bản chép ở một khe M5 ngắn, sau 23:00.
- Thứ tự gộp: GT21 (PR 933), rồi GT25, rồi GT22. GT25 đổi cách gom tin bán, nên số trên thẻ GT22 phải đo lại trên main có GT25 trước Cổng Bằng chứng.
- Chia tệp với GT25: GT25 giữ `pipeline/lib/nhom-cung-can.mjs`, `doc-tin-cung-can.mjs`, `gom-tin-ma.mjs`, `xep-hang-gia.mjs`, `app/src/lib/deals.ts`.

Kiểm: `node scripts/product-map.mjs --root . --check` · phục vụ: mọi phép đo · `independent: false`

## Việc 1: luật 21 ngày chỉ cho S03, trừ giờ kênh đứt (AC-1, AC-2)

**Tệp:** tạo `db/migrations/192_ngung_rao_chi_s03.sql`, `db/migrations/lui/lui-192.sql`, `pipeline/scripts/tin-s03-ngung-rao.itest.mjs`.

- `ngung_rao_sau_ngay(p_source text) -> integer`: 21 khi `S03`, còn lại NULL.
- `s03_quang_dut() -> TABLE (tu timestamptz, den timestamptz)`: hai bài S03 liền nhau của cả nguồn cách nhau từ 6 giờ; bỏ bài thử và bài S05.
- `bang_chung_khong_thay_lai(p_offer_ids text[])`: thân của 085, cùng chữ ký; quãng đứt tính một lần trong CTE `MATERIALIZED`; điều kiện thành
  `moc > lan + n ngày + tổng phần giao của quãng đứt với (lan, moc)`.
- Hàm ghi, rút, phân xử của 085 không chép lại. `observed_at` giữ `lan + n ngày`, nên vế rút của 085 vẫn khớp.
- `lui-192.sql`: `ngung_rao_sau_ngay` trả NULL với mọi nguồn.

**Ca:** `GT22-AC-1 …`, `GT22-AC-2 …` theo đúng danh sách biên của E1, E2: 21 ngày đúng và 21 ngày 1 giờ; đứt 5 ngày với im 25 và 27 ngày; 13,5 phút,
5 giờ 59 phút, 6 giờ; ba tuần đêm vắng 5 giờ; quãng đứt giao một phần; bài thử và bài S05 không lấp quãng đứt. Ca đỏ: chỉ nạp 085; bỏ phép trừ.

Kiểm: lệnh của E1, E2 · phục vụ E1, E2 · `independent: false`

## Việc 2: bước trạng thái chạy gọn (AC-8, AC-11)

**Tệp:** sửa `pipeline/trang-thai-chao.mjs`; tạo `rang/khong-mat.mjs`, `rang/do-gio.mjs` trong hồ sơ.

- Câu đếm cuối: lấy mã tin từ phát biểu luật trước (`substr(rule_id, 16)` trong CTE `MATERIALIZED`), rồi nối `sale_offer_records` theo khoá chính.
  Kết quả và chữ in ra không đổi.
- `do-gio.mjs` gọi đúng tệp lệnh như tác vụ mỗi giờ, tắt autovacuum, không `ANALYZE`; ba lượt ghi đầu, lượt hai, lượt lùi, mỗi lượt dưới 60 giây.

Kiểm: E8, E13 và `tnr_db` (bộ V6) · phục vụ E8, E13 · `independent: true` với việc 3, 4

## Việc 3: chấm hạng bỏ tin ngừng rao (AC-4)

**Tệp:** sửa `pipeline/sql/420_price_rank.sql`, `422_price_rank_du_an.sql`, `424_offer-price-rank-toa.sql`, `425_khoang_gia_suy_ra.sql`.

- 420, 422, 424: CTE `tin` mang thêm `offer_status`; chuỗi loại ra có nhánh đầu tiên `WHEN t.offer_status = 'withdrawn' THEN 'ngung-rao'`.
- 425: thêm `ngung-rao` vào danh sách lý do tin thuê không suy khoảng giá.
- 421 và 423 không sửa: dải diện tích là của căn, còn 423 chỉ đọc tin đã có hạng cấp dự án.
- GT21 chỉ gom tin có nhãn, nên tin ngừng rao tự rời nhóm cùng căn.
- Fixture cũ dựng `sale_offers` tay mà thiếu cột trạng thái thì thêm cột vào fixture, không nới câu SQL.

Kiểm: E4 và các bộ hạng giá đang có · phục vụ E4 · `independent: true` với việc 2, 4

## Việc 4: Invest, API và chữ trên màn (AC-3, AC-5, AC-6, AC-7)

**Tệp:** sửa `app/src/lib/offers-public.ts`, `app/src/lib/deals-chi-tiet.ts`, `app/src/app/api/v1/offers/route.ts`, `data-api/src/routes/listings.ts`,
`CONTEXT.md`; tạo `app/tests/tin-ngung-rao.test.tsx`, `app/tests/tin-ngung-rao-chu.test.ts`.

- `offers-public.ts`: `VISIBLE` thêm mã giữ chỗ `__NGUNG_RAO__`, thay khi chạy. Có bảng hạng thì vế là: không phải tin vừa có lý do `ngung-rao`
  vừa thấy cuối quá 21 ngày. Không có bảng thì vế rỗng, câu y như hôm nay. Viết đúng dạng mà `scripts/thuoc-dang-den-invest-visible.mjs` đọc được.
- `listings.ts`: cùng vế ở nhánh bán và thuê dài hạn của tập ghép, cho cả danh sách lẫn một tin; dò bảng ở `docLopCot`.
- `offers/route.ts`: API tin rao nội bộ nhận cùng vế.
- `CHU_LY_DO["ngung-rao"] = "Ngừng rao — quá 21 ngày không thấy đăng lại"`.
- `CONTEXT.md`, mục «Trạng thái chào» và «Ngừng rao»: luật chỉ áp S03, trừ giờ kênh đứt. Giữ đủ điều ca TNR-AC-7 của V6 đòi.

Kiểm: E3, E5, E6, E7, E7c; `tsc`, `lint`, `ui-lint`; `typecheck` và test của data-api · phục vụ E3, E5, E6, E7, E7c · `independent: true` với việc 2, 3

## Việc 5: bộ kiểm cũ khi DB đã có luật (AC-12)

**Tệp:** sửa `pipeline/scripts/trang-thai-chao-ngung-rao.itest.mjs`; tạo `rang/bo-kiem-cu.sh`.

- Chỉ ca đòi DB chưa có luật được tự bỏ qua, có in lý do. Danh sách ghi đích danh trong `bo-kiem-cu.sh`; bỏ thêm một ca là đỏ.
- DB chỉ có tới 084 thì chính các ca ấy chạy thật.

Kiểm: E12 · `independent: false`, sau việc 1 và 2

## Việc 6: diễn tập áp, lùi, đẩy cloud (AC-9, AC-10)

**Tệp:** tạo `ap-may-thu.md`, `rang/dien-tap.mjs`, `rang/ap-roi-lui.sh`, `rang/day-cloud.mjs`, `rang/kiem-ap.mjs`.

- `ap-may-thu.md` đủ năm mục: lệnh áp, số chạy thử kèm giờ chụp, sao lưu, cách lùi, lệnh kiểm sau. Áp bằng một lệnh `psql -1` nhận cả 085 lẫn 192,
  rồi một lượt trạng thái và một lượt chấm hạng.
- `kiem-ap.mjs chup` đo ngay trước khi áp và ghi số phải thấy; `kiem-ap.mjs so` so sau khi áp, lệch là đỏ.
- Số trước và sau gồm cả số đổi theo mà không viết mã: số tin theo toà ở API tra căn.
- `day-cloud.mjs` không gọi cloud; tính số dòng mỗi bảng sẽ gửi và rút.

Kiểm: E9, E10, E11 · `independent: false`, sau việc 1 đến 4

## Việc 7: màn thật, PR nháp, lượt chấm

- Dựng app trên M5 với DB thử đã qua bước trạng thái và câu chấm thật; kịch bản E5b, E6b, E7b ở khổ 375 và 1440; ảnh không lộ tên nguồn.
- `/verify` cho `app`, `pipeline`, `data-api`, `scripts`; soát tên nguồn từng commit; PR nháp; CI xanh trừ `gate`; rồi xin khe chấm.

Kiểm: E5b, E6b, E7b, lượt chấm trọn · `independent: false`

## Đã soát, không đổi

- Bậc dữ liệu của căn: bậc cao nhất đòi tin thấy trong 7 ngày, nên tin im 21 ngày vốn không ở bậc ấy.
- Luật môi giới và ô «Tin đang rao» của người bán: cộng mọi tin chưa nghỉ, kể cả tin ngừng rao.

## Giới hạn đã biết trước khi làm

- Hai phép đo cũ chép tay điều kiện hiện của cổng (`cauDemMan` của HT64, `dieuKienVisible` của SL1) sẽ đếm dư tin ngừng rao. Chúng không nuôi màn
  nào nên để nguyên.
- Một nhóm S03 đứt riêng khi kênh vẫn sống thì giờ đứt ấy không được trừ.
