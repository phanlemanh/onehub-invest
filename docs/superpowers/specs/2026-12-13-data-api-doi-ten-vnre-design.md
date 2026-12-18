# PB36 đổi tên VNRE Data API — thiết kế (data-api-doi-ten-vnre)

Ngày 13/12/2026. Hàng PB36 của `docs/plan/lo-trinh.json`, đợt `cong-nha-phat-trien-1212`, mốc MSA-sau. Hạng T3 theo
`_acceptance/config.yaml` (chạm `tools/**` và `data-api/src/middleware/**`).

## Vì sao

Lời Mạnh 13/12 ở phiên giám sát: «đổi tên thành vnre data api không còn danh tính onehub mà là sản phẩm của vnre». Cùng lượt Mạnh
chốt: tên hiển thị «VNRE Data API»; tiền tố khoá `ohk_` → `vnre_` ngay (khoá thật `vnre_live_…`, khoá thử `vnre_test_…`); đổi cả
tên kho công khai. Phần ngoài mã giám sát đã làm 13/12: kho GitHub đổi thành `phanlemanh/vnre-data-api` (tên cũ tự chuyển hướng),
trang chủ kho `https://vnre.io`, project Vercel `vnre-data-api`, gỡ địa chỉ `onehub-data-api-gamma.vercel.app`. Hạn mềm: xong
trước khi cấp khoá thật đầu tiên cho đối tác.

## Phạm vi — «chỗ khách đọc» là gì

Cả thư mục `data-api/` đi sang kho công khai nguyên văn: `tools/sync-public.sh` chạy
`git subtree push --prefix=data-api …`. Vì vậy «chỗ khách đọc» = mọi tệp git theo dõi dưới `data-api/` (kể cả chú thích mã,
test, `CLAUDE.md`, `seed.sql`, `docker-compose.yml`) cộng những gì data-api dựng ra lúc chạy: trang `/docs*`, `/openapi.json`,
dòng log khởi động. Ngoài `data-api/` chỉ ba chỗ dính tên ấy: đường đẩy `tools/sync-public.sh`, chú thích
`scripts/data-api-ten-nguon.mjs`, và bản chép khuôn khoá của Ops `app/src/lib/khoa-khach.ts` (trang Khách API cấp khoá bằng bản
chép này, test PB16 giữ hai bản khớp nhau).

Đếm trên `main` bc04c7ba (13/12, `git grep -i -e onehub -e ohk_ -- data-api`): 20 tệp, 53 chỗ. README 14, `pages.ts` 5,
`khung.ts` 3, `khoa-khach.ts` 3, `seed.sql` 3, `docs.test.ts` 3, `schema.sql` 2 (ràng buộc UPI), `docker-compose.yml` 2,
`package.json`/`package-lock.json` 3, `CLAUDE.md` 2, còn lại một chỗ mỗi tệp. PB30 và PB31 (chưa gộp) thêm chữ trên năm trang
tham chiếu và khoá thử `ohk_test_` — đếm lại khi hai hàng ấy gộp.

Giữ nguyên (không phải chỗ khách đọc): monorepo `onehub-invest`, DB và container nội bộ (`db/docker-compose.yml`,
`one-invest-db`), migration và role `onehub_data_api`, chữ của app Invest và Ops.

## Lựa chọn

1. **Tên**: «VNRE Data API» ở tiêu đề, đầu trang, chân trang `/docs`, `info.title` của `/openapi.json`, README, log khởi động;
   `package.json` tên `vnre-data-api`; «OneHub» trong câu chữ đổi thành «VNRE» (vd «khoá do VNRE cấp»).
2. **Khoá**: khoá thật `vnre_live_` + 43 ký tự base64url (32 byte ngẫu nhiên), khoá thử `vnre_test_` + 43. `key_prefix` lưu DB
   là 16 ký tự đầu cho cả hai loại — ràng buộc `api_keys_key_prefix_check` của migration 141 cho phép 8–16 nên không cần
   migration; 12 ký tự như cũ chỉ còn 2 ký tự ngẫu nhiên, không đủ để owner nhận diện khoá. Băm vẫn SHA-256 của khoá đầy đủ.
3. **Khoá `ohk_` cũ**: bị từ chối 401 `UNAUTHORIZED` ngay khi gộp, không có thời gian chuyển tiếp (Hỏi-2 trên thẻ). Luật «chuỗi
   không mang họ khoá → 401» do PB31 đưa vào middleware; PB36 chỉ đổi họ.
4. **Mã nhà UPI** `urn:onehub:upi:1:VN:…` nằm trong mọi kết quả `/v1/properties`, README và ràng buộc của `schema.sql`. Đổi nó là
   đổi định danh đã phát cho mọi toà: migration DB máy thu và cloud, ghi lại mọi dòng, app và pipeline. Khuyến nghị: PB36 giữ
   nguyên và test miễn đúng chuỗi `urn:onehub:upi:`; mở hàng riêng đổi trước khi cấp khoá thật đầu tiên (Hỏi-1 trên thẻ).
5. **Test chặn hồi quy** mạnh hơn mức giám sát đòi: quét MỌI tệp git theo dõi dưới `data-api/` cộng trang `/docs*` và
   `/openapi.json` dựng ra, tìm `onehub` và `ohk_` không phân biệt hoa thường; danh sách miễn nằm trong test, mỗi mục kèm lý do.
6. **Thứ tự**: không viết mã trước khi PB30 và PB31 gộp main — hai hàng ấy sửa đúng các tệp này (trang `/docs`, khuôn khoá, README,
   `openapi.ts`). Duyệt hợp đồng bây giờ; S2 trở đi chạy trên `main` có cả hai.

## Đặc tả UX

Bỏ — chỉ đổi chữ tên trên các trang `/docs` đã có, không đổi cấu trúc hay luồng nào (dòng `descope` trong sổ). Một phép chụp
`ui-check` vẫn soát tên hiện trên đầu trang.

## Rủi ro

- Đổi tiền tố là đổi phần kiểm khoá (đường T3): khoá `ohk_` nào đã cấp lúc gộp sẽ thôi chạy. DB máy thu 12/12: `api_keys` 0 dòng;
  cloud: giám sát báo 0 khoá thật — S4 đếm lại trước khi gộp.
- Kho công khai đã đổi tên: lần `/sync-public` kế tiếp phải dùng đường mới, không thì đẩy vào chuyển hướng của tên cũ.
