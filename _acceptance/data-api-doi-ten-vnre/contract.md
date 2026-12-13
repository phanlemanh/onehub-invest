---
schema_version: 1
feature: Lập trình viên của khách API thấy sản phẩm mang tên VNRE Data API ở mọi chỗ khách đọc — trang /docs, /openapi.json, README, kho công khai — và nhận khoá tiền tố vnre_live_ (khoá thật) hay vnre_test_ (khoá thử), không còn danh tính OneHub
slug: data-api-doi-ten-vnre
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api, ui]
status: draft
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-13-data-api-doi-ten-vnre-design.md
---

# Acceptance Contract: data-api-doi-ten-vnre

## Context

Hàng PB36 «đổi tên VNRE Data API», đợt `cong-nha-phat-trien-1212`, mốc MSA-sau. Lời Mạnh 13/12 ở phiên giám sát: «đổi tên thành
vnre data api không còn danh tính onehub mà là sản phẩm của vnre»; cùng lượt: tên hiển thị «VNRE Data API», tiền tố khoá `ohk_` →
`vnre_` ngay (khoá thật `vnre_live_…`, khoá thử `vnre_test_…`), đổi cả tên kho công khai. Phần ngoài mã giám sát đã làm 13/12 (kho
`phanlemanh/vnre-data-api`, project Vercel `vnre-data-api`).

Hạng T3 theo `_acceptance/config.yaml`: chạm `tools/sync-public.sh` (`tools/**`) và họ khoá ở `data-api/src/middleware/**`.

**Thứ tự:** không viết mã trước khi PB30 (năm trang tham chiếu) và PB31 (khoá thử) gộp `main` — hai hàng ấy sửa đúng các tệp này.
Duyệt hợp đồng bây giờ; S2 trở đi chạy trên `main` có cả hai. Số chỗ trong hợp đồng đếm trên `main` bc04c7ba; S2 đếm lại.

«Chỗ khách đọc» = mọi tệp git theo dõi dưới `data-api/` (cả thư mục đi sang kho công khai nguyên văn qua
`git subtree push --prefix=data-api`) cộng những gì data-api dựng ra lúc chạy, cộng đường đẩy và bản chép khuôn khoá của Ops.

## Criteria

### AC-1 — trang /docs mang tên VNRE Data API
Given data-api dựng mọi trang trong `TRANG_DOCS` (kể cả các trang PB30 thêm),
When đọc HTML của từng trang,
Then tiêu đề `<title>`, đầu trang và chân trang nói «VNRE Data API», và HTML không chứa `onehub` hay `ohk_` (không phân biệt hoa
thường) ngoài danh sách miễn của AC-3. Chiều đỏ: cài «OneHub» vào chữ một trang thì phép kiểm đỏ, gọi tên trang.

### AC-2 — /openapi.json mang tên VNRE Data API
Given tài liệu `/openapi.json` mà data-api dựng,
When đọc `info.title` và toàn bộ chuỗi JSON,
Then `info.title` là «VNRE Data API», và chuỗi JSON không chứa `onehub` hay `ohk_` (không phân biệt hoa thường) ngoài danh sách miễn
của AC-3. Chiều đỏ: tiêu đề cũ thì đỏ.

### AC-3 — mọi tệp đi ra kho công khai sạch tên cũ
Given mọi tệp git theo dõi dưới `data-api/` (README, `CLAUDE.md`, `package.json`, `package-lock.json`, `seed.sql`, `db/schema.sql`,
`docker-compose.yml`, `.env.example`, mã nguồn kể cả chú thích, test),
When quét chữ không phân biệt hoa thường,
Then không còn `onehub` hay `ohk_`, trừ đúng danh sách miễn viết trong test — mỗi mục một chuỗi và một lý do (theo Hỏi-1: chuỗi
`urn:onehub:upi:` nếu giữ mã nhà); `package.json` tên `vnre-data-api`; README hướng dẫn `git clone` từ
`github.com/phanlemanh/vnre-data-api`. Chiều đỏ: một tệp chép tạm có «onehub» thì đỏ, gọi tên tệp và dòng; mục miễn không còn khớp
chỗ nào cũng đỏ (miễn thừa).

### AC-4 — khoá mới cấp mang họ vnre_
Given lệnh `npm run khoa:tao` của data-api và trang Khách API trên Ops (bản chép `app/src/lib/khoa-khach.ts`),
When cấp một khoá thật và một khoá thử,
Then khoá thật khớp `^vnre_live_[A-Za-z0-9_-]{43}$`, khoá thử khớp `^vnre_test_[A-Za-z0-9_-]{43}$`; `api_keys.key_prefix` là 16 ký tự
đầu của khoá; DB chỉ giữ băm SHA-256 của khoá đầy đủ; hai bản khuôn khoá (data-api, app) cho cùng băm và cùng tiền tố với cùng
một khoá. Chiều đỏ: khuôn cũ `ohk_` thì đỏ; app lệch data-api thì đỏ.

### AC-5 — khoá họ cũ ohk_ bị từ chối
Given DB thử có dòng `api_keys` hợp lệ (băm khớp, chưa thu hồi, thoả thuận còn hiệu lực) cho một khoá `ohk_…` và một khoá `ohk_test_…`,
When gọi một đường dữ liệu bằng từng khoá ấy,
Then trả 401 `UNAUTHORIZED`, không tính lượt; khoá `vnre_live_` và `vnre_test_` hợp lệ đi đúng luật bản thật / bản mẫu của PB31.
Chiều đỏ: middleware còn nhận họ `ohk_` thì đỏ.

### AC-6 — không đổi hành vi nào khác
Given diff của PB36 so với `main` lúc cắt nhánh,
When soát tệp dưới `data-api/src`,
Then ngoài chữ (chuỗi hiển thị, chú thích), chỉ đổi hằng khuôn khoá của `src/lib/khoa-khach.ts` và họ khoá ở middleware; bộ test
data-api và bộ test app chạm khách API xanh với đúng thay đổi tiền tố trong chuỗi khoá mẫu. Chiều đỏ: probe gọi tên tệp đổi ngoài
danh sách.

### AC-7 — đường đẩy trỏ kho mới
Given `tools/sync-public.sh` và chú thích `scripts/data-api-ten-nguon.mjs`,
When đọc địa chỉ kho công khai,
Then cả hai lệnh đẩy (subtree push và đường dự phòng) trỏ `https://github.com/phanlemanh/vnre-data-api.git`; không còn
`onehub-data-api` dưới `tools/` và `scripts/`. Chiều đỏ: địa chỉ cũ thì đỏ.

### AC-8 — tên nội bộ giữ nguyên
Given diff của PB36,
When soát đường tệp,
Then không chạm `db/` (migration, `db/docker-compose.yml`), không đổi role `onehub_data_api`, không đổi chữ của app Invest
(`app/src/app/**`, `app/src/components/**`); chỉ chạm `app/src/lib/khoa-khach.ts` và test PB16 ở phía app. Chiều đỏ: probe gọi tên
tệp nội bộ bị chạm.

### AC-9 — từ vựng và mặt người nhìn
Given `CONTEXT.md` và trang `/docs` đang chạy,
When đọc thuật ngữ và nhìn đầu trang,
Then `CONTEXT.md` có thuật ngữ «VNRE Data API» (nhãn · code · định nghĩa · `_Avoid_`: OneHub Data API, onehub-data-api) và thuật
ngữ «Khoá khách», «Khoá thử» nói họ `vnre_live_` / `vnre_test_`; ảnh chụp đầu trang `/docs` và `/docs/authentication` ở 1280 px hiện
«VNRE Data API» và tiền tố `vnre_`.

## Coverage

Không chạy quét hình thái: bài liệt kê chỗ chữ, đã đếm bằng `git grep` — dòng `descope` «bỏ coverage-scan» trong sổ. Trục tự kê:

- Chỗ khách đọc: trang `/docs*` (AC-1) · `/openapi.json` (AC-2) · tệp đi ra kho công khai (AC-3) · đường đẩy (AC-7). Thước: `git grep
  -i -e onehub -e ohk_ -- data-api` trên `main` bc04c7ba = 20 tệp, 53 chỗ; S2 đếm lại sau PB30, PB31.
- Loại khoá: khoá thật mới · khoá thử mới (AC-4) · khoá thật họ cũ · khoá thử họ cũ (AC-5) · chuỗi không họ nào (PB31 đã phủ).
- Bên cấp khoá: lệnh `khoa:tao` · trang Khách API trên Ops (AC-4). Thước: mọi chỗ gọi `taoKhoa` trong `data-api/` và `app/`.
- Hành vi giữ nguyên: AC-6; tên nội bộ giữ nguyên: AC-8.
- Mã nhà UPI: theo Hỏi-1 — giữ (miễn có tên trong AC-3) hay tách hàng riêng.

## Out of scope

- Đổi không gian tên mã nhà `urn:onehub:upi:` (migration, ghi lại mọi toà trên DB máy thu và cloud, app, pipeline) — theo Hỏi-1,
  khuyến nghị hàng riêng trước khi cấp khoá thật đầu tiên.
- Đổi tên monorepo, DB, container, role, chữ app Invest và Ops.
- Đổi tên kho GitHub, project Vercel, tên miền — giám sát đã làm 13/12, ngoài mã.
- Chạy `/sync-public` và triển khai lên vnre.io: lời riêng của Mạnh.

## Đường đo

- Thước của ô cơ hội «không còn chuỗi onehub, ohk_ ở chỗ khách đọc»: số chỗ `git grep -i -e onehub -e ohk_ -- data-api` ngoài danh
  sách miễn, từ 53 (bc04c7ba) về 0 — AC-1, AC-2, AC-3 bảo đảm.
- «Khoá mới đúng khuôn, khoá cũ bị từ chối»: AC-4, AC-5.

## Notes

- Rủi ro (đường T3): đổi họ khoá là đổi phần kiểm khoá; khoá `ohk_` nào đã cấp lúc gộp sẽ thôi chạy (Hỏi-2). DB máy thu 12/12:
  `api_keys` 0 dòng; cloud: giám sát báo 0 khoá thật — S4 đếm lại trước khi gộp.
